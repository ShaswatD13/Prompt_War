/** Static Practice Arena items — primary Concept Card only. */

export type ArenaPhase = 'confirm' | 'practice';

export type ArenaKind =
  | 'predict_mid'
  | 'boundary'
  | 'find_error'
  | 'eliminate'
  | 'order_steps'
  | 'code_blank'
  | 'search_concept';

export interface ArenaItem {
  id: string;
  phase: ArenaPhase;
  kind: ArenaKind;
  title: string;
  prompt: string;
  choices?: string[];
  /** Correct choice index or ordered list of choice texts */
  correct: number | string[];
  explanation: string;
}

/** Confirm phase: short key-concept checks before full practice. */
export const CONFIRM_ITEMS: ArenaItem[] = [
  {
    id: 'confirm_mid',
    phase: 'confirm',
    kind: 'predict_mid',
    title: 'Confirm: middle index formula',
    prompt:
      'On a sorted array with low=0 and high=8, what is mid = floor((low + high) / 2)?',
    choices: ['3', '4', '5', '8'],
    correct: 1,
    explanation: 'mid = floor((0 + 8) / 2) = 4. This is the Concept Card middle-index rule.',
  },
  {
    id: 'confirm_bound',
    phase: 'confirm',
    kind: 'boundary',
    title: 'Confirm: update low / high',
    prompt:
      'If array[mid] = 23 and target = 31 (target greater), which update is correct?',
    choices: ['high = mid - 1', 'low = mid + 1', 'low = mid', 'high = mid'],
    correct: 1,
    explanation: 'Discard the left half: low = mid + 1.',
  },
  {
    id: 'confirm_elim',
    phase: 'confirm',
    kind: 'eliminate',
    title: 'Confirm: why a half is eliminated',
    prompt:
      'When array[mid] < target on a sorted ascending array, why discard indexes < mid?',
    choices: [
      'Those values are all ≤ array[mid] and cannot equal a larger target',
      'Binary Search always moves right',
      'Indexes must stay even',
      'The array is unsorted',
    ],
    correct: 0,
    explanation:
      'Ascending order means every left index holds a value ≤ array[mid] < target.',
  },
];

/** Practice phase: six Binary Search objectives from the Concept Card. */
export const PRACTICE_ITEMS: ArenaItem[] = [
  {
    id: 'practice_search',
    phase: 'practice',
    kind: 'search_concept',
    title: '1. Search in a sorted array',
    prompt:
      'Goal: find target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. What makes Binary Search valid here?',
    choices: [
      'The array is sorted ascending and we compare mid values to shrink the range',
      'We scan every element from left to right',
      'We sort the array descending first',
      'We only check the last index',
    ],
    correct: 0,
    explanation:
      'Binary Search needs a sorted ascending array so each mid comparison safely discards half.',
  },
  {
    id: 'practice_mid',
    phase: 'practice',
    kind: 'predict_mid',
    title: '2. Calculate the middle index',
    prompt:
      'Array [3, 8, 12, 17, 23, 31, 38, 42, 56], low=0, high=8. What is mid?',
    choices: ['3', '4', '5', '8'],
    correct: 1,
    explanation: 'mid = floor((0 + 8) / 2) = 4 → array[4] = 23.',
  },
  {
    id: 'practice_bound',
    phase: 'practice',
    kind: 'boundary',
    title: '3. Update low and high correctly',
    prompt:
      'After comparing array[4]=23 with target 31 (31 > 23), which update is correct?',
    choices: ['high = 3', 'low = 5', 'low = 4', 'high = 4'],
    correct: 1,
    explanation: 'Raise low past mid: low = mid + 1 = 5.',
  },
  {
    id: 'practice_error',
    phase: 'practice',
    kind: 'find_error',
    title: '4. Identify an incorrect Binary Search trace',
    prompt:
      'Which step is wrong? A) low=0 high=8 mid=4 value=23 B) set high=3 C) later mid=6 value=38 D) mid=5 finds 31',
    choices: ['A', 'B', 'C', 'D'],
    correct: 1,
    explanation:
      'B is wrong: after 31 > 23 you must set low = 5, not high = 3.',
  },
  {
    id: 'practice_order',
    phase: 'practice',
    kind: 'order_steps',
    title: '5. Complete a partially written algorithm (steps)',
    prompt: 'Pick the correct order of Binary Search steps from the Concept Card.',
    choices: [
      'Init bounds → compute mid → compare → update low/high → repeat while low≤high',
      'Compare → shuffle array → compute mid → guess index',
      'Scan left to right → count matches → return first hit',
      'Sort descending → mid = high → stop',
    ],
    correct: 0,
    explanation:
      'Concept Card flow: initialise low/high, mid = floor((low+high)/2), compare, update one bound, loop while low ≤ high.',
  },
  {
    id: 'practice_code',
    phase: 'practice',
    kind: 'code_blank',
    title: '6. Implement Binary Search from scratch (line check)',
    prompt:
      'In iterative Binary Search, when arr[mid] < target, the next line should be:',
    choices: ['low = mid + 1', 'high = mid - 1', 'low = mid', 'return mid'],
    correct: 0,
    explanation:
      'Move low past mid so the next search only covers values that might still equal the target.',
  },
];

export const ARENA_ITEMS: ArenaItem[] = [...CONFIRM_ITEMS, ...PRACTICE_ITEMS];

export function itemsForPhase(phase: ArenaPhase): ArenaItem[] {
  return ARENA_ITEMS.filter((i) => i.phase === phase);
}
