export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type PracticeId = 'primary' | 'absent_target' | 'empty' | 'single';

export type TutorLanguage = 'en' | 'hi' | 'hinglish';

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
  finalIndex: number | null;
  midsInspected: number;
  success: boolean;
  target: number;
}

export interface PracticeInfo {
  practiceId: PracticeId;
  label: string;
  topic: string;
  objective: string;
  array: number[];
  target: number;
  prompt: string;
  notes: string[];
  formula: string;
  complexity: { time: string; space: string };
  steps?: string[];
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
  language: TutorLanguage;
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
  service: string;
  aiConfigured: boolean;
  aiReady?: boolean;
  provider?: {
    status: string;
    lastError: string | null;
    lastCode: string | null;
    lastCheckedAt: string | null;
  };
  timestamp: string;
}

/* ——— CodeLab ——— */

export type CodeLabLang = 'python' | 'java' | 'cpp';

export type CodeLabVerdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Execution Unavailable';

export interface CodeLabSampleTest {
  id: string;
  arr: number[];
  target: number;
  expected: number;
}

export interface CodeLabProblem {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  learningObjective: string;
  statement: string;
  inputSpec: string;
  outputSpec: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation?: string }>;
  hints: string[];
  functionName: string;
  starters: Record<CodeLabLang, string>;
  sampleTests: CodeLabSampleTest[];
}

export interface CodeLabCaseResult {
  id: string;
  hidden: boolean;
  passed: boolean;
  arr?: number[];
  target?: number;
  expected?: number;
  got?: string | null;
  stderr?: string;
  status: CodeLabVerdict;
}

export interface CodeLabRunResult {
  verdict: CodeLabVerdict;
  passed: number;
  total: number;
  cases: CodeLabCaseResult[];
  compileStderr?: string;
  engineDetail?: string;
}

export interface CodeLabExecutionHealth {
  available: boolean;
  engine: string;
  languages: string[];
  detail?: string;
  note?: string;
}

export interface CodeCoachReply {
  message: string;
  hintLevel: 'nudge' | 'guide' | 'solution';
  focus: string;
  source?: 'gemini' | 'fallback';
  providerError?: string;
}
