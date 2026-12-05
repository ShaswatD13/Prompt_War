import type { PublicSolution } from '../types';

/** Client-side Binary Search walkthrough for the Visual Tutor (teaching, not grading). */
export function buildBinarySearchSteps(
  array: number[],
  target: number,
): PublicSolution {
  const iterations: PublicSolution['iterations'] = [];
  let low = 0;
  let high = array.length - 1;
  let iteration = 0;
  let finalIndex: number | null = null;

  if (array.length === 0) {
    return {
      iterations: [],
      finalIndex: null,
      midsInspected: 0,
      success: false,
      target,
    };
  }

  while (low <= high) {
    iteration += 1;
    const mid = low + Math.floor((high - low) / 2);
    const value = array[mid]!;
    let decision: string;

    if (value === target) {
      decision = `arr[mid] == target → found at index ${mid}.`;
      iterations.push({ iteration, low, high, mid, value, decision });
      finalIndex = mid;
      break;
    }
    if (value < target) {
      decision = `arr[mid] (${value}) < target (${target}) → search right (low = mid + 1).`;
      iterations.push({ iteration, low, high, mid, value, decision });
      low = mid + 1;
    } else {
      decision = `arr[mid] (${value}) > target (${target}) → search left (high = mid - 1).`;
      iterations.push({ iteration, low, high, mid, value, decision });
      high = mid - 1;
    }
  }

  if (finalIndex === null) {
    iterations.push({
      iteration: iteration + 1,
      low,
      high,
      mid: Math.max(0, Math.min(array.length - 1, low)),
      value: array[Math.max(0, Math.min(array.length - 1, low))] ?? 0,
      decision: `low > high → target ${target} is not in the array.`,
    });
  }

  return {
    iterations,
    finalIndex,
    midsInspected: iterations.filter((s) => /arr\[mid\]|found at index/i.test(s.decision)).length,
    success: finalIndex !== null,
    target,
  };
}
