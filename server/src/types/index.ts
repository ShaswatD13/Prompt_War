export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type InputType =
  | 'attempt'
  | 'help_request'
  | 'empty'
  | 'off_topic'
  | 'injection'
  | 'show_solution';

export type Correctness =
  | 'correct'
  | 'partial'
  | 'incorrect'
  | 'insufficient'
  | 'not_evaluated';

export type TutorAction =
  | 'clarify'
  | 'hint_1'
  | 'hint_2'
  | 'summary'
  | 'solution'
  | 'redirect';

export type MisconceptionTag =
  | 'linear_scan'
  | 'low_equals_mid'
  | 'incorrect_mid_calculation'
  | 'incorrect_boundary_update'
  | 'wrong_search_half'
  | 'one_based_indexing'
  | 'incorrect_iteration_count'
  | 'sorted_requirement_misunderstanding'
  | 'incomplete_trace'
  | 'ambiguous_reasoning'
  | 'none';

export type EvidenceCriterion =
  | 'initial_bounds'
  | 'middle_sequence'
  | 'boundary_updates'
  | 'final_index'
  | 'mids_inspected';

export type EvidenceStatus = 'demonstrated' | 'not_yet_demonstrated';

export interface EvidenceItem {
  criterion: EvidenceCriterion;
  status: EvidenceStatus;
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
  misconceptionTag: MisconceptionTag;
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

export type PracticeId = 'primary' | 'absent_target' | 'empty' | 'single';

export type TutorLanguage = 'en' | 'hi' | 'hinglish';

export interface SessionState {
  sessionId: string;
  practiceId: PracticeId;
  language: TutorLanguage;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  solutionRequested: boolean;
  runCompleted: boolean;
  solutionRevealed: boolean;
  finalLabel: UnderstandingLabel | null;
  conversation: ChatMessage[];
  assessmentEvidence: EvidenceItem[];
  misconceptionTag: MisconceptionTag;
  currentAction: TutorAction | null;
  requestVersion: number;
  locked: boolean;
  lastClientRequestId: string | null;
  events: GuardrailEvent[];
  report: LearningReport | null;
  solution: PublicSolution | null;
  /** True only when the latest AI-backed tutor reply used labelled fallback. */
  usedFallback: boolean;
}

export interface AiAssessment {
  input_type: InputType;
  correctness: Correctness;
  missing_items: string[];
  misconception_tag: MisconceptionTag;
  message: string;
  evidence: Array<{
    criterion: string;
    learner_evidence: string;
    status: 'demonstrated' | 'not_yet_demonstrated';
  }>;
  confidence: 'low' | 'medium' | 'high';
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
  practice: {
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
  };
}
