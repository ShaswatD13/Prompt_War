import type { PublicSolution } from '../types/index.js';
import {
  getReference,
  type PracticeId,
  type PracticeReference,
} from './practiceProblems.js';

/** Server-only reference. Never import into client bundles. */
export const REFERENCE: PracticeReference = getReference('primary');

export function referenceFor(practiceId: PracticeId = 'primary'): PracticeReference {
  return getReference(practiceId);
}

export function toPublicSolution(practiceId: PracticeId = 'primary'): PublicSolution {
  const ref = referenceFor(practiceId);
  return {
    iterations: ref.iterations.map((i) => ({ ...i })),
    finalIndex: ref.finalIndex,
    midsInspected: ref.midsInspected,
    target: ref.target,
    success: ref.success,
  };
}

export function formatSolutionText(practiceId: PracticeId = 'primary'): string {
  const ref = referenceFor(practiceId);
  const lines = [
    'Here is the worked Binary Search solution for this practice problem:',
    '',
    `Array: [${ref.array.join(', ') || ' '}]`,
    `Target: ${ref.target}`,
    `Initial: low = ${ref.initial.low}, high = ${ref.initial.high}`,
    '',
  ];
  if (!ref.iterations.length) {
    lines.push(
      'No iterations: the search range is empty (low > high immediately), so the target is absent.',
    );
  }
  for (const step of ref.iterations) {
    lines.push(
      `Iteration ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}, array[mid]=${step.value}. ${step.decision}.`,
    );
  }
  lines.push(
    '',
    ref.success
      ? `Final index: ${ref.finalIndex}`
      : 'Final index: not found (target absent)',
    `Middle elements inspected: ${ref.midsInspected}`,
    `Search successful: ${ref.success ? 'Yes' : 'No'}`,
  );
  return lines.join('\n');
}

/** Grading notes string for the Gemini payload. */
export function gradingNotesFor(practiceId: PracticeId = 'primary'): string {
  const ref = referenceFor(practiceId);
  if (ref.array.length === 0) {
    return 'Empty array: correct answers state low=0, high=-1 (or empty range), 0 middles inspected, target absent. Partial ≠ correct.';
  }
  if (!ref.success) {
    return `Absent-target answers must support mid sequence ${ref.midSequence.join(',')}, correct low/high updates until low > high, target absent, and ${ref.midsInspected} middle(s) inspected. Equivalent wording/tables OK. Partial ≠ correct.`;
  }
  return `Complete correct answers must support mid sequence ${ref.midSequence.join(',')}, correct low/high updates, final index ${ref.finalIndex}, and ${ref.midsInspected} middle(s) inspected. Equivalent wording/tables OK. Partial ≠ correct.`;
}
