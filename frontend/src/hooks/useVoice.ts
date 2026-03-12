/**
 * useVoice — Google Cloud TTS + Browser STT (SpeechRecognition)
 *
 * Provides voice-first interaction over the existing text WebSocket pipeline:
 * - Agent responses are spoken using Google Cloud TTS (Neural2/Journey voices)
 * - Falls back to browser SpeechSynthesis if Cloud TTS unavailable
 * - User speech is transcribed via browser SpeechRecognition
 * - Interruption (barge-in): user speaking cancels current agent speech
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

// Browser fallback voice preferences (used if Cloud TTS fails)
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

export function useVoice(onTranscript: (text: string) => void) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldListenRef = useRef(false);
  const voiceEnabledRef = useRef(true);

  // Audio playback refs for Cloud TTS
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  // Track whether Cloud TTS is available (set to false after first failure)
  const cloudTTSAvailableRef = useRef(true);

  // Browser SpeechSynthesis fallback refs
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Load browser voices for fallback
  useEffect(() => {
    if (typeof window === 'undefined') return;
    synthRef.current = window.speechSynthesis;
    const loadVoices = () => {
      voicesRef.current = synthRef.current?.getVoices() || [];
    };
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
    return () => { speechSynthesis.onvoiceschanged = null; };
  }, []);

  // Speak using browser SpeechSynthesis (fallback)
  const speakBrowserFallback = useCallback((text: string, agentName: string) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickBrowserVoice(agentName, voicesRef.current);
    if (voice) utterance.voice = voice;
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  }, []);

  // Speak using Google Cloud TTS with fallback to browser
  const speak = useCallback((text: string, agentName: string) => {
    if (!voiceEnabledRef.current) return;
    // Don't speak transfer messages or very short system messages
    if (text.length < 5 || text.startsWith('Transferring to')) return;

    // Cancel any in-progress speech
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (synthRef.current) {
      synthRef.current.cancel();
    }

    // If Cloud TTS previously failed, go straight to browser fallback
    if (!cloudTTSAvailableRef.current) {
      speakBrowserFallback(text, agentName);
      return;
    }

    // Try Cloud TTS
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsSpeaking(true);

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
        if (controller.signal.aborted) return;

        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          setIsSpeaking(false);
          URL.revokeObjectURL(url);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsSpeaking(false);
          URL.revokeObjectURL(url);
          audioRef.current = null;
        };

        audio.play().catch(() => {
          // Autoplay blocked — fall back to browser
          setIsSpeaking(false);
          URL.revokeObjectURL(url);
          speakBrowserFallback(text, agentName);
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        console.warn('Cloud TTS failed, using browser fallback:', err.message);
        // Mark Cloud TTS as unavailable for this session
        cloudTTSAvailableRef.current = false;
        setIsSpeaking(false);
        speakBrowserFallback(text, agentName);
      });
  }, [speakBrowserFallback]);

  // Cancel current speech (barge-in)
  const cancelSpeech = useCallback(() => {
    // Cancel Cloud TTS audio
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    // Cancel browser fallback
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Start speech recognition
  const startListening = useCallback(() => {
    if (!voiceEnabledRef.current) return;

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      console.warn('SpeechRecognition not supported in this browser');
      return;
    }

    // Don't restart if already active
    if (recognitionRef.current) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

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

      if (interim) {
        setInterimText(interim);
      }

      if (finalTranscript.trim()) {
        // Barge-in: cancel agent speech when user speaks
        cancelSpeech();
        setInterimText('');
        onTranscript(finalTranscript.trim());
      }
    };

    recognition.onerror = (event: Event) => {
      const errorEvent = event as Event & { error?: string };
      if (errorEvent.error === 'no-speech' || errorEvent.error === 'aborted') {
        return;
      }
      console.warn('Speech recognition error:', errorEvent.error);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      // Auto-restart if we should still be listening
      if (shouldListenRef.current && voiceEnabledRef.current) {
        setTimeout(() => {
          startListening();
        }, 100);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      // Already started
    }
  }, [cancelSpeech, onTranscript]);

  // Stop speech recognition
  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  // Start continuous listening mode
  const enableListening = useCallback(() => {
    shouldListenRef.current = true;
    startListening();
  }, [startListening]);

  // Toggle voice on/off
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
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
