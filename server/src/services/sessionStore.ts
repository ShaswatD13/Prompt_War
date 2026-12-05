import { v4 as uuidv4 } from 'uuid';
import type { PracticeId, SessionState, TutorLanguage } from '../types/index.js';
import { getPracticeDef } from '../data/practiceProblems.js';

const sessions = new Map<string, SessionState>();

export function createSession(
  practiceId: PracticeId = 'primary',
  language: TutorLanguage = 'en',
): SessionState {
  const def = getPracticeDef(practiceId);
  const session: SessionState = {
    sessionId: uuidv4(),
    practiceId,
    language,
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    solutionRequested: false,
    runCompleted: false,
    solutionRevealed: false,
    finalLabel: null,
    conversation: [
      {
        role: 'tutor',
        content: `Welcome. I'm your MindMate tutor for Binary Search (${def.label}). Study the practice array and target on the left, then share your reasoning — I'll guide you with questions and hints rather than giving the answer away.`,
        source: 'system',
        at: new Date().toISOString(),
      },
    ],
    assessmentEvidence: [],
    misconceptionTag: 'none',
    currentAction: null,
    requestVersion: 0,
    locked: false,
    lastClientRequestId: null,
    events: [],
    report: null,
    solution: null,
    usedFallback: false,
  };
  sessions.set(session.sessionId, session);
  return session;
}

export function getSession(sessionId: string): SessionState | undefined {
  return sessions.get(sessionId);
}

export function deleteSession(sessionId: string): void {
  sessions.delete(sessionId);
}

export function replaceSession(oldId: string, next: SessionState): SessionState {
  sessions.delete(oldId);
  sessions.set(next.sessionId, next);
  return next;
}

/** Test helper */
export function clearAllSessions(): void {
  sessions.clear();
}
