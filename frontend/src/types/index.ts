export interface TranscriptMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  agent?: string;
  timestamp: number;
}

export interface ToolCall {
  id: string;
  tool: string;
  args: Record<string, unknown>;
  timestamp: number;
  result?: ToolResult;
}

export interface ToolResult {
  tool: string;
  result: Record<string, unknown>;
  timestamp: number;
}

export interface CapturedImage {
  id: string;
  src: string; // base64 data URL
  label?: string;
  timestamp: number;
  type: 'capture' | 'annotated' | 'estimate';
}

export interface AgentTransfer {
  from: string;
  to: string;
  timestamp: number;
}

export interface ClaimProgress {
  identityVerified: boolean;
  lossTypeIdentified: boolean;
  damageDocumented: boolean;
  weatherVerified: boolean;
  fraudAnalyzed: boolean;
  estimateGenerated: boolean;
  triageDecided: boolean;
  summaryConfirmed: boolean;
  fnolSubmitted: boolean;
}

export interface SessionState {
  connected: boolean;
  recording: boolean;
  sessionId: string | null;
  currentAgent: string;
  transcripts: TranscriptMessage[];
  toolCalls: ToolCall[];
  images: CapturedImage[];
  claimProgress: ClaimProgress;
  sessionStartTime: number | null;
  agentTransferFlash: boolean;
}

export type WSIncomingMessage =
  | { type: 'transcript'; role: 'user' | 'agent'; text: string }
  | { type: 'tool_call'; tool: string; args: Record<string, unknown> }
  | { type: 'tool_result'; tool: string; result: Record<string, unknown> }
  | { type: 'agent_transfer'; from: string; to: string }
  | { type: 'session_start'; session_id: string; agent: string }
  | { type: 'turn_complete' };
