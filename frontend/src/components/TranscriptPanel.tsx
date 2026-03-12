import { useEffect, useRef } from 'react';
import type { TranscriptMessage } from '../types';

interface TranscriptPanelProps {
  transcripts: TranscriptMessage[];
  currentAgent: string;
  thinking?: boolean;
}

export default function TranscriptPanel({ transcripts, currentAgent: _currentAgent, thinking }: TranscriptPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevAgentRef = useRef<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts, thinking]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border flex items-center gap-2">
        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
          />
        </svg>
        <h2 className="font-semibold text-sm text-text">Conversation</h2>
        <span className="ml-auto text-xs text-text-muted">{transcripts.length} messages</span>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
        {transcripts.length === 0 && !thinking && (
          <div className="flex items-center justify-center h-full text-text-muted text-sm">
            <div className="text-center">
              <svg
                className="w-12 h-12 mx-auto mb-3 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
              <p>Start speaking to begin your claim</p>
            </div>
          </div>
        )}

        {transcripts.map((msg) => {
          const showAgentLabel =
            msg.role === 'agent' && msg.agent && msg.agent !== prevAgentRef.current;
          if (msg.role === 'agent' && msg.agent) {
            prevAgentRef.current = msg.agent;
          }

          const isTransfer = msg.id.startsWith('transfer_');

          return (
            <div key={msg.id}>
              {isTransfer && (
                <div className="flex justify-center my-2 fade-in-up">
                  <div className="bg-primary/10 text-primary text-xs font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                      />
                    </svg>
                    {msg.text}
                  </div>
                </div>
              )}

              {!isTransfer && showAgentLabel && (
                <div className="text-xs text-primary font-medium mb-1 ml-1 fade-in-up">
                  {msg.agent} Agent
                </div>
              )}

              {!isTransfer && (
                <div
                  className={`flex fade-in-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-primary text-white rounded-br-md'
                        : 'bg-white text-text border border-border rounded-bl-md shadow-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Thinking indicator */}
        {thinking && (
          <div className="flex justify-start fade-in-up">
            <div className="bg-white text-text border border-border rounded-2xl rounded-bl-md shadow-sm px-4 py-3 flex items-center gap-2">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs text-text-muted ml-1">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
