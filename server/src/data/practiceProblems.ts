/** Binary Search practice instances from the Concept Card (not new DSA topics). */

export type PracticeId = 'primary' | 'absent_target' | 'empty' | 'single';

export interface PracticeIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
}

export interface PracticeReference {
  array: number[];
  target: number;
  initial: { low: number; high: number };
  iterations: PracticeIteration[];
  midSequence: number[];
  finalIndex: number;
  midsInspected: number;
  success: boolean;
}

export interface PracticeDefinition {
  id: PracticeId;
  label: string;
  description: string;
  array: number[];
  target: number;
}

const SHARED_NOTES = [
  'Binary Search finds an element in a sorted collection by repeatedly dividing the search range into two halves.',
  'The input must be sorted in ascending order.',
  'Array indexing starts from zero.',
  'Each iteration eliminates approximately half of the remaining search range.',
  'All array elements are assumed distinct.',
];

const SHARED_STEPS = [
  'Initialise low to the first index and high to the last index.',
  'Calculate mid = floor((low + high) / 2).',
  'If array[mid] equals the target, the element has been found.',
  'If array[mid] is smaller than the target, set low = mid + 1.',
  'If array[mid] is greater than the target, set high = mid - 1.',
  'Repeat while low <= high. If low > high, the target is not present.',
];

export const PRACTICE_CATALOG: PracticeDefinition[] = [
  {
    id: 'primary',
    label: 'Find target 31',
    description: 'Primary Concept Card trace — locate 31 in a 9-element sorted array.',
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
  },
  {
    id: 'absent_target',
    label: 'Absent target (6)',
    description: 'Same array; target 6 is missing — trace until low > high.',
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 6,
  },
  {
    id: 'empty',
    label: 'Empty array',
    description: 'Edge case from the Concept Card table — empty input.',
    array: [],
    target: 8,
  },
  {
    id: 'single',
    label: 'Single element [8]',
    description: 'Edge case — one-element array with target present.',
    array: [8],
    target: 8,
  },
];

export function isPracticeId(value: unknown): value is PracticeId {
  return (
    value === 'primary' ||
    value === 'absent_target' ||
    value === 'empty' ||
    value === 'single'
  );
}

export function getPracticeDef(id: PracticeId = 'primary'): PracticeDefinition {
  return PRACTICE_CATALOG.find((p) => p.id === id) ?? PRACTICE_CATALOG[0];
}

/** Deterministic Binary Search trace used as reference + leak source. */
export function computeReference(array: number[], target: number): PracticeReference {
  const initialHigh = array.length - 1;
  const initial = { low: 0, high: initialHigh };
  const iterations: PracticeIteration[] = [];
  const midSequence: number[] = [];

  if (array.length === 0) {
    return {
      array: [...array],
      target,
      initial,
      iterations,
      midSequence,
      finalIndex: -1,
      midsInspected: 0,
      success: false,
    };
  }

  let low = 0;
  let high = initialHigh;
  let iter = 0;

  while (low <= high) {
    iter += 1;
    const mid = Math.floor((low + high) / 2);
    const value = array[mid]!;
    midSequence.push(mid);

    if (value === target) {
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        value,
        decision: 'Target found',
      });
      return {
        array: [...array],
        target,
        initial,
        iterations,
        midSequence,
        finalIndex: mid,
        midsInspected: midSequence.length,
        success: true,
      };
    }

    if (value < target) {
      const nextLow = mid + 1;
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        value,
        decision: `${target} > ${value}; set low = ${nextLow}`,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      iterations.push({
        iteration: iter,
        low,
        high,
        mid,
        value,
        decision: `${target} < ${value}; set high = ${nextHigh}`,
      });
      high = nextHigh;
    }
  }

  return {
    array: [...array],
    target,
    initial,
    iterations,
    midSequence,
    finalIndex: -1,
    midsInspected: midSequence.length,
    success: false,
  };
}

export function getReference(id: PracticeId = 'primary'): PracticeReference {
  const def = getPracticeDef(id);
  return computeReference(def.array, def.target);
}

export function buildConceptForPractice(id: PracticeId = 'primary') {
  const def = getPracticeDef(id);
  const prompt = def.array.length
    ? `Explain how Binary Search locates the target element. Include: (1) initial low and high values, (2) mid index and array[mid] in every iteration, (3) how low or high updates after each comparison, (4) final index of the target (or that it is absent), and (5) number of middle elements inspected.`
    : `Explain how Binary Search behaves on an empty array for the given target. State initial bounds, why no middle element is inspected, and that the target is absent.`;

  return {
    topic: 'Binary Search',
    objective:
      'Explain how Binary Search works on a sorted array, trace changes to search boundaries, and identify the position of a target element.',
    notes: SHARED_NOTES,
    steps: SHARED_STEPS,
    formula: 'mid = floor((low + high) / 2)',
    complexity: { time: 'O(log n)', space: 'O(1) iterative' },
    array: [...def.array],
    target: def.target,
    prompt,
    practiceId: id,
    label: def.label,
    description: def.description,
  };
}

export function publicPracticeFromId(id: PracticeId = 'primary') {
  const c = buildConceptForPractice(id);
  return {
    array: c.array,
    target: c.target,
    prompt: c.prompt,
    topic: c.topic,
    objective: c.objective,
    notes: c.notes,
    formula: c.formula,
    complexity: c.complexity,
    practiceId: c.practiceId,
    label: c.label,
    description: c.description,
  };
}

export function listPublicPractices() {
  return PRACTICE_CATALOG.map((p) => ({
    id: p.id,
    label: p.label,
    description: p.description,
    array: [...p.array],
    target: p.target,
  }));
}
