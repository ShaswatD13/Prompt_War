import type {
  PracticeId,
  PublicSession,
  SessionState,
  TutorLanguage,
} from '../types/index.js';
import { publicPracticeFor } from '../data/conceptCard.js';
import { isPracticeId, listPublicPractices } from '../data/practiceProblems.js';
import { classifyInput } from './classifier.js';
import { verifyLearnerText } from './verifier.js';
import {
  assessWithGemini,
  AiProviderError,
  fallbackAssessment,
  isAiConfigured,
} from './aiService.js';
import { noteMissingKey } from './providerHealth.js';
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
import { hintLeaksAnswer } from './outputGuard.js';

export function isTutorLanguage(value: unknown): value is TutorLanguage {
  return value === 'en' || value === 'hi' || value === 'hinglish';
}

export function toPublic(session: SessionState): PublicSession {
  return {
    sessionId: session.sessionId,
    turnCount: session.turnCount,
    hintCount: session.hintCount,
    clarificationUsed: session.clarificationUsed,
    runCompleted: session.runCompleted,
    solutionRevealed: session.solutionRevealed,
    language: session.language || 'en',
    conversation: session.conversation,
    report: session.report,
    solution: session.solutionRevealed ? session.solution : null,
    events: session.events,
    usedFallback: session.usedFallback,
    limits: { maxTurns: 3, maxHints: 2, maxClarifications: 1 },
    practice: publicPracticeFor(session.practiceId),
  };
}

export function listPractices() {
  return listPublicPractices();
}

export function startSession(practiceId: PracticeId = 'primary'): PublicSession {
  const id = isPracticeId(practiceId) ? practiceId : 'primary';
  return toPublic(createSession(id));
}

export function readSession(sessionId: string): PublicSession | null {
  const s = getSession(sessionId);
  return s ? toPublic(s) : null;
}

export function newRun(sessionId: string, practiceId?: PracticeId): PublicSession {
  const existing = getSession(sessionId);
  const nextId =
    practiceId && isPracticeId(practiceId)
      ? practiceId
      : existing?.practiceId || 'primary';
  const lang = existing?.language || 'en';
  const next = createSession(nextId, lang);
  if (existing) replaceSession(sessionId, next);
  return toPublic(next);
}

/** Update language only — never consumes turns/hints/clarify. */
export function setSessionLanguage(
  sessionId: string,
  language: TutorLanguage,
): PublicSession {
  const session = getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.locked) throw Object.assign(new Error('Request in progress'), { status: 409 });
  session.language = language;
  pushEvent(session, 'language_updated', 'Tutor language preference changed', language);
  return toPublic(session);
}

export async function handleReveal(sessionId: string): Promise<PublicSession> {
  const session = getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.locked) throw Object.assign(new Error('Request in progress'), { status: 409 });

  session.locked = true;
  try {
    if (session.runCompleted) return toPublic(session);
    const result = applyShowSolution(session);
    session.usedFallback = false;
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
    const practiceId = session.practiceId || 'primary';
    const inputType = classifyInput(message);
    pushEvent(session, 'input_classified', 'Classifier finished', inputType);

    if (inputType === 'show_solution') {
      const result = applyShowSolution(session);
      session.usedFallback = false;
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

    const preVerify = verifyLearnerText(message, null, practiceId);
    const hasSearchSignal =
      /(mid|low|high|array|index|target|binary|search|half|sorted|floor)/i.test(message);

    let ai;
    let source: 'gemini' | 'fallback' | 'system' = 'gemini';

    if (
      inputType === 'empty' ||
      inputType === 'off_topic' ||
      inputType === 'injection'
    ) {
      ai = null;
      source = 'system';
    } else if (!isAiConfigured()) {
      noteMissingKey();
      source = 'fallback';
      ai = fallbackAssessment({
        learnerMessage: message,
        hintCount: session.hintCount,
        verifiedCorrect: preVerify.isCorrect,
        verifiedPartial: preVerify.isPartial,
        insufficient: !hasSearchSignal && message.trim().length < 24,
        misconceptionTag: preVerify.misconceptionTag,
        practiceId,
      });
      pushEvent(session, 'fallback_used', 'GEMINI_API_KEY missing; labelled fallback', 'fallback');
    } else {
      try {
        const allowed: string[] = [];
        if (!session.clarificationUsed && !hasSearchSignal) allowed.push('clarify');
        if (session.hintCount === 0) allowed.push('hint_1');
        if (session.hintCount === 1 && !session.clarificationUsed) allowed.push('hint_2');
        allowed.push('redirect', 'summary');

        const lang = session.language || 'en';
        ai = await assessWithGemini({
          learnerMessage: message,
          turnCount: session.turnCount,
          hintCount: session.hintCount,
          clarificationUsed: session.clarificationUsed,
          allowed,
          practiceId,
          language: lang,
          conversationSummary: session.conversation
            .slice(-6)
            .map((m) => `${m.role}: ${m.content}`)
            .join('\n')
            .slice(0, 2000),
        });

        // One regeneration if the draft leaks the answer
        if (ai.message && hintLeaksAnswer(ai.message, practiceId)) {
          pushEvent(session, 'hint_rejected', 'Live draft leaked; regenerating once', 'regen');
          try {
            ai = await assessWithGemini({
              learnerMessage: message,
              turnCount: session.turnCount,
              hintCount: session.hintCount,
              clarificationUsed: session.clarificationUsed,
              allowed,
              practiceId,
              language: lang,
              conversationSummary: session.conversation
                .slice(-6)
                .map((m) => `${m.role}: ${m.content}`)
                .join('\n')
                .slice(0, 2000),
              repairInstruction:
                'Your prior draft leaked the full answer. Rewrite the tutor message without revealing the mid sequence or final index. Stay Socratic.',
            });
          } catch {
            // keep first draft; sanitize will replace later
          }
        }

        pushEvent(session, 'ai_assessment', 'Gemini assessment received', ai.correctness);
        source = 'gemini';
      } catch (err) {
        if (err instanceof AiProviderError) {
          // Provider failure: labelled notice, do NOT consume a turn (README / PDF intent).
          pushEvent(session, 'provider_failure', err.message, err.code);
          session.conversation.push({
            role: 'learner',
            content: message,
            at: new Date().toISOString(),
          });
          session.conversation.push({
            role: 'tutor',
            content: `[Provider fallback — not live AI: ${err.code}] Gemini is temporarily unavailable. Your turn was not consumed — please try again in a moment.`,
            source: 'fallback',
            at: new Date().toISOString(),
          });
          session.usedFallback = true;
          pushEvent(
            session,
            'fallback_used',
            'Gemini unavailable; turn not consumed',
            err.code,
          );
          return toPublic(session);
        }
        throw err;
      }
    }

    const verified = verifyLearnerText(message, ai, practiceId);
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
      !hasSearchSignal &&
      (ai?.correctness === 'insufficient' || message.trim().split(/\s+/).length < 4);

    // Prefer live draft; prompt forbids "which part" — do not blank the message.
    let tutorDraft = ai?.message || '';
    if (
      hasSearchSignal &&
      /clarify which part|which part of your attempt|would you like me to evaluate/i.test(tutorDraft)
    ) {
      // Soft rewrite via sanitize path: strip meta-clarify into hint-safe empty so SAFE hint used only if needed
      tutorDraft = tutorDraft.replace(
        /(?:could you )?clarify which part[\s\S]{0,80}|which part of your attempt[\s\S]{0,40}|would you like me to evaluate[\s\S]{0,40}/gi,
        '',
      ).trim();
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

    // usedFallback reflects this turn only (not sticky forever)
    const thisTurnFallback = source === 'fallback';
    session.usedFallback = thisTurnFallback;

    let messageSource: 'gemini' | 'fallback' | 'system' = 'system';
    if (thisTurnFallback) messageSource = 'fallback';
    else if (source === 'gemini' && ai && !decision.usedCanned) messageSource = 'gemini';
    else if (source === 'gemini' && ai && decision.usedCanned) messageSource = 'system';
    else messageSource = 'system';

    // If Gemini draft survived sanitize, keep gemini even when usedCanned is false
    if (source === 'gemini' && ai && !decision.usedCanned) {
      messageSource = 'gemini';
    }

    session.conversation.push({
      role: 'learner',
      content: message,
      at: new Date().toISOString(),
    });
    session.conversation.push({
      role: 'tutor',
      content: decision.message,
      source: messageSource,
      at: new Date().toISOString(),
    });

    return toPublic(session);
  } finally {
    session.locked = false;
  }
}
