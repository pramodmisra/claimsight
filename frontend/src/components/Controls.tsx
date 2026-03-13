import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

interface ControlsProps {
  connected: boolean;
  recording: boolean;
  thinking?: boolean;
  micMuted: boolean;
  cameraOn: boolean;
  voiceEnabled?: boolean;
  isSpeaking?: boolean;
  isListening?: boolean;
  interimText?: string;
  onStartSession: () => void;
  onEndSession: () => void;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleVoice?: () => void;
  onSendText: (text: string) => void;
  onUploadImages?: (files: File[]) => void;
}

export default function Controls({
  connected,
  recording,
  thinking,
  micMuted,
  cameraOn,
  voiceEnabled,
  isSpeaking,
  isListening,
  interimText,
  onStartSession,
  onEndSession,
  onToggleMic,
  onToggleCamera,
  onToggleVoice,
  onSendText,
  onUploadImages,
}: ControlsProps) {
  const [textInput, setTextInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (trimmed && connected) {
      onSendText(trimmed);
      setTextInput('');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && onUploadImages) {
      onUploadImages(Array.from(files));
    }
    // Reset so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="bg-white border-t border-border px-4 py-2">
      {/* Row 1: Text input — always full width and visible */}
      <div className="max-w-7xl mx-auto mb-2">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              connected
                ? thinking
                  ? 'Agent is thinking...'
                  : interimText
                    ? interimText
                    : voiceEnabled && isListening
                      ? 'Listening... speak or type'
                      : 'Type a message...'
                : 'Start a session to chat'
            }
            disabled={!connected || !!thinking}
            className="flex-1 px-4 py-2.5 border border-border rounded-xl text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!connected || !textInput.trim() || !!thinking}
            className="p-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </form>
      </div>

      {/* Row 2: Action buttons + status */}
      <div className="max-w-7xl mx-auto flex items-center gap-2">
        {/* Start/End Session Button */}
        {!connected ? (
          <button
            onClick={onStartSession}
            className="bg-primary hover:bg-primary-dark text-white font-semibold px-5 py-2 rounded-xl transition-colors flex items-center gap-2 shadow-md shadow-primary/20 shrink-0 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            Start Claim
          </button>
        ) : (
          <button
            onClick={onEndSession}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2 rounded-xl transition-colors flex items-center gap-2 shadow-md shadow-red-600/20 shrink-0 text-sm"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z"
                clipRule="evenodd"
              />
            </svg>
            End
          </button>
        )}

        {/* Mic Toggle */}
        <button
          onClick={onToggleMic}
          disabled={!connected}
          className={`p-2 rounded-xl transition-colors shrink-0 ${
            !connected
              ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
              : micMuted
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : 'bg-gray-100 text-text hover:bg-gray-200'
          }`}
          title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {micMuted ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
              />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
              />
            </svg>
          )}
        </button>

        {/* Camera Toggle */}
        <button
          onClick={onToggleCamera}
          disabled={!connected}
          className={`p-2 rounded-xl transition-colors shrink-0 ${
            !connected
              ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
              : !cameraOn
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : 'bg-gray-100 text-text hover:bg-gray-200'
          }`}
          title={cameraOn ? 'Turn off camera' : 'Turn on camera'}
        >
          {!cameraOn ? (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
              />
              <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth={2} />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          )}
        </button>

        {/* Upload Photos Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={!connected || !!thinking}
          className={`p-2 rounded-xl transition-colors shrink-0 ${
            !connected || thinking
              ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
              : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
          }`}
          title="Upload damage photos"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Voice Toggle */}
        {onToggleVoice && (
          <button
            onClick={onToggleVoice}
            disabled={!connected}
            className={`p-2 rounded-xl transition-colors shrink-0 ${
              !connected
                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                : voiceEnabled
                  ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            }`}
            title={voiceEnabled ? 'Voice mode ON (click to disable)' : 'Voice mode OFF (click to enable)'}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M12 12h.01M8 12a4 4 0 014-4m0 8a4 4 0 004-4"
              />
            </svg>
          </button>
        )}

        {/* Connection & Voice Status */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <div
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-green-500' : 'bg-gray-300'
              }`}
            />
            <span className="text-xs text-text-muted">
              {connected ? (recording ? 'Live' : 'Connected') : 'Disconnected'}
            </span>
          </div>
          {connected && voiceEnabled && (
            <>
              {isListening && (
                <span className="flex items-center gap-1 text-[10px] text-blue-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 pulse-dot" />
                  Listening
                </span>
              )}
              {isSpeaking && (
                <span className="flex items-center gap-1 text-[10px] text-emerald-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
                  Speaking
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
