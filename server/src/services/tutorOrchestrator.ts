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
    const hasSearchSignal =
      /(mid|low|high|array|index|target|binary|search|half|sorted|floor)/i.test(message);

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
        // Only clarify when there is no Binary Search signal at all
        insufficient: !hasSearchSignal && message.trim().length < 24,
        misconceptionTag: preVerify.misconceptionTag,
      });
      pushEvent(session, 'fallback_used', 'GEMINI_API_KEY missing; labelled fallback', 'fallback');
    } else {
      try {
        const allowed: string[] = [];
        // Prefer hints over clarify when the learner already mentioned search concepts
        if (!session.clarificationUsed && !hasSearchSignal) allowed.push('clarify');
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
          // Labelled rule-based fallback when provider fails (turn still processed).
          pushEvent(session, 'provider_failure', err.message, err.code);
          source = 'fallback';
          session.usedFallback = true;
          ai = fallbackAssessment({
            learnerMessage: message,
            hintCount: session.hintCount,
            verifiedCorrect: preVerify.isCorrect,
            verifiedPartial: preVerify.isPartial,
            insufficient: !hasSearchSignal && message.trim().length < 24,
            misconceptionTag: preVerify.misconceptionTag,
          });
          ai.message = `[Provider fallback — not live AI: ${err.code}] ${ai.message}`;
          pushEvent(
            session,
            'fallback_used',
            'Gemini unavailable; using labelled rule-based fallback',
            err.code,
          );
        } else {
          throw err;
        }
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

    // Incomplete Binary Search attempts (e.g. "it starts from mid") get a hint, not clarify
    const isInsufficient =
      inputType === 'attempt' &&
      !verified.isCorrect &&
      !verified.isPartial &&
      !hasSearchSignal &&
      (ai?.correctness === 'insufficient' || message.trim().split(/\s+/).length < 4);

    // If the model still asked to "clarify which part", replace with a real Hint 1 for on-topic attempts
    let tutorDraft = ai?.message || '';
    if (
      hasSearchSignal &&
      /clarify which part|which part of your attempt|would you like me to evaluate/i.test(tutorDraft)
    ) {
      tutorDraft = '';
    }

    const decision = decideAfterAssessment({
      session,
      isCorrect: verified.isCorrect,
      isPartial: verified.isPartial,
      isInsufficient:
        isInsufficient ||
        (inputType === 'help_request' &&
          !hasSearchSignal &&
          !session.clarificationUsed &&
          session.turnCount === 0),
      evidence: verified.evidence.length ? verified.evidence : emptyEvidence(),
      misconceptionTag: verified.misconceptionTag,
      aiMessage: tutorDraft,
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
