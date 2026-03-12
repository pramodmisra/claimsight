/**
 * useVoice — Browser-based TTS (SpeechSynthesis) + STT (SpeechRecognition)
 *
 * Provides voice-first interaction over the existing text WebSocket pipeline:
 * - Agent responses are spoken aloud with agent-specific voices
 * - User speech is transcribed and sent as text messages
 * - Interruption (barge-in): user speaking cancels current agent speech
 */

import { useCallback, useEffect, useRef, useState } from 'react';

// Agent-to-voice mapping: pick distinct voices for each agent persona
const AGENT_VOICE_PREFS: Record<string, { lang: string; gender: 'female' | 'male'; nameHint: string[] }> = {
  claimsight_triage: { lang: 'en-US', gender: 'female', nameHint: ['Samantha', 'Google US English', 'Microsoft Zira'] },
  maya_property:     { lang: 'en-US', gender: 'female', nameHint: ['Karen', 'Google UK English Female', 'Microsoft Hazel'] },
  alex_auto:         { lang: 'en-US', gender: 'male',   nameHint: ['Daniel', 'Google US English', 'Microsoft David'] },
  jordan_liability:  { lang: 'en-US', gender: 'male',   nameHint: ['Alex', 'Google UK English Male', 'Microsoft Mark'] },
  fraud_sentinel:    { lang: 'en-US', gender: 'female', nameHint: ['Victoria', 'Google US English', 'Microsoft Zira'] },
  weather_verifier:  { lang: 'en-US', gender: 'male',   nameHint: ['Google US English', 'Microsoft David'] },
};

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

function pickVoice(agentName: string, voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const prefs = AGENT_VOICE_PREFS[agentName];
  if (!prefs || voices.length === 0) return voices[0] || null;

  // Try name hints first
  for (const hint of prefs.nameHint) {
    const match = voices.find((v) => v.name.includes(hint));
    if (match) return match;
  }

  // Fallback: match language + try to infer gender from name
  const langMatches = voices.filter((v) => v.lang.startsWith('en'));
  if (prefs.gender === 'male') {
    const male = langMatches.find((v) =>
      /David|Daniel|Mark|Alex|James|Google US English$/i.test(v.name)
    );
    if (male) return male;
  } else {
    const female = langMatches.find((v) =>
      /Samantha|Zira|Karen|Victoria|Hazel|Google US English$/i.test(v.name)
    );
    if (female) return female;
  }

  return langMatches[0] || voices[0] || null;
}

export function useVoice(onTranscript: (text: string) => void) {
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const shouldListenRef = useRef(false);
  const voiceEnabledRef = useRef(true);

  // Load synthesis and voices
  useEffect(() => {
    if (typeof window === 'undefined') return;
    synthRef.current = window.speechSynthesis;

    const loadVoices = () => {
      voicesRef.current = synthRef.current?.getVoices() || [];
    };

    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Speak agent text with agent-specific voice
  const speak = useCallback((text: string, agentName: string) => {
    if (!voiceEnabledRef.current || !synthRef.current) return;
    // Don't speak transfer messages or very short system messages
    if (text.length < 5 || text.startsWith('Transferring to')) return;

    // Cancel any in-progress speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(agentName, voicesRef.current);
    if (voice) utterance.voice = voice;

    utterance.rate = 1.05; // slightly faster for natural feel
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  }, []);

  // Cancel current speech (barge-in)
  const cancelSpeech = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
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
      // "no-speech" and "aborted" are normal — just restart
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
