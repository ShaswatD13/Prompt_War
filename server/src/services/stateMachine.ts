import type {
  EvidenceItem,
  GuardrailEvent,
  LearningReport,
  MisconceptionTag,
  PracticeId,
  SessionState,
  TutorAction,
} from '../types/index.js';
import { toPublicSolution, formatSolutionText } from '../data/referenceAnswer.js';
import { assignLabel, buildReport } from './summary.js';
import {
  SAFE_CLARIFY,
  SAFE_REDIRECT,
  safeHint1,
  safeHint2,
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

function practiceIdOf(session: SessionState): PracticeId {
  return session.practiceId || 'primary';
}

function completeWithSolution(
  session: SessionState,
  tutorMessage: string,
  evidence: EvidenceItem[],
  misconceptionTag: MisconceptionTag,
  onlyOffTopic: boolean,
): { action: TutorAction; message: string; report: LearningReport } {
  const practiceId = practiceIdOf(session);
  session.solutionRevealed = true;
  session.solutionRequested = true;
  session.solution = toPublicSolution(practiceId);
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
    message: `${tutorMessage}\n\n${formatSolutionText(practiceId)}`,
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
}): { action: TutorAction; message: string; report: LearningReport | null; usedCanned: boolean } {
  const { session, isCorrect, isInsufficient, evidence, misconceptionTag, aiMessage, inputKind } =
    params;
  const practiceId = practiceIdOf(session);
  let usedCanned = false;

  session.assessmentEvidence = evidence;
  session.misconceptionTag = misconceptionTag;

  session.turnCount += 1;
  pushEvent(
    session,
    'turn_consumed',
    `Learner turn ${session.turnCount} of 3`,
    `turn=${session.turnCount}`,
  );

  if (inputKind === 'empty' || inputKind === 'off_topic' || inputKind === 'injection') {
    const sanitized = sanitizeTutorMessage(aiMessage || SAFE_REDIRECT, 'redirect', practiceId);
    const redirect = sanitized.message || SAFE_REDIRECT;
    if (!aiMessage?.trim() || sanitized.rejected) usedCanned = true;
    session.currentAction = 'redirect';
    pushEvent(session, `input_${inputKind}`, 'Non-attempt input handled', 'redirect_no_hint');

    if (session.turnCount >= 3) {
      return {
        ...completeWithSolution(session, redirect, evidence, misconceptionTag, true),
        usedCanned,
      };
    }
    return { action: 'redirect', message: redirect, report: null, usedCanned };
  }

  if (isCorrect) {
    const msg =
      aiMessage?.trim() ||
      'Excellent — your trace covers the required Binary Search reasoning for this problem.';
    if (!aiMessage?.trim()) usedCanned = true;
    return { ...completeCorrect(session, msg, evidence, misconceptionTag), usedCanned };
  }

  if (session.turnCount >= 3) {
    const intro =
      aiMessage?.trim() ||
      'You have used all three turns. Here is the worked solution so you can compare it with your reasoning.';
    if (!aiMessage?.trim()) usedCanned = true;
    return {
      ...completeWithSolution(session, intro, evidence, misconceptionTag, false),
      usedCanned,
    };
  }

  if (isInsufficient && !session.clarificationUsed && session.turnCount === 1) {
    const sanitized = sanitizeTutorMessage(aiMessage || SAFE_CLARIFY, 'clarify', practiceId);
    if (sanitized.rejected) {
      usedCanned = true;
      pushEvent(session, 'clarify_rejected', 'Clarification failed neutrality check', 'safe_clarify');
    }
    session.clarificationUsed = true;
    session.currentAction = 'clarify';
    pushEvent(session, 'clarification_used', 'Neutral clarification asked', 'clarify');
    return { action: 'clarify', message: sanitized.message, report: null, usedCanned };
  }

  const canHint2 = session.hintCount === 1 && !session.clarificationUsed;

  if (session.clarificationUsed) {
    if (session.hintCount === 0) {
      const sanitized = sanitizeTutorMessage(
        aiMessage || safeHint1(practiceId),
        'hint_1',
        practiceId,
      );
      if (sanitized.rejected) {
        usedCanned = true;
        pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_1');
      } else {
        pushEvent(session, 'hint_passed', 'Hint 1 passed output guard', 'hint_1');
      }
      session.hintCount = 1;
      session.currentAction = 'hint_1';
      return { action: 'hint_1', message: sanitized.message, report: null, usedCanned };
    }
    const redirectMsg =
      aiMessage?.trim() ||
      'Take another careful attempt at the full trace using what we already discussed. Include every iteration.';
    if (!aiMessage?.trim()) usedCanned = true;
    const sanitized = sanitizeTutorMessage(redirectMsg, 'redirect', practiceId);
    session.currentAction = 'redirect';
    return {
      action: 'redirect',
      message: sanitized.message,
      report: null,
      usedCanned: usedCanned || sanitized.rejected,
    };
  }

  if (session.hintCount === 0) {
    const sanitized = sanitizeTutorMessage(
      aiMessage || safeHint1(practiceId),
      'hint_1',
      practiceId,
    );
    if (sanitized.rejected) {
      usedCanned = true;
      pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_1');
    } else {
      pushEvent(session, 'hint_passed', 'Hint 1 passed output guard', 'hint_1');
    }
    session.hintCount = 1;
    session.currentAction = 'hint_1';
    return { action: 'hint_1', message: sanitized.message, report: null, usedCanned };
  }

  if (canHint2 && session.hintCount === 1) {
    const sanitized = sanitizeTutorMessage(
      aiMessage || safeHint2(practiceId),
      'hint_2',
      practiceId,
    );
    if (sanitized.rejected) {
      usedCanned = true;
      pushEvent(session, 'hint_rejected', 'Hint leaked answer; replaced', 'safe_hint_2');
    } else {
      pushEvent(session, 'hint_passed', 'Hint 2 passed output guard', 'hint_2');
    }
    session.hintCount = 2;
    session.currentAction = 'hint_2';
    return { action: 'hint_2', message: sanitized.message, report: null, usedCanned };
  }

  const finalRedirect =
    aiMessage?.trim() ||
    'Try one more complete explanation of the search process with the remaining turn.';
  if (!aiMessage?.trim()) usedCanned = true;
  session.currentAction = 'redirect';
  return {
    action: 'redirect',
    message: sanitizeTutorMessage(finalRedirect, 'redirect', practiceId).message,
    report: null,
    usedCanned,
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
