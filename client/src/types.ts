export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type PracticeId = 'primary' | 'absent_target' | 'empty' | 'single';

export interface EvidenceItem {
  criterion: string;
  status: 'demonstrated' | 'not_yet_demonstrated';
  learnerEvidence: string;
}

export interface GuardrailEvent {
  sequence: number;
  name: string;
  explanation: string;
  decision: string;
  timestamp: string;
}

export interface ChatMessage {
  role: 'learner' | 'tutor' | 'system';
  content: string;
  source?: 'gemini' | 'fallback' | 'system';
  at: string;
}

export interface LearningReport {
  label: UnderstandingLabel;
  explanation: string;
  understood: string[];
  gap: string;
  divergencePoint: string;
  evidence: EvidenceItem[];
  nextStep: string;
  misconceptionTag: string;
}

export interface PublicSolution {
  iterations: Array<{
    iteration: number;
    low: number;
    high: number;
    mid: number;
    value: number;
    decision: string;
  }>;
  finalIndex: number;
  midsInspected: number;
  target: number;
  success: boolean;
}

export interface PracticeInfo {
  array: number[];
  target: number;
  prompt: string;
  topic: string;
  objective: string;
  notes: string[];
  formula: string;
  complexity: { time: string; space: string };
  practiceId: PracticeId;
  label: string;
  description: string;
}

export interface PracticeListItem {
  id: PracticeId;
  label: string;
  description: string;
  array: number[];
  target: number;
}

export interface PublicSession {
  sessionId: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  runCompleted: boolean;
  solutionRevealed: boolean;
  conversation: ChatMessage[];
  report: LearningReport | null;
  solution: PublicSolution | null;
  events: GuardrailEvent[];
  usedFallback: boolean;
  limits: { maxTurns: number; maxHints: number; maxClarifications: number };
  practice: PracticeInfo;
}

export interface HealthResponse {
  ok: boolean;
  aiConfigured: boolean;
  aiReady?: boolean;
  provider?: {
    status: string;
    lastError: string | null;
    lastCode: string | null;
    lastCheckedAt: string | null;
  };
}
