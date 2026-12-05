/** CodeLab Binary Search coding problems — Concept Card scope only. */

export type CodeLabLang = 'python' | 'java' | 'cpp';
export type CodeLabDifficulty = 'easy' | 'medium' | 'hard';

export interface CodeLabTestCase {
  id: string;
  /** JSON array string for input array */
  arr: number[];
  target: number;
  expected: number;
  hidden?: boolean;
}

export interface CodeLabProblem {
  id: string;
  title: string;
  difficulty: CodeLabDifficulty;
  learningObjective: string;
  statement: string;
  inputSpec: string;
  outputSpec: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation?: string }>;
  hints: string[];
  functionName: string;
  starters: Record<CodeLabLang, string>;
  sampleTests: CodeLabTestCase[];
  hiddenTests: CodeLabTestCase[];
  /** Reference solutions for tests only — never sent to client */
  references: Record<CodeLabLang, string>;
}

const PRIMARY = [3, 8, 12, 17, 23, 31, 38, 42, 56];

const PY_REF = `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
`;

const JAVA_REF = `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }
}
`;

const CPP_REF = `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
`;

export const CODELAB_PROBLEMS: CodeLabProblem[] = [
  {
    id: 'bs_from_scratch',
    title: '1. Implement Binary Search from Scratch',
    difficulty: 'medium',
    learningObjective: 'Write a complete iterative Binary Search on a sorted ascending array.',
    statement: `Implement \`binary_search(arr, target)\` that returns the **0-based index** of \`target\` in a sorted ascending array of distinct integers, or \`-1\` if it is absent.

Use the Concept Card approach: maintain \`low\` / \`high\`, compute \`mid = floor((low+high)/2)\`, compare, and update one bound until the range is empty.`,
    inputSpec: 'Function arguments: arr (sorted int list/array), target (int).',
    outputSpec: 'Return the index of target, or -1 if not found.',
    constraints: [
      '0 ≤ n ≤ 10^4',
      'Array is sorted ascending with distinct values',
      'Time target: O(log n)',
    ],
    examples: [
      {
        input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 31',
        output: '5',
        explanation: '31 is at index 5.',
      },
      {
        input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 10',
        output: '-1',
      },
    ],
    hints: [
      'Initialise low = 0 and high = n - 1.',
      'When arr[mid] < target, set low = mid + 1 (not mid).',
    ],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    # TODO: implement iterative Binary Search
    # return the index of target, or -1
    pass
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        // TODO: implement iterative Binary Search
        return -1;
    }
}
`,
      cpp: `#include <vector>
using namespace std;

int binary_search(const vector<int>& arr, int target) {
    // TODO: implement iterative Binary Search
    return -1;
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 31, expected: 5 },
      { id: 's2', arr: PRIMARY, target: 3, expected: 0 },
      { id: 's3', arr: PRIMARY, target: 10, expected: -1 },
    ],
    hiddenTests: [
      { id: 'h1', arr: PRIMARY, target: 56, expected: 8, hidden: true },
      { id: 'h2', arr: PRIMARY, target: 23, expected: 4, hidden: true },
      { id: 'h3', arr: [], target: 1, expected: -1, hidden: true },
      { id: 'h4', arr: [7], target: 7, expected: 0, hidden: true },
      { id: 'h5', arr: [7], target: 1, expected: -1, hidden: true },
      { id: 'h6', arr: [1, 3, 5, 7, 9], target: 1, expected: 0, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
  {
    id: 'bs_return_index',
    title: '2. Return the Index of a Target',
    difficulty: 'easy',
    learningObjective: 'Return the correct 0-based index when the target exists.',
    statement: `Given the Concept Card array \`[3, 8, 12, 17, 23, 31, 38, 42, 56]\` and a target that **is present**, implement \`binary_search\` so it returns the correct index.

Focus on mid calculation and the equality branch.`,
    inputSpec: 'arr (sorted), target (guaranteed present in samples; may be absent in hidden).',
    outputSpec: '0-based index of target, or -1 if absent.',
    constraints: ['Same as Concept Card Binary Search', 'Prefer O(log n)'],
    examples: [
      { input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 31', output: '5' },
      { input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 12', output: '2' },
    ],
    hints: ['mid = (low + high) // 2 in Python; avoid overflow in Java/C++ with low + (high-low)/2.'],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        # TODO: compare arr[mid] with target and update bounds / return
        pass
    return -1
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            // TODO: compare and update / return
        }
        return -1;
    }
}
`,
      cpp: `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        // TODO: compare and update / return
    }
    return -1;
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 31, expected: 5 },
      { id: 's2', arr: PRIMARY, target: 12, expected: 2 },
    ],
    hiddenTests: [
      { id: 'h1', arr: PRIMARY, target: 38, expected: 6, hidden: true },
      { id: 'h2', arr: PRIMARY, target: 8, expected: 1, hidden: true },
      { id: 'h3', arr: PRIMARY, target: 99, expected: -1, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
  {
    id: 'bs_absent_target',
    title: '3. Handle a Target That Does Not Exist',
    difficulty: 'easy',
    learningObjective: 'Return -1 correctly when the search range becomes empty.',
    statement: `Implement \`binary_search\` that returns \`-1\` when \`target\` is not in the sorted array. Do not invent an index.`,
    inputSpec: 'arr sorted ascending; target may be missing.',
    outputSpec: '-1 when absent; otherwise the index.',
    constraints: ['Empty array must return -1', 'Single-element miss returns -1'],
    examples: [
      { input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 6', output: '-1' },
      { input: 'arr = [], target = 1', output: '-1' },
    ],
    hints: ['Loop while low <= high; when the loop ends without a hit, return -1.'],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    # TODO: return -1 when target is absent
    pass
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        // TODO
        return 0; // buggy placeholder — fix me
    }
}
`,
      cpp: `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    // TODO
    return 0; // buggy placeholder — fix me
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 6, expected: -1 },
      { id: 's2', arr: [], target: 1, expected: -1 },
      { id: 's3', arr: PRIMARY, target: 31, expected: 5 },
    ],
    hiddenTests: [
      { id: 'h1', arr: [2, 4, 6], target: 5, expected: -1, hidden: true },
      { id: 'h2', arr: [2], target: 9, expected: -1, hidden: true },
      { id: 'h3', arr: PRIMARY, target: 100, expected: -1, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
  {
    id: 'bs_partial',
    title: '4. Complete a Partially Implemented Binary Search',
    difficulty: 'medium',
    learningObjective: 'Fill in the missing comparison and bound updates.',
    statement: `The skeleton already sets up \`low\`, \`high\`, and the loop. Complete the body so Binary Search works on the Concept Card array.`,
    inputSpec: 'Standard binary_search(arr, target).',
    outputSpec: 'Index or -1.',
    constraints: ['Do not change the function signature', 'Keep iterative style'],
    examples: [{ input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 23', output: '4' }],
    hints: ['Three branches: equal → return mid; less → low = mid+1; else high = mid-1.'],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        # TODO: fill comparison branches
        if False:
            return mid
    return -1
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            // TODO: fill comparison branches
        }
        return -1;
    }
}
`,
      cpp: `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        // TODO: fill comparison branches
    }
    return -1;
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 23, expected: 4 },
      { id: 's2', arr: PRIMARY, target: 42, expected: 7 },
    ],
    hiddenTests: [
      { id: 'h1', arr: PRIMARY, target: 17, expected: 3, hidden: true },
      { id: 'h2', arr: PRIMARY, target: 0, expected: -1, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
  {
    id: 'bs_debug',
    title: '5. Debug an Incorrect Binary Search',
    difficulty: 'medium',
    learningObjective: 'Find and fix a classic low = mid bug that skips the true target.',
    statement: `The starter code looks almost right but uses an incorrect bound update (\`low = mid\` instead of \`low = mid + 1\`, or similar). Fix it so all tests pass.`,
    inputSpec: 'Standard binary_search(arr, target).',
    outputSpec: 'Index or -1.',
    constraints: ['Fix the logic bug; keep Binary Search (do not rewrite as linear scan)'],
    examples: [{ input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 31', output: '5' }],
    hints: ['If you set low = mid when arr[mid] < target, you can loop forever or miss the answer.'],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid  # BUG: should advance past mid
        else:
            high = mid  # BUG: should move below mid
    return -1
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid; // BUG
            else high = mid; // BUG
        }
        return -1;
    }
}
`,
      cpp: `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid; // BUG
        else high = mid; // BUG
    }
    return -1;
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 31, expected: 5 },
      { id: 's2', arr: PRIMARY, target: 3, expected: 0 },
    ],
    hiddenTests: [
      { id: 'h1', arr: PRIMARY, target: 56, expected: 8, hidden: true },
      { id: 'h2', arr: [1, 2, 3, 4, 5], target: 4, expected: 3, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
  {
    id: 'bs_bounds',
    title: '6. Implement Correct low, high and mid Updates',
    difficulty: 'medium',
    learningObjective: 'Practise correct mid formula and exclusive bound updates.',
    statement: `Implement only the bound-update logic correctly inside \`binary_search\`. Wrong updates are the most common Binary Search bug on the Concept Card.`,
    inputSpec: 'Standard binary_search(arr, target).',
    outputSpec: 'Index or -1.',
    constraints: ['mid must use integer division', 'Updates must be mid+1 / mid-1'],
    examples: [{ input: 'arr = [3, 8, 12, 17, 23, 31, 38, 42, 56], target = 38', output: '6' }],
    hints: ['After discarding the mid element, never leave it inside the next range.'],
    functionName: 'binary_search',
    starters: {
      python: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = 0  # TODO: correct mid
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = 0  # TODO
        else:
            high = 0  # TODO
    return -1
`,
      java: `public class Solution {
    public static int binary_search(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = 0; // TODO
            if (arr[mid] == target) return mid;
            else if (arr[mid] < target) low = 0; // TODO
            else high = 0; // TODO
        }
        return -1;
    }
}
`,
      cpp: `#include <vector>
using namespace std;
int binary_search(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = 0; // TODO
        if (arr[mid] == target) return mid;
        else if (arr[mid] < target) low = 0; // TODO
        else high = 0; // TODO
    }
    return -1;
}
`,
    },
    sampleTests: [
      { id: 's1', arr: PRIMARY, target: 38, expected: 6 },
      { id: 's2', arr: PRIMARY, target: 31, expected: 5 },
    ],
    hiddenTests: [
      { id: 'h1', arr: PRIMARY, target: 8, expected: 1, hidden: true },
      { id: 'h2', arr: [10, 20, 30, 40], target: 10, expected: 0, hidden: true },
      { id: 'h3', arr: [10, 20, 30, 40], target: 25, expected: -1, hidden: true },
    ],
    references: { python: PY_REF, java: JAVA_REF, cpp: CPP_REF },
  },
];

export function getCodeLabProblem(id: string): CodeLabProblem | undefined {
  return CODELAB_PROBLEMS.find((p) => p.id === id);
}

export function toPublicProblem(p: CodeLabProblem) {
  return {
    id: p.id,
    title: p.title,
    difficulty: p.difficulty,
    learningObjective: p.learningObjective,
    statement: p.statement,
    inputSpec: p.inputSpec,
    outputSpec: p.outputSpec,
    constraints: p.constraints,
    examples: p.examples,
    hints: p.hints,
    functionName: p.functionName,
    starters: p.starters,
    sampleTests: p.sampleTests.map(({ id, arr, target, expected }) => ({
      id,
      arr,
      target,
      expected,
    })),
  };
}

export function listPublicProblems() {
  return CODELAB_PROBLEMS.map(toPublicProblem);
}
