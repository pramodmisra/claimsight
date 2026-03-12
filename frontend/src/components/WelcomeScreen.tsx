import DemoScenarios from './DemoScenarios';

interface WelcomeScreenProps {
  onStart: () => void;
  onStartWithScenario: (text: string) => void;
}

export default function WelcomeScreen({ onStart, onStartWithScenario }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4 overflow-y-auto">
      <div className="max-w-4xl w-full text-center py-8">
        {/* Logo / Brand */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary rounded-2xl shadow-lg shadow-primary/30 mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-text mb-2">
            Claim<span className="text-primary">Sight</span>
          </h1>
          <p className="text-text-muted text-lg">
            AI-Powered Insurance Claims Assistant
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-border">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3 mx-auto">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-text text-sm mb-1">Voice-First</h3>
            <p className="text-xs text-text-muted">
              Speak naturally — AI listens, understands, and responds with a distinct voice for each specialist agent.
            </p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-border">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3 mx-auto">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-text text-sm mb-1">Vision-Enabled</h3>
            <p className="text-xs text-text-muted">
              Show damage via camera — AI analyzes, annotates, and estimates repair costs.
            </p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-border">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3 mx-auto">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <h3 className="font-semibold text-text text-sm mb-1">Multi-Agent AI</h3>
            <p className="text-xs text-text-muted">
              Specialized agents handle intake, property, auto, and medical claims.
            </p>
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="inline-flex items-center gap-3 bg-primary hover:bg-primary-dark text-white font-semibold px-10 py-4 rounded-2xl text-lg transition-all shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 hover:-translate-y-0.5"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
          Start New Claim
        </button>

        <p className="mt-6 text-xs text-text-muted">
          Microphone and camera access required. Your session is private and secure.
        </p>

        {/* Demo Scenarios */}
        <DemoScenarios onSelectScenario={onStartWithScenario} />

        {/* Powered by */}
        <div className="mt-10 flex items-center justify-center gap-2 text-xs text-text-muted">
          <span>Powered by</span>
          <span className="font-semibold text-text">Google Gemini</span>
          <span>+</span>
          <span className="font-semibold text-text">Agent Development Kit</span>
        </div>
      </div>
    </div>
  );
}
