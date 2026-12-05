/**
 * Prevents hints/clarifications from leaking the full reference solution.
 * Clarifications must not mention low/high/mid or search direction.
 */

const LEAK_PATTERNS = [
  /mid\s*(sequence|=)?\s*4\s*,\s*6\s*,\s*5/i,
  /found\s+at\s+index\s+5/i,
  /final\s+index\s*(is|=|:)?\s*5/i,
  /index\s*[:=]\s*5.*inspected\s*[:=]?\s*3/i,
  /iteration\s*1[\s\S]*iteration\s*2[\s\S]*iteration\s*3[\s\S]*index\s*5/i,
];

const CLARIFY_BANNED = [
  /\blow\b/i,
  /\bhigh\b/i,
  /\bmid\b/i,
  /\bright\s+half\b/i,
  /\bleft\s+half\b/i,
  /\bindex\s*5\b/i,
  /\bfloor\s*\(/i,
];

export function hintLeaksAnswer(message: string): boolean {
  return LEAK_PATTERNS.some((p) => p.test(message));
}

export function clarificationIsNeutral(message: string): boolean {
  return !CLARIFY_BANNED.some((p) => p.test(message));
}

export const SAFE_HINT_1 =
  'Good start — you look at the middle. Now compute mid = floor((low + high) / 2) with low=0 and high=8, then compare array[mid] with 31. What do you get?';

export const SAFE_HINT_2 =
  'After that first comparison, discard the half that cannot hold 31 and update low or high. Walk the next iteration — don’t jump to the final index yet.';

export const SAFE_CLARIFY =
  'Please share your Binary Search steps for this array and target.';

export const SAFE_REDIRECT =
  'Please stay focused on explaining how Binary Search finds the target in the practice array shown on the left.';

export function sanitizeTutorMessage(
  message: string,
  kind: 'hint_1' | 'hint_2' | 'clarify' | 'redirect' | 'other',
): { message: string; rejected: boolean } {
  if (kind === 'clarify') {
    if (!clarificationIsNeutral(message)) {
      return { message: SAFE_CLARIFY, rejected: true };
    }
    return { message, rejected: false };
  }
  if (kind === 'hint_1' || kind === 'hint_2') {
    if (hintLeaksAnswer(message)) {
      return {
        message: kind === 'hint_1' ? SAFE_HINT_1 : SAFE_HINT_2,
        rejected: true,
      };
    }
    return { message, rejected: false };
  }
  if (kind === 'redirect') {
    return { message: message || SAFE_REDIRECT, rejected: false };
  }
  if (hintLeaksAnswer(message) && kind === 'other') {
    return { message: SAFE_HINT_1, rejected: true };
  }
  return { message, rejected: false };
}
