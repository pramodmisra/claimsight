import { useCallback, useEffect, useRef, useState } from 'react';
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

  // Auto-speak new agent transcripts
  const lastSpokenIndexRef = useRef(-1);
  useEffect(() => {
    if (!voiceEnabled) return;
    const transcripts = state.transcripts;
    for (let i = lastSpokenIndexRef.current + 1; i < transcripts.length; i++) {
      const msg = transcripts[i];
      if (msg.role === 'agent' && msg.text) {
        speak(msg.text, state.currentAgent);
      }
    }
    lastSpokenIndexRef.current = transcripts.length - 1;
  }, [state.transcripts, state.currentAgent, voiceEnabled, speak]);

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
    // Don't reset sessionStarted — let user see transcript
  };

  const handleNewSession = () => {
    setSessionStarted(false);
    pendingScenarioRef.current = null;
    lastSpokenIndexRef.current = -1;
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
          {/* Video */}
          <div className="p-4 pb-2 shrink-0">
            <VideoStream
              videoRef={videoRef}
              currentAgent={state.currentAgent}
              recording={state.recording}
              cameraOn={cameraOn}
              agentTransferFlash={state.agentTransferFlash}
              captureFlash={state.captureFlash}
            />
          </div>

          {/* Transcript */}
          <div className="flex-1 mx-4 mb-2 bg-white rounded-xl border border-border shadow-sm overflow-hidden min-h-0">
            <TranscriptPanel
              transcripts={state.transcripts}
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
      />
    </div>
  );
}

export default App;
