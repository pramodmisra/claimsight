/**
 * useVoice — Google Cloud TTS + Browser STT (SpeechRecognition)
 *
 * Key design: Recognition is PAUSED while TTS plays to prevent echo feedback.
 * The agent's voice would otherwise be picked up by the mic and sent as user input.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// TypeScript declarations for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

// Browser fallback voice preferences
const AGENT_VOICE_PREFS: Record<string, { gender: 'female' | 'male'; nameHint: string[] }> = {
  claimsight_triage: { gender: 'female', nameHint: ['Samantha', 'Google US English', 'Microsoft Zira'] },
  maya_property:     { gender: 'female', nameHint: ['Karen', 'Google UK English Female', 'Microsoft Hazel'] },
  alex_auto:         { gender: 'male',   nameHint: ['Daniel', 'Google US English', 'Microsoft David'] },
  jordan_liability:  { gender: 'male',   nameHint: ['Alex', 'Google UK English Male', 'Microsoft Mark'] },
  fraud_sentinel:    { gender: 'female', nameHint: ['Victoria', 'Google US English', 'Microsoft Zira'] },
  weather_verifier:  { gender: 'male',   nameHint: ['Google US English', 'Microsoft David'] },
};

function pickBrowserVoice(agentName: string, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const prefs = AGENT_VOICE_PREFS[agentName];
  if (!prefs || voices.length === 0) return voices[0] || null;
  for (const hint of prefs.nameHint) {
    const match = voices.find((v) => v.name.includes(hint));
    if (match) return match;
  }
  const langMatches = voices.filter((v) => v.lang.startsWith('en'));
  if (prefs.gender === 'male') {
    const male = langMatches.find((v) => /David|Daniel|Mark|Alex|James/i.test(v.name));
    if (male) return male;
  } else {
    const female = langMatches.find((v) => /Samantha|Zira|Karen|Victoria|Hazel/i.test(v.name));
    if (female) return female;
  }
  return langMatches[0] || voices[0] || null;
}

/** Split text into sentences for progressive TTS */
function splitSentences(text: string): string[] {
  const raw = text.match(/[^.!?]+[.!?]+[\s]*/g);
  if (!raw) return [text];
  const sentences: string[] = [];
  for (const s of raw) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if (sentences.length > 0 && trimmed.length < 20) {
      sentences[sentences.length - 1] += ' ' + trimmed;
    } else {
      sentences.push(trimmed);
    }
  }
  return sentences.length > 0 ? sentences : [text];
}

export interface SpeakOptions {
  onProgress?: (revealedText: string) => void;
  onComplete?: () => void;
  onCancelled?: () => void;
}

export function useVoice(onTranscript: (text: string) => void) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldListenRef = useRef(false);
  const voiceEnabledRef = useRef(true);

  // Audio playback refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const cloudTTSAvailableRef = useRef(true);

  // Generation counter — prevents stale async chains from playing
  const generationRef = useRef(0);
  const onCancelledRef = useRef<(() => void) | null>(null);

  // Echo prevention: pause recognition while TTS is playing
  const pausedForSpeechRef = useRef(false);

  // Browser SpeechSynthesis fallback refs
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    synthRef.current = window.speechSynthesis;
    const loadVoices = () => { voicesRef.current = synthRef.current?.getVoices() || []; };
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
    return () => { speechSynthesis.onvoiceschanged = null; };
  }, []);

  /** Stop all current audio playback */
  const stopAllPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (synthRef.current) {
      synthRef.current.cancel();
    }
  }, []);

  /** Pause recognition (for echo prevention). Does NOT clear shouldListenRef. */
  const pauseRecognition = useCallback(() => {
    pausedForSpeechRef.current = true;
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  /** Play one sentence via Cloud TTS */
  const playCloudTTS = useCallback((text: string, agentName: string, generation: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (generationRef.current !== generation) { resolve(false); return; }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, agent: agentName }),
        signal: controller.signal,
      })
        .then((res) => {
          if (!res.ok) throw new Error(`TTS ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          if (controller.signal.aborted || generationRef.current !== generation) {
            resolve(false);
            return;
          }
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;

          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(true);
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          };

          if (generationRef.current !== generation) {
            URL.revokeObjectURL(url);
            audioRef.current = null;
            resolve(false);
            return;
          }

          audio.play().catch(() => {
            URL.revokeObjectURL(url);
            if (audioRef.current === audio) audioRef.current = null;
            resolve(false);
          });
        })
        .catch((err) => {
          if (err.name === 'AbortError') { resolve(false); return; }
          cloudTTSAvailableRef.current = false;
          resolve(false);
        });
    });
  }, []);

  /** Play one sentence via browser SpeechSynthesis */
  const playBrowserTTS = useCallback((text: string, agentName: string, generation: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!synthRef.current || generationRef.current !== generation) { resolve(false); return; }

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickBrowserVoice(agentName, voicesRef.current);
      if (voice) utterance.voice = voice;
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onend = () => resolve(true);
      utterance.onerror = () => resolve(false);

      synthRef.current.speak(utterance);
    });
  }, []);

  // Start speech recognition
  const startListening = useCallback(() => {
    if (!voiceEnabledRef.current) return;
    if (pausedForSpeechRef.current) return; // Don't start while TTS is playing

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      console.warn('SpeechRecognition not supported in this browser');
      return;
    }

    if (recognitionRef.current) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => { setIsListening(true); };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      if (interim) setInterimText(interim);
      if (finalTranscript.trim()) {
        setInterimText('');
        onTranscript(finalTranscript.trim());
      }
    };

    recognition.onerror = (event: Event) => {
      const errorEvent = event as Event & { error?: string };
      if (errorEvent.error === 'no-speech' || errorEvent.error === 'aborted') return;
      console.warn('Speech recognition error:', errorEvent.error);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      // Auto-restart only if not paused for speech and user wants listening
      if (shouldListenRef.current && voiceEnabledRef.current && !pausedForSpeechRef.current) {
        setTimeout(() => startListening(), 100);
      }
    };

    recognitionRef.current = recognition;
    try { recognition.start(); } catch { /* already started */ }
  }, [onTranscript]);

  /** Resume recognition after TTS finishes (with delay to avoid trailing echo) */
  const resumeRecognitionAfterSpeech = useCallback(() => {
    pausedForSpeechRef.current = false;
    if (shouldListenRef.current && voiceEnabledRef.current) {
      // 600ms delay to let any trailing speaker audio dissipate
      setTimeout(() => {
        if (!pausedForSpeechRef.current && shouldListenRef.current && voiceEnabledRef.current) {
          startListening();
        }
      }, 600);
    }
  }, [startListening]);

  /** Speak text sentence-by-sentence with progress callbacks */
  const speak = useCallback((text: string, agentName: string, options?: SpeakOptions) => {
    // Notify previous speak's onCancelled
    if (onCancelledRef.current) {
      onCancelledRef.current();
      onCancelledRef.current = null;
    }

    stopAllPlayback();

    if (!voiceEnabledRef.current) {
      options?.onProgress?.(text);
      options?.onComplete?.();
      return;
    }
    if (text.length < 5 || text.startsWith('Transferring to')) {
      options?.onProgress?.(text);
      options?.onComplete?.();
      return;
    }

    // CRITICAL: Pause recognition while speaking to prevent echo feedback loop
    pauseRecognition();

    // New generation — invalidates all previous async chains
    const generation = ++generationRef.current;
    onCancelledRef.current = options?.onCancelled || null;

    const sentences = splitSentences(text);
    setIsSpeaking(true);

    const speakSequentially = async () => {
      let revealed = '';
      for (let i = 0; i < sentences.length; i++) {
        if (generationRef.current !== generation) break;

        revealed += (i > 0 ? ' ' : '') + sentences[i];
        options?.onProgress?.(revealed);

        let success = false;
        if (cloudTTSAvailableRef.current) {
          success = await playCloudTTS(sentences[i], agentName, generation);
        }
        if (!success && generationRef.current === generation) {
          success = await playBrowserTTS(sentences[i], agentName, generation);
        }
      }

      if (generationRef.current === generation) {
        options?.onProgress?.(text);
        options?.onComplete?.();
        onCancelledRef.current = null;
        setIsSpeaking(false);
        // Resume recognition now that speaking is done
        resumeRecognitionAfterSpeech();
      }
    };

    speakSequentially();
  }, [stopAllPlayback, pauseRecognition, playCloudTTS, playBrowserTTS, resumeRecognitionAfterSpeech]);

  // Cancel current speech
  const cancelSpeech = useCallback(() => {
    generationRef.current++;
    stopAllPlayback();
    if (onCancelledRef.current) {
      onCancelledRef.current();
      onCancelledRef.current = null;
    }
    setIsSpeaking(false);
    // Resume recognition after cancellation
    resumeRecognitionAfterSpeech();
  }, [stopAllPlayback, resumeRecognitionAfterSpeech]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    pausedForSpeechRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  const enableListening = useCallback(() => {
    shouldListenRef.current = true;
    if (!pausedForSpeechRef.current) {
      startListening();
    }
  }, [startListening]);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      voiceEnabledRef.current = next;
      if (!next) {
        cancelSpeech();
        stopListening();
      }
      return next;
    });
  }, [cancelSpeech, stopListening]);

  useEffect(() => {
    return () => {
      generationRef.current++;
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (synthRef.current) synthRef.current.cancel();
      if (recognitionRef.current) recognitionRef.current.abort();
    };
  }, []);

  return {
    voiceEnabled,
    isSpeaking,
    isListening,
    interimText,
    speak,
    cancelSpeech,
    enableListening,
    stopListening,
    toggleVoice,
  };
}
