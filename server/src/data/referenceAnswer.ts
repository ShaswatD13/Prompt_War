import { PRACTICE_ARRAY, PRACTICE_TARGET } from './conceptCard.js';
import type { PublicSolution } from '../types/index.js';

/** Server-only reference. Never import into client bundles. */
export const REFERENCE = {
  array: PRACTICE_ARRAY,
  target: PRACTICE_TARGET,
  initial: { low: 0, high: 8 },
  iterations: [
    {
      iteration: 1,
      low: 0,
      high: 8,
      mid: 4,
      value: 23,
      decision: '31 > 23; set low = 5',
    },
    {
      iteration: 2,
      low: 5,
      high: 8,
      mid: 6,
      value: 38,
      decision: '31 < 38; set high = 5',
    },
    {
      iteration: 3,
      low: 5,
      high: 5,
      mid: 5,
      value: 31,
      decision: 'Target found',
    },
  ],
  midSequence: [4, 6, 5] as const,
  finalIndex: 5,
  midsInspected: 3,
  success: true,
};

export function toPublicSolution(): PublicSolution {
  return {
    iterations: REFERENCE.iterations.map((i) => ({ ...i })),
    finalIndex: REFERENCE.finalIndex,
    midsInspected: REFERENCE.midsInspected,
    target: REFERENCE.target,
    success: REFERENCE.success,
  };
}

export function formatSolutionText(): string {
  const lines = [
    'Here is the worked Binary Search solution for this practice problem:',
    '',
    `Array: [${REFERENCE.array.join(', ')}]`,
    `Target: ${REFERENCE.target}`,
    `Initial: low = ${REFERENCE.initial.low}, high = ${REFERENCE.initial.high}`,
    '',
  ];
  for (const step of REFERENCE.iterations) {
    lines.push(
      `Iteration ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}, array[mid]=${step.value}. ${step.decision}.`,
    );
  }
  lines.push(
    '',
    `Final index: ${REFERENCE.finalIndex}`,
    `Middle elements inspected: ${REFERENCE.midsInspected}`,
    'Search successful: Yes',
  );
  return lines.join('\n');
}
