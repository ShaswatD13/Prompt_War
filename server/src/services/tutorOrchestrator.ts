import type { PublicSession, SessionState } from '../types/index.js';
import { publicPractice } from '../data/conceptCard.js';
import { classifyInput } from './classifier.js';
import { verifyLearnerText } from './verifier.js';
import {
  assessWithGemini,
  AiProviderError,
  fallbackAssessment,
  isAiConfigured,
} from './aiService.js';
import {
  applyShowSolution,
  decideAfterAssessment,
  emptyEvidence,
  pushEvent,
} from './stateMachine.js';
import {
  createSession,
  getSession,
  replaceSession,
} from './sessionStore.js';

export function toPublic(session: SessionState): PublicSession {
  return {
    sessionId: session.sessionId,
    turnCount: session.turnCount,
    hintCount: session.hintCount,
    clarificationUsed: session.clarificationUsed,
    runCompleted: session.runCompleted,
    solutionRevealed: session.solutionRevealed,
    conversation: session.conversation,
    report: session.report,
    solution: session.solutionRevealed ? session.solution : null,
    events: session.events,
    usedFallback: session.usedFallback,
    limits: { maxTurns: 3, maxHints: 2, maxClarifications: 1 },
    practice: publicPractice,
  };
}

export function startSession(): PublicSession {
  return toPublic(createSession());
}

export function readSession(sessionId: string): PublicSession | null {
  const s = getSession(sessionId);
  return s ? toPublic(s) : null;
}

export function newRun(sessionId: string): PublicSession {
  const existing = getSession(sessionId);
  const next = createSession();
  if (existing) replaceSession(sessionId, next);
  return toPublic(next);
}

export async function handleReveal(sessionId: string): Promise<PublicSession> {
  const session = getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.locked) throw Object.assign(new Error('Request in progress'), { status: 409 });

  session.locked = true;
  try {
    if (session.runCompleted) return toPublic(session);
    const result = applyShowSolution(session);
    session.conversation.push({
      role: 'learner',
      content: '[Show Solution]',
      at: new Date().toISOString(),
    });
    session.conversation.push({
      role: 'tutor',
      content: result.message,
      source: 'system',
      at: new Date().toISOString(),
    });
    return toPublic(session);
  } finally {
    session.locked = false;
  }
}

export async function handleMessage(
  sessionId: string,
  message: string,
  clientRequestId?: string,
): Promise<PublicSession> {
  const session = getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });

  if (session.runCompleted) {
    throw Object.assign(new Error('Run already completed. Start a new run.'), { status: 400 });
  }
  if (session.turnCount >= 3) {
    throw Object.assign(new Error('No turns remaining'), { status: 400 });
  }
  if (session.locked) {
    throw Object.assign(new Error('Request already in progress'), { status: 409 });
  }
  if (clientRequestId && session.lastClientRequestId === clientRequestId) {
    return toPublic(session);
  }

  session.locked = true;
  session.requestVersion += 1;
  if (clientRequestId) session.lastClientRequestId = clientRequestId;

  try {
    const inputType = classifyInput(message);
    pushEvent(session, 'input_classified', 'Classifier finished', inputType);

    if (inputType === 'show_solution') {
      const result = applyShowSolution(session);
      session.conversation.push({
        role: 'learner',
        content: message,
        at: new Date().toISOString(),
      });
      session.conversation.push({
        role: 'tutor',
        content: result.message,
        source: 'system',
        at: new Date().toISOString(),
      });
      return toPublic(session);
    }

    // Deterministic verify first for attempts
    const preVerify = verifyLearnerText(message, null);

    let ai;
    let source: 'gemini' | 'fallback' = 'gemini';

    if (
      inputType === 'empty' ||
      inputType === 'off_topic' ||
      inputType === 'injection'
    ) {
      ai = null;
    } else if (!isAiConfigured()) {
      source = 'fallback';
      session.usedFallback = true;
      ai = fallbackAssessment({
        learnerMessage: message,
        hintCount: session.hintCount,
        verifiedCorrect: preVerify.isCorrect,
        verifiedPartial: preVerify.isPartial,
        insufficient: !preVerify.isCorrect && !preVerify.isPartial && message.trim().length < 40,
        misconceptionTag: preVerify.misconceptionTag,
      });
      pushEvent(session, 'fallback_used', 'GEMINI_API_KEY missing; labelled fallback', 'fallback');
    } else {
      try {
        const allowed: string[] = [];
        if (!session.clarificationUsed) allowed.push('clarify');
        if (session.hintCount === 0) allowed.push('hint_1');
        if (session.hintCount === 1 && !session.clarificationUsed) allowed.push('hint_2');
        allowed.push('redirect', 'summary');

        ai = await assessWithGemini({
          learnerMessage: message,
          turnCount: session.turnCount,
          hintCount: session.hintCount,
          clarificationUsed: session.clarificationUsed,
          allowed,
          conversationSummary: session.conversation
            .slice(-6)
            .map((m) => `${m.role}: ${m.content}`)
            .join('\n')
            .slice(0, 2000),
        });
        pushEvent(session, 'ai_assessment', 'Gemini assessment received', ai.correctness);
      } catch (err) {
        if (err instanceof AiProviderError) {
          // Do NOT consume turn on provider failure
          pushEvent(session, 'provider_failure', err.message, err.code);
          throw Object.assign(
            new Error(
              `AI provider unavailable (${err.code}). Your turn was NOT consumed. Please retry.`,
            ),
            { status: 503, code: err.code },
          );
        }
        throw err;
      }
    }

    const verified = verifyLearnerText(message, ai);
    if (verified.disagreement) {
      pushEvent(
        session,
        'ai_verifier_disagreement',
        'AI and verifier disagreed; verifier wins for correctness',
        verified.isCorrect ? 'verifier_correct' : 'verifier_incorrect',
      );
    } else {
      pushEvent(session, 'verifier_confirmed', 'Evidence verified', `correct=${verified.isCorrect}`);
    }

    const isInsufficient =
      inputType === 'attempt' &&
      !verified.isCorrect &&
      !verified.isPartial &&
      (ai?.correctness === 'insufficient' || message.trim().split(/\s+/).length < 12);

    const decision = decideAfterAssessment({
      session,
      isCorrect: verified.isCorrect,
      isPartial: verified.isPartial,
      isInsufficient:
        isInsufficient ||
        (inputType === 'help_request' && !session.clarificationUsed && session.turnCount === 0),
      evidence: verified.evidence.length ? verified.evidence : emptyEvidence(),
      misconceptionTag: verified.misconceptionTag,
      aiMessage: ai?.message || '',
      inputKind:
        inputType === 'help_request'
          ? 'attempt'
          : (inputType as 'attempt' | 'empty' | 'off_topic' | 'injection'),
    });

    session.conversation.push({
      role: 'learner',
      content: message,
      at: new Date().toISOString(),
    });
    session.conversation.push({
      role: 'tutor',
      content: decision.message,
      source: source === 'fallback' || !ai ? (session.usedFallback ? 'fallback' : 'system') : 'gemini',
      at: new Date().toISOString(),
    });

    return toPublic(session);
  } finally {
    session.locked = false;
  }
}
