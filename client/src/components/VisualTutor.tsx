import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { ArrayViz } from './ArrayViz';
import type { PublicSolution } from '../types';

type Speed = 0.5 | 1 | 1.5;

interface Props {
  array: number[];
  target: number;
  solution: PublicSolution | null;
  unlocked: boolean;
}

function captionFor(
  solution: PublicSolution,
  stepIndex: number,
): string {
  const step = solution.iterations[stepIndex];
  if (!step) return '';
  const last = stepIndex >= solution.iterations.length - 1;
  if (last && solution.success) {
    return `Target ${solution.target} found at index ${solution.finalIndex}. ${solution.midsInspected} middle element(s) inspected.`;
  }
  return `Iteration ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}, value=${step.value}. ${step.decision}`;
}

export function VisualTutor({ array, target, solution, unlocked }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);

  const maxStep = Math.max(0, (solution?.iterations.length ?? 1) - 1);

  useEffect(() => {
    setStepIndex(0);
    setPlaying(false);
  }, [solution, unlocked]);

  useEffect(() => {
    if (!playing || !unlocked || !solution?.iterations.length) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setPlaying(false);
      return;
    }
    const ms = 1400 / speed;
    const id = window.setInterval(() => {
      setStepIndex((s) => {
        if (s >= maxStep) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed, unlocked, solution, maxStep]);

  const replay = useCallback(() => {
    setStepIndex(0);
    setPlaying(true);
  }, []);

  const caption = useMemo(() => {
    if (!unlocked || !solution?.iterations.length) return '';
    return captionFor(solution, stepIndex);
  }, [unlocked, solution, stepIndex]);

  if (!unlocked || !solution) {
    return (
      <section className="surface rounded-2xl p-5 md:p-6" aria-label="Visual Tutor locked">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Visual Tutor</p>
        <h2 className="font-display mt-1 text-xl font-semibold">Animated Binary Search</h2>
        <p className="mt-2 text-sm text-muted">
          Full mid / low / high animation unlocks after you finish the run or use Show Solution —
          so assessment stays honest.
        </p>
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-butter/40 p-4 opacity-70">
          {/* Locked: always solution=null so L/M/H reference never autoplays mid-run */}
          <ArrayViz array={array} target={target} solution={null} stepIndex={0} />
        </div>
      </section>
    );
  }

  return (
    <section className="surface rounded-2xl p-5 md:p-6" aria-label="Visual Tutor">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Visual Tutor</p>
          <h2 className="font-display mt-1 text-xl font-semibold">Animated Binary Search</h2>
          <p className="mt-1 text-sm text-muted">
            Step {stepIndex + 1} / {solution.iterations.length || 1}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([0.5, 1, 1.5] as Speed[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                speed === s
                  ? 'border-coral bg-coral/15 text-coral'
                  : 'border-line bg-canvas text-muted'
              }`}
              onClick={() => setSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <ArrayViz
          array={array}
          target={target}
          solution={solution}
          stepIndex={stepIndex}
        />
      </div>

      <p className="mt-3 min-h-[2.5rem] text-sm leading-relaxed text-ink">{caption}</p>

      <div className="visual-tutor-controls mt-4">
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => setStepIndex((s) => Math.max(0, s - 1))}
          disabled={stepIndex === 0}
        >
          <SkipBack className="h-4 w-4" aria-hidden />
          Previous
        </button>
        <button
          type="button"
          className="btn-primary text-sm"
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => setStepIndex((s) => Math.min(maxStep, s + 1))}
          disabled={stepIndex >= maxStep}
        >
          Next
          <SkipForward className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className="btn-secondary text-sm" onClick={replay}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Replay
        </button>
      </div>
    </section>
  );
}
