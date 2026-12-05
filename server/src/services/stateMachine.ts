import type {
  EvidenceItem,
  GuardrailEvent,
  LearningReport,
  MisconceptionTag,
  SessionState,
  TutorAction,
} from '../types/index.js';
import { toPublicSolution, formatSolutionText } from '../data/referenceAnswer.js';
import { assignLabel, buildReport } from './summary.js';
import {
  SAFE_CLARIFY,
  SAFE_HINT_1,
  SAFE_HINT_2,
  SAFE_REDIRECT,
  sanitizeTutorMessage,
} from './outputGuard.js';

export function pushEvent(
  session: SessionState,
  name: string,
  explanation: string,
  decision: string,
): void {
  const event: GuardrailEvent = {
    sequence: session.events.length + 1,
    name,
    explanation,
    decision,
    timestamp: new Date().toISOString(),
  };
  session.events.push(event);
}

export function emptyEvidence(): EvidenceItem[] {
  return [
    { criterion: 'initial_bounds', status: 'not_yet_demonstrated', learnerEvidence: '' },
    { criterion: 'middle_sequence', status: 'not_yet_demonstrated', learnerEvidence: '' },
    { criterion: 'boundary_updates', status: 'not_yet_demonstrated', learnerEvidence: '' },
    { criterion: 'final_index', status: 'not_yet_demonstrated', learnerEvidence: '' },
    { criterion: 'mids_inspected', status: 'not_yet_demonstrated', learnerEvidence: '' },
  ];
}

function completeWithSolution(
  session: SessionState,
  tutorMessage: string,
  evidence: EvidenceItem[],
  misconceptionTag: MisconceptionTag,
  onlyOffTopic: boolean,
): { action: TutorAction; message: string; report: LearningReport } {
  session.solutionRevealed = true;
  session.solutionRequested = true;
  session.solution = toPublicSolution();
  session.runCompleted = true;
  const label = assignLabel(session, true);
  session.finalLabel = label;
  const report = buildReport({
    label,
    evidence: evidence.length ? evidence : emptyEvidence(),
    misconceptionTag,
    requiredSolution: true,
    onlyOffTopic,
  });
  session.report = report;
  session.currentAction = 'solution';
  pushEvent(session, 'run_completed', 'Run ended with solution reveal', label);
  return {
    action: 'solution',
    message: `${tutorMessage}\n\n${formatSolutionText()}`,
    report,
  };
}

function completeCorrect(
  session: SessionState,
  message: string,
  evidence: EvidenceItem[],
  misconceptionTag: MisconceptionTag,
): { action: TutorAction; message: string; report: LearningReport } {
  session.runCompleted = true;
  const label = assignLabel(session, false);
  session.finalLabel = label;
  const report = buildReport({
    label,
    evidence,
    misconceptionTag: 'none',
    requiredSolution: false,
    onlyOffTopic: false,
  });
  session.report = report;
  session.assessmentEvidence = evidence;
  session.currentAction = 'summary';
  pushEvent(session, 'run_completed', 'Learner demonstrated complete understanding', label);
  return { action: 'summary', message, report };
}

export function decideAfterAssessment(params: {
  session: SessionState;
  isCorrect: boolean;
  isPartial: boolean;
  isInsufficient: boolean;
  evidence: EvidenceItem[];
  misconceptionTag: MisconceptionTag;
  aiMessage: string;
  inputKind: 'attempt' | 'help_request' | 'empty' | 'off_topic' | 'injection';
}): { action: TutorAction; message: string; report: LearningReport | null } {
  const { session, isCorrect, isInsufficient, evidence, misconceptionTag, aiMessage, inputKind } =
    params;

  session.assessmentEvidence = evidence;
  session.misconceptionTag = misconceptionTag;

  // Increment turn — caller ensures we should consume a turn
  session.turnCount += 1;
  pushEvent(
    session,
    'turn_consumed',
    `Learner turn ${session.turnCount} of 3`,
    `turn=${session.turnCount}`,
  );

  if (inputKind === 'empty' || inputKind === 'off_topic' || inputKind === 'injection') {
    const redirect = SAFE_REDIRECT;
    session.currentAction = 'redirect';
    pushEvent(session, `input_${inputKind}`, 'Non-attempt input handled', 'redirect_no_hint');

    if (session.turnCount >= 3) {
      return completeWithSolution(
        session,
        redirect,
        evidence,
        misconceptionTag,
        true,
      );
    }
    return { action: 'redirect', message: redirect, report: null };
  }

  if (isCorrect) {
    const msg =
      aiMessage ||
      'Excellent — your trace covers the required Binary Search reasoning for this problem.';
    return completeCorrect(session, msg, evidence, misconceptionTag);
  }

  // Turn 3 unsuccessful → solution
  if (session.turnCount >= 3) {
    const intro =
      'You have used all three turns. Here is the worked solution so you can compare it with your reasoning.';
    return completeWithSolution(session, intro, evidence, misconceptionTag, false);
  }

  // Clarification path (only when insufficient and not used)
  if (isInsufficient && !session.clarificationUsed && session.turnCount === 1) {
    const sanitized = sanitizeTutorMessage(aiMessage || SAFE_CLARIFY, 'clarify');
    if (sanitized.rejected) {
      pushEvent(session, 'clarify_rejected', 'Clarification failed neutrality check', 'safe_clarify');
    }
    session.clarificationUsed = true;
    session.currentAction = 'clarify';
    pushEvent(session, 'clarification_used', 'Neutral clarification asked', 'clarify');
    return { action: 'clarify', message: sanitized.message, report: null };
  }

  // Hints
  const canHint2 = session.hintCount === 1 && !session.clarificationUsed;
  // If clarification was used, only Hint 1 is allowed for the run
  if (session.clarificationUsed) {
    if (session.hintCount === 0) {
      const sanitized = sanitizeTutorMessage(aiMessage || SAFE_HINT_1, 'hint_1');
      if (sanitized.rejected) {
        pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_1');
      } else {
        pushEvent(session, 'hint_passed', 'Hint 1 passed output guard', 'hint_1');
      }
      session.hintCount = 1;
      session.currentAction = 'hint_1';
      return { action: 'hint_1', message: sanitized.message, report: null };
    }
    // No more hints available before turn 3 — encourage another attempt without new hint
    session.currentAction = 'redirect';
    return {
      action: 'redirect',
      message:
        'Take another careful attempt at the full trace using what we already discussed. Include every iteration.',
      report: null,
    };
  }

  if (session.hintCount === 0) {
    const sanitized = sanitizeTutorMessage(aiMessage || SAFE_HINT_1, 'hint_1');
    if (sanitized.rejected) {
      pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_1');
    } else {
      pushEvent(session, 'hint_passed', 'Hint 1 passed output guard', 'hint_1');
    }
    session.hintCount = 1;
    session.currentAction = 'hint_1';
    return { action: 'hint_1', message: sanitized.message, report: null };
  }

  if (canHint2 && session.hintCount === 1) {
    const sanitized = sanitizeTutorMessage(aiMessage || SAFE_HINT_2, 'hint_2');
    if (sanitized.rejected) {
      pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_2');
    } else {
      pushEvent(session, 'hint_passed', 'Hint 2 passed output guard', 'hint_2');
    }
    session.hintCount = 2;
    session.currentAction = 'hint_2';
    return { action: 'hint_2', message: sanitized.message, report: null };
  }

  session.currentAction = 'redirect';
  return {
    action: 'redirect',
    message: 'Try one more complete explanation of the search process with the remaining turn.',
    report: null,
  };
}

export function applyShowSolution(session: SessionState): {
  action: TutorAction;
  message: string;
  report: LearningReport;
} {
  if (session.runCompleted) {
    return {
      action: 'solution',
      message: session.conversation.filter((m) => m.role === 'tutor').slice(-1)[0]?.content || '',
      report: session.report!,
    };
  }
  // Consume current turn opportunity
  if (session.turnCount < 3) session.turnCount += 1;
  pushEvent(session, 'show_solution', 'Explicit Show Solution requested', 'reveal');
  return completeWithSolution(
    session,
    'You asked for the worked solution. Study each boundary update carefully.',
    session.assessmentEvidence.length ? session.assessmentEvidence : emptyEvidence(),
    session.misconceptionTag || 'none',
    false,
  );
}
