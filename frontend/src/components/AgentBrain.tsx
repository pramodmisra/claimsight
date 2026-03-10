import { useEffect, useState } from 'react';
import type { ClaimProgress, ToolCall } from '../types';

interface AgentBrainProps {
  currentAgent: string;
  sessionStartTime: number | null;
  toolCalls: ToolCall[];
  claimProgress: ClaimProgress;
  agentTransferFlash: boolean;
}

const PROGRESS_STEPS: { key: keyof ClaimProgress; label: string }[] = [
  { key: 'identityVerified', label: 'Identity verified' },
  { key: 'lossTypeIdentified', label: 'Loss type identified' },
  { key: 'damageDocumented', label: 'Damage documented' },
  { key: 'weatherVerified', label: 'Weather verified' },
  { key: 'fraudAnalyzed', label: 'Fraud analysis complete' },
  { key: 'estimateGenerated', label: 'Estimate generated' },
  { key: 'triageDecided', label: 'Triage decision made' },
  { key: 'summaryConfirmed', label: 'Summary confirmed' },
  { key: 'fnolSubmitted', label: 'FNOL submitted' },
];

const AGENT_DISPLAY: Record<string, { label: string; color: string }> = {
  claimsight_triage: { label: 'Triage', color: 'bg-blue-500' },
  maya_property: { label: 'Maya (Property)', color: 'bg-emerald-500' },
  alex_auto: { label: 'Alex (Auto)', color: 'bg-amber-500' },
  jordan_liability: { label: 'Jordan (Liability)', color: 'bg-purple-500' },
  fraud_sentinel: { label: 'Fraud Sentinel', color: 'bg-red-500' },
  weather_verifier: { label: 'Weather Verifier', color: 'bg-cyan-500' },
};

const TOOL_ICONS: Record<string, string> = {
  policy_lookup: '🔍',
  photo_capture: '📸',
  annotate_damage: '🎨',
  damage_assessment: '📋',
  estimate_repair: '💰',
  generate_cost_infographic: '📊',
  generate_repair_viz: '🖼️',
  verify_weather_conditions: '🌦️',
  analyze_sentiment: '💬',
  analyze_narrative_consistency: '🔎',
  check_photo_metadata: '🔒',
  detect_claim_patterns: '📈',
  calculate_fraud_risk_score: '🛡️',
  detect_ai_generated_image: '🔬',
  verify_content_provenance: '📜',
  detect_synthetic_voice: '🎙️',
  calculate_media_authenticity_score: '🏆',
  verify_purchase_transaction: '🏦',
  validate_repair_receipt: '🧾',
  get_financial_verification_summary: '📑',
  triage_claim_decision: '⚡',
  generate_adjuster_brief: '📝',
  submit_fnol: '✅',
  send_summary: '📧',
  transfer_to_agent: '🔄',
};

const AVAILABLE_TOOLS = [
  'policy_lookup',
  'photo_capture',
  'annotate_damage',
  'damage_assessment',
  'estimate_repair',
  'generate_cost_infographic',
  'generate_repair_viz',
  'verify_weather_conditions',
  'analyze_sentiment',
  'calculate_fraud_risk_score',
  'detect_ai_generated_image',
  'verify_content_provenance',
  'detect_synthetic_voice',
  'calculate_media_authenticity_score',
  'verify_purchase_transaction',
  'validate_repair_receipt',
  'get_financial_verification_summary',
  'triage_claim_decision',
  'generate_adjuster_brief',
  'submit_fnol',
  'send_summary',
];

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}m ${sec.toString().padStart(2, '0')}s`;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMinutes()}:${d.getSeconds().toString().padStart(2, '0')}`;
}

function formatToolArgs(args: Record<string, unknown>): string {
  const vals = Object.values(args);
  if (vals.length === 0) return '()';
  if (vals.length === 1) return `("${vals[0]}")`;
  return `(${vals.map((v) => `"${v}"`).join(', ')})`;
}

export default function AgentBrain({
  currentAgent,
  sessionStartTime,
  toolCalls,
  claimProgress,
  agentTransferFlash,
}: AgentBrainProps) {
  const [elapsed, setElapsed] = useState('0m 00s');

  useEffect(() => {
    if (!sessionStartTime) {
      setElapsed('0m 00s');
      return;
    }
    const timer = setInterval(() => {
      setElapsed(formatDuration(Date.now() - sessionStartTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionStartTime]);

  const recentActions = toolCalls.slice(-6).reverse();
  const completedSteps = PROGRESS_STEPS.filter((s) => claimProgress[s.key]).length;

  return (
    <div
      className={`flex flex-col h-full transition-all duration-300 ${
        agentTransferFlash ? 'agent-transfer-flash' : ''
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center gap-2">
        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
        <h2 className="font-semibold text-sm text-text">Agent Brain</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-5">
        {/* Active Agent & Session */}
        <div className="bg-white rounded-lg border border-border p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-text-muted uppercase tracking-wide">
              Active Agent
            </span>
            <div
              className={`w-2 h-2 rounded-full ${sessionStartTime ? 'bg-green-500' : 'bg-gray-300'}`}
            />
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${AGENT_DISPLAY[currentAgent]?.color || 'bg-primary'}`}>
              <span className="font-bold text-sm">{(AGENT_DISPLAY[currentAgent]?.label || currentAgent)[0]}</span>
            </div>
            <div>
              <p className="font-semibold text-text text-sm">{AGENT_DISPLAY[currentAgent]?.label || currentAgent}</p>
              <p className="text-xs text-text-muted">Session: {elapsed}</p>
            </div>
          </div>
        </div>

        {/* Recent Actions */}
        <div>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
            Recent Actions
          </h3>
          {recentActions.length === 0 ? (
            <p className="text-xs text-text-muted italic">No actions yet</p>
          ) : (
            <div className="space-y-1.5">
              {recentActions.map((tc) => (
                <div
                  key={tc.id}
                  className="flex items-start gap-2 text-xs bg-white rounded-md border border-border p-2 shadow-sm fade-in-up"
                >
                  <span className="text-text-muted font-mono shrink-0">
                    [{formatTime(tc.timestamp)}]
                  </span>
                  <span className="font-mono text-primary-dark font-medium break-all">
                    {TOOL_ICONS[tc.tool] || '⚙️'} {tc.tool}
                    {formatToolArgs(tc.args)}
                  </span>
                  {tc.result && (
                    <svg
                      className="w-3.5 h-3.5 text-green-500 shrink-0 ml-auto mt-0.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Claim Progress */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide">
              Claim Progress
            </h3>
            <span className="text-xs text-text-muted">
              {completedSteps}/{PROGRESS_STEPS.length}
            </span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-gray-200 rounded-full h-1.5 mb-3">
            <div
              className="bg-primary h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${(completedSteps / PROGRESS_STEPS.length) * 100}%` }}
            />
          </div>
          <div className="space-y-2">
            {PROGRESS_STEPS.map((step) => {
              const done = claimProgress[step.key];
              return (
                <div key={step.key} className="flex items-center gap-2 text-sm">
                  {done ? (
                    <svg className="w-4 h-4 text-green-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />
                  )}
                  <span className={done ? 'text-text line-through opacity-60' : 'text-text'}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tools Available */}
        <div>
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
            Tools Available
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {AVAILABLE_TOOLS.map((tool) => {
              const used = toolCalls.some((tc) => tc.tool === tool);
              return (
                <span
                  key={tool}
                  className={`text-xs font-mono px-2 py-1 rounded-md border ${
                    used
                      ? 'bg-primary/10 text-primary border-primary/20'
                      : 'bg-gray-50 text-text-muted border-border'
                  }`}
                >
                  {tool}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
