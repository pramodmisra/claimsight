import { useEffect, useRef, type RefObject } from 'react';

interface VideoStreamProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  currentAgent: string;
  recording: boolean;
  cameraOn: boolean;
  agentTransferFlash: boolean;
  captureFlash: boolean;
}

export default function VideoStream({
  videoRef,
  currentAgent,
  recording,
  cameraOn,
  agentTransferFlash,
  captureFlash,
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
      className={`relative rounded-xl overflow-hidden bg-gray-900 aspect-video w-full max-h-full transition-all duration-300 ${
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

      {/* Camera Shutter Flash — Photo Captured */}
      {captureFlash && (
        <div className="absolute inset-0 z-20 pointer-events-none capture-flash-overlay">
          {/* White flash */}
          <div className="absolute inset-0 bg-white capture-flash-white" />
          {/* Capture indicator */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="capture-badge flex items-center gap-2 bg-black/70 text-white px-5 py-3 rounded-2xl backdrop-blur-sm">
              <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <span className="font-semibold text-sm">Photo Captured</span>
            </div>
          </div>
          {/* Corner brackets — viewfinder effect */}
          <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-green-400 rounded-tl" />
          <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-green-400 rounded-tr" />
          <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-green-400 rounded-bl" />
          <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-green-400 rounded-br" />
        </div>
      )}

      {/* Top overlay: Agent name + Recording */}
      <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/60 to-transparent z-10">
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
