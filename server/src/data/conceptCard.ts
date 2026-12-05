export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const PRACTICE_TARGET = 31;

export const conceptCard = {
  topic: 'Binary Search',
  objective:
    'Explain how Binary Search works on a sorted array, trace changes to search boundaries, and identify the position of a target element.',
  notes: [
    'Binary Search finds an element in a sorted collection by repeatedly dividing the search range into two halves.',
    'The input must be sorted in ascending order.',
    'Array indexing starts from zero.',
    'Each iteration eliminates approximately half of the remaining search range.',
    'All array elements are assumed distinct.',
  ],
  steps: [
    'Initialise low to the first index and high to the last index.',
    'Calculate mid = floor((low + high) / 2).',
    'If array[mid] equals the target, the element has been found.',
    'If array[mid] is smaller than the target, set low = mid + 1.',
    'If array[mid] is greater than the target, set high = mid - 1.',
    'Repeat while low <= high. If low > high, the target is not present.',
  ],
  formula: 'mid = floor((low + high) / 2)',
  complexity: {
    time: 'O(log n)',
    space: 'O(1) iterative',
  },
  array: [...PRACTICE_ARRAY],
  target: PRACTICE_TARGET,
  prompt:
    'Explain how Binary Search locates the target element. Include: (1) initial low and high values, (2) mid index and array[mid] in every iteration, (3) how low or high updates after each comparison, (4) final index of the target, and (5) number of middle elements inspected.',
};

export const publicPractice = {
  array: conceptCard.array,
  target: conceptCard.target,
  prompt: conceptCard.prompt,
  topic: conceptCard.topic,
  objective: conceptCard.objective,
  notes: conceptCard.notes,
  formula: conceptCard.formula,
  complexity: conceptCard.complexity,
};
