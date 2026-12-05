/**
 * Prevents hints/clarifications from leaking the full reference solution.
 * Clarifications must stay neutral (no answer dump); low/high/mid words alone are OK
 * only when asking the learner to share steps — ban answer-specific leaks.
 */

import { getReference, type PracticeId } from '../data/practiceProblems.js';

function referenceFor(practiceId: PracticeId) {
  return getReference(practiceId);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function leakPatternsFor(practiceId: PracticeId = 'primary'): RegExp[] {
  const ref = referenceFor(practiceId);
  const seq = ref.midSequence.join('\\s*,\\s*');
  const patterns: RegExp[] = [];

  if (ref.midSequence.length >= 2) {
    patterns.push(new RegExp(`mid\\s*(sequence|=)?\\s*${seq}`, 'i'));
    patterns.push(
      new RegExp(
        `iteration\\s*1[\\s\\S]*iteration\\s*2[\\s\\S]*${
          ref.success ? `index\\s*${ref.finalIndex}` : 'not\\s+found|absent'
        }`,
        'i',
      ),
    );
  }

  if (ref.success) {
    patterns.push(new RegExp(`found\\s+at\\s+index\\s+${ref.finalIndex}`, 'i'));
    patterns.push(new RegExp(`final\\s+index\\s*(is|=|:)?\\s*${ref.finalIndex}`, 'i'));
    patterns.push(
      new RegExp(
        `index\\s*[:=]\\s*${ref.finalIndex}.*inspected\\s*[:=]?\\s*${ref.midsInspected}`,
        'i',
      ),
    );
  } else if (ref.midSequence.length) {
    patterns.push(
      new RegExp(
        `mid\\s*sequence[\\s\\S]*${escapeRegExp(ref.midSequence.join(','))}[\\s\\S]*absent`,
        'i',
      ),
    );
  }

  return patterns;
}

/** Clarifications may ask for steps; ban dumping the worked answer. */
const CLARIFY_BANNED = [
  /found\s+at\s+index\s+\d+/i,
  /final\s+index\s*(is|=|:)?\s*\d+/i,
  /mid\s*sequence\s*[:=]?\s*\d+\s*,\s*\d+/i,
  /set\s+low\s*=\s*\d+.*set\s+high\s*=\s*\d+/i,
  /iteration\s*1[\s\S]*iteration\s*2[\s\S]*iteration\s*3/i,
];

export function hintLeaksAnswer(
  message: string,
  practiceId: PracticeId = 'primary',
): boolean {
  return leakPatternsFor(practiceId).some((p) => p.test(message));
}

export function clarificationIsNeutral(message: string): boolean {
  return !CLARIFY_BANNED.some((p) => p.test(message));
}

export function safeHint1(practiceId: PracticeId = 'primary'): string {
  const ref = referenceFor(practiceId);
  if (ref.array.length === 0) {
    return 'Start from the definition: with an empty array, what are low and high, and can you compute a mid?';
  }
  return `Good start — look at the middle. Compute mid = floor((low + high) / 2) with low=${ref.initial.low} and high=${ref.initial.high}, then compare array[mid] with ${ref.target}. What do you get?`;
}

export function safeHint2(practiceId: PracticeId = 'primary'): string {
  const ref = referenceFor(practiceId);
  if (ref.array.length === 0) {
    return 'If the range is empty, Binary Search stops immediately — state that the target is absent and how many middles you inspected.';
  }
  return `After that first comparison, discard the half that cannot hold ${ref.target} and update low or high. Walk the next iteration — don’t jump to the final index yet.`;
}

export const SAFE_HINT_1 = safeHint1('primary');
export const SAFE_HINT_2 = safeHint2('primary');

export const SAFE_CLARIFY =
  'Please share your Binary Search steps for this array and target.';

export const SAFE_REDIRECT =
  'Please stay focused on explaining how Binary Search finds the target in the practice array shown on the left.';

export function sanitizeTutorMessage(
  message: string,
  kind: 'hint_1' | 'hint_2' | 'clarify' | 'redirect' | 'other',
  practiceId: PracticeId = 'primary',
): { message: string; rejected: boolean } {
  if (kind === 'clarify') {
    if (!clarificationIsNeutral(message)) {
      return { message: SAFE_CLARIFY, rejected: true };
    }
    return { message: message || SAFE_CLARIFY, rejected: false };
  }
  if (kind === 'hint_1' || kind === 'hint_2') {
    if (hintLeaksAnswer(message, practiceId)) {
      return {
        message: kind === 'hint_1' ? safeHint1(practiceId) : safeHint2(practiceId),
        rejected: true,
      };
    }
    return { message: message || (kind === 'hint_1' ? safeHint1(practiceId) : safeHint2(practiceId)), rejected: false };
  }
  if (kind === 'redirect') {
    const draft = message?.trim();
    if (draft && !hintLeaksAnswer(draft, practiceId)) {
      return { message: draft, rejected: false };
    }
    return { message: SAFE_REDIRECT, rejected: Boolean(draft && hintLeaksAnswer(draft, practiceId)) };
  }
  if (hintLeaksAnswer(message, practiceId) && kind === 'other') {
    return { message: safeHint1(practiceId), rejected: true };
  }
  return { message, rejected: false };
}
