import { useEffect, useRef, type RefObject } from 'react';

interface VideoStreamProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  currentAgent: string;
  recording: boolean;
  cameraOn: boolean;
  agentTransferFlash: boolean;
}

export default function VideoStream({
  videoRef,
  currentAgent,
  recording,
  cameraOn,
  agentTransferFlash,
}: VideoStreamProps) {
  const localRef = useRef<HTMLVideoElement>(null);

  // Sync external videoRef with our local element
  useEffect(() => {
    if (videoRef && localRef.current) {
      (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = localRef.current;
    }
  }, [videoRef]);

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-gray-900 aspect-video w-full transition-all duration-300 ${
        agentTransferFlash ? 'agent-transfer-flash' : ''
      }`}
    >
      {/* Video Element */}
      <video
        ref={localRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-cover ${!cameraOn ? 'hidden' : ''}`}
      />

      {/* Camera off placeholder */}
      {!cameraOn && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-center">
            <svg
              className="w-16 h-16 mx-auto text-gray-500 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
              />
              <line x1="3" y1="3" x2="21" y2="21" stroke="currentColor" strokeWidth={1.5} />
            </svg>
            <p className="text-gray-400 text-sm">Camera Off</p>
          </div>
        </div>
      )}

      {/* Top overlay: Agent name + Recording */}
      <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary/90 text-white px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
              {currentAgent} Agent
            </div>
          </div>
          {recording && (
            <div className="flex items-center gap-1.5 bg-red-600/90 text-white px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
              <span className="w-2 h-2 bg-white rounded-full pulse-dot" />
              Recording
            </div>
          )}
        </div>
      </div>

      {/* Bottom overlay: session info */}
      {!recording && !cameraOn && (
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent">
          <p className="text-white/70 text-sm text-center">
            Start a claim session to begin
          </p>
        </div>
      )}
    </div>
  );
}
