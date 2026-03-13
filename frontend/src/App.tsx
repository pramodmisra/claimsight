import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useClaimSession } from './hooks/useClaimSession';
import { useVoice } from './hooks/useVoice';
import WelcomeScreen from './components/WelcomeScreen';
import VideoStream from './components/VideoStream';
import TranscriptPanel from './components/TranscriptPanel';
import AgentBrain from './components/AgentBrain';
import ImageGallery from './components/ImageGallery';
import Controls from './components/Controls';

function App() {
  const [sessionStarted, setSessionStarted] = useState(false);
  const {
    state,
    videoRef,
    micMuted,
    cameraOn,
    startSession,
    endSession,
    sendText,
    sendUploadedImage,
    toggleMic,
    toggleCamera,
  } = useClaimSession();

  // Voice: STT sends recognized speech as text, TTS speaks agent responses
  // Use a ref so the voice callback always sees the latest connected state
  const connectedRef = useRef(false);
  connectedRef.current = state.connected;

  const handleVoiceTranscript = useCallback(
    (text: string) => {
      if (connectedRef.current) {
        sendText(text);
      }
    },
    [sendText]
  );

  const {
    voiceEnabled,
    isSpeaking,
    isListening,
    interimText,
    speak,
    cancelSpeech,
    enableListening,
    stopListening,
    toggleVoice,
  } = useVoice(handleVoiceTranscript);

  // Progressive text reveal: override displayed text while speaking
  const [displayOverrides, setDisplayOverrides] = useState<Record<string, string>>({});

  // Speech queue — speak agent messages one at a time, never overlapping
  const speechQueueRef = useRef<Array<{ id: string; text: string; agent: string }>>([]);
  const isSpeakingMsgRef = useRef(false);

  const speakNext = useCallback(() => {
    if (speechQueueRef.current.length === 0 || isSpeakingMsgRef.current) return;

    const { id, text, agent } = speechQueueRef.current.shift()!;
    isSpeakingMsgRef.current = true;

    // Start with empty text overlay
    setDisplayOverrides((prev) => ({ ...prev, [id]: '' }));

    speak(text, agent, {
      onProgress: (revealedText: string) => {
        setDisplayOverrides((prev) => ({ ...prev, [id]: revealedText }));
      },
      onComplete: () => {
        // Done — remove override to show full text, then speak next queued message
        setDisplayOverrides((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        isSpeakingMsgRef.current = false;
        // Small delay between messages for natural pacing
        setTimeout(() => speakNext(), 300);
      },
      onCancelled: () => {
        // Speech was interrupted — show full text for this and all queued messages
        setDisplayOverrides({});
        speechQueueRef.current = [];
        isSpeakingMsgRef.current = false;
      },
    });
  }, [speak]);

  // Enqueue new agent transcripts for sequential speaking
  const lastSpokenIndexRef = useRef(-1);
  useEffect(() => {
    if (!voiceEnabled) return;
    const transcripts = state.transcripts;
    let newMessages = false;
    for (let i = lastSpokenIndexRef.current + 1; i < transcripts.length; i++) {
      const msg = transcripts[i];
      if (msg.role === 'agent' && msg.text) {
        speechQueueRef.current.push({ id: msg.id, text: msg.text, agent: state.currentAgent });
        newMessages = true;
      }
    }
    lastSpokenIndexRef.current = transcripts.length - 1;
    if (newMessages) {
      speakNext();
    }
  }, [state.transcripts, state.currentAgent, voiceEnabled, speakNext]);

  // Build display transcripts with overrides applied
  const displayTranscripts = useMemo(() => {
    if (Object.keys(displayOverrides).length === 0) return state.transcripts;
    return state.transcripts.map((msg) => {
      if (msg.id in displayOverrides) {
        return { ...msg, text: displayOverrides[msg.id] || '\u00A0' };
      }
      return msg;
    });
  }, [state.transcripts, displayOverrides]);

  // Queue a message to send after WebSocket connects
  const pendingScenarioRef = useRef<string | null>(null);

  const handleStart = () => {
    setSessionStarted(true);
    startSession();
    // Start listening after a short delay for the session to connect
    if (voiceEnabled) {
      setTimeout(() => enableListening(), 1500);
    }
  };

  const handleStartWithScenario = (scenarioText: string) => {
    pendingScenarioRef.current = scenarioText;
    setSessionStarted(true);
    startSession();
    // Enable voice listening after scenario text is sent
    if (voiceEnabled) {
      setTimeout(() => enableListening(), 4000);
    }
  };

  // Send pending scenario text once connected and initial greeting is done
  useEffect(() => {
    if (state.connected && pendingScenarioRef.current && state.transcripts.length > 0) {
      const text = pendingScenarioRef.current;
      pendingScenarioRef.current = null;
      // Small delay to let the initial agent greeting arrive first
      setTimeout(() => sendText(text), 2000);
    }
  }, [state.connected, state.transcripts.length, sendText]);

  const handleEnd = () => {
    endSession();
    cancelSpeech();
    stopListening();
    speechQueueRef.current = [];
    isSpeakingMsgRef.current = false;
    setDisplayOverrides({});
    // Don't reset sessionStarted — let user see transcript
  };

  // Handle image uploads — send to backend and notify agent
  const handleUploadImages = useCallback((files: File[]) => {
    if (!state.connected || files.length === 0) return;

    let processed = 0;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        // Extract base64 from data URL
        const base64 = dataUrl.split(',')[1];
        if (base64) {
          sendUploadedImage(base64);
        }
        processed++;
        // After all images are uploaded, notify the agent
        if (processed === files.length) {
          const count = files.length;
          sendText(
            `I've uploaded ${count} damage photo${count > 1 ? 's' : ''} for my claim. Please review ${count > 1 ? 'them' : 'it'}.`
          );
        }
      };
      reader.readAsDataURL(file);
    });
  }, [state.connected, sendUploadedImage, sendText]);

  const handleNewSession = () => {
    setSessionStarted(false);
    pendingScenarioRef.current = null;
    lastSpokenIndexRef.current = -1;
    speechQueueRef.current = [];
    isSpeakingMsgRef.current = false;
    setDisplayOverrides({});
  };

  if (!sessionStarted) {
    return <WelcomeScreen onStart={handleStart} onStartWithScenario={handleStartWithScenario} />;
  }

  return (
    <div className="h-screen flex flex-col bg-surface">
      {/* Header */}
      <header className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">
              Claim<span className="text-blue-400">Sight</span>
            </h1>
            <p className="text-[10px] text-slate-400 -mt-0.5">AI Claims Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {state.sessionId && (
            <div className="text-xs text-slate-400">
              Session: <span className="font-mono text-slate-300">{state.sessionId.slice(0, 8)}</span>
            </div>
          )}
          {!state.connected && sessionStarted && (
            <button
              onClick={handleNewSession}
              className="text-xs text-slate-400 hover:text-white transition-colors"
            >
              New Session
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Panel (60%) — Video + Transcript */}
        <div className="flex-1 lg:w-[60%] flex flex-col min-h-0">
          {/* Video — compact to give more room to transcript */}
          <div className="px-4 pt-2 pb-1 shrink-0">
            <div className="max-h-[140px] lg:max-h-[160px]">
              <VideoStream
                videoRef={videoRef}
                currentAgent={state.currentAgent}
                recording={state.recording}
                cameraOn={cameraOn}
                agentTransferFlash={state.agentTransferFlash}
                captureFlash={state.captureFlash}
              />
            </div>
          </div>

          {/* Transcript */}
          <div className="flex-1 mx-4 mb-2 bg-white rounded-xl border border-border shadow-sm overflow-hidden min-h-0">
            <TranscriptPanel
              transcripts={displayTranscripts}
              currentAgent={state.currentAgent}
              thinking={state.thinking}
            />
          </div>
        </div>

        {/* Right Panel (40%) — Agent Brain + Image Gallery */}
        <div className="lg:w-[40%] flex flex-col border-l border-border min-h-0 bg-white/50">
          {/* Agent Brain */}
          <div className="flex-1 bg-white border-b border-border overflow-hidden min-h-0">
            <AgentBrain
              currentAgent={state.currentAgent}
              sessionStartTime={state.sessionStartTime}
              toolCalls={state.toolCalls}
              claimProgress={state.claimProgress}
              agentTransferFlash={state.agentTransferFlash}
            />
          </div>

          {/* Image Gallery */}
          <div className="h-[35%] overflow-y-auto custom-scrollbar bg-white">
            <ImageGallery images={state.images} />
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <Controls
        connected={state.connected}
        recording={state.recording}
        thinking={state.thinking}
        micMuted={micMuted}
        cameraOn={cameraOn}
        voiceEnabled={voiceEnabled}
        isSpeaking={isSpeaking}
        isListening={isListening}
        interimText={interimText}
        onStartSession={startSession}
        onEndSession={handleEnd}
        onToggleMic={toggleMic}
        onToggleCamera={toggleCamera}
        onToggleVoice={toggleVoice}
        onSendText={sendText}
        onUploadImages={handleUploadImages}
      />
    </div>
  );
}

export default App;
