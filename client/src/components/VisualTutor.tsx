import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { ArrayViz } from './ArrayViz';
import { buildBinarySearchSteps } from '../lib/binarySearchSteps';
import type { PublicSolution } from '../types';

type Speed = 0.5 | 1 | 1.5;

interface Props {
  array: number[];
  target: number;
  solution: PublicSolution | null;
  /** When true, prefer the attested server solution after reveal/complete. */
  unlocked?: boolean;
}

function captionFor(walkthrough: PublicSolution, stepIndex: number): string {
  const step = walkthrough.iterations[stepIndex];
  if (!step) return '';
  const last = stepIndex >= walkthrough.iterations.length - 1;
  if (last && walkthrough.success) {
    return `Target ${walkthrough.target} found at index ${walkthrough.finalIndex}. ${walkthrough.midsInspected} middle element(s) inspected.`;
  }
  if (last && !walkthrough.success) {
    return `Search finished — target ${walkthrough.target} is not in the array.`;
  }
  return `Iteration ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}, value=${step.value}. ${step.decision}`;
}

export function VisualTutor({ array, target, solution, unlocked = false }: Props) {
  const walkthrough = useMemo(() => {
    if (unlocked && solution?.iterations.length) return solution;
    return buildBinarySearchSteps(array, target);
  }, [array, target, solution, unlocked]);

  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);

  const maxStep = Math.max(0, walkthrough.iterations.length - 1);
  const hasSteps = walkthrough.iterations.length > 0;

  useEffect(() => {
    setStepIndex(0);
    setPlaying(false);
  }, [array, target, walkthrough]);

  useEffect(() => {
    if (!playing || !hasSteps) return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setPlaying(false);
      return;
    }
    const ms = 1200 / speed;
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
  }, [playing, speed, hasSteps, maxStep]);

  const replay = useCallback(() => {
    setStepIndex(0);
    setPlaying(true);
  }, []);

  const caption = useMemo(
    () => (hasSteps ? captionFor(walkthrough, stepIndex) : 'Empty array — nothing to search.'),
    [hasSteps, walkthrough, stepIndex],
  );

  const step = walkthrough.iterations[stepIndex];

  return (
    <section className="surface rounded-2xl p-5 md:p-6" aria-label="Visual Tutor">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Visual Tutor</p>
          <h2 className="font-display mt-1 text-xl font-semibold">Animated Binary Search</h2>
          <p className="mt-1 text-sm text-muted">
            {hasSteps
              ? `Step ${stepIndex + 1} / ${walkthrough.iterations.length}`
              : 'No steps'}
            {unlocked && solution ? ' · Attested walkthrough' : ' · Interactive walkthrough'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Playback speed">
          {([0.5, 1, 1.5] as Speed[]).map((s) => (
            <button
              key={s}
              type="button"
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                speed === s
                  ? 'border-coral bg-coral/15 text-coral'
                  : 'border-line bg-canvas text-muted hover:bg-butter'
              }`}
              onClick={() => setSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
        <li className="inline-flex items-center gap-1.5 rounded-lg border border-blue/40 bg-blue/10 px-2 py-1 text-blue">
          <span className="h-2 w-2 rounded-sm bg-blue" aria-hidden /> L low
        </li>
        <li className="inline-flex items-center gap-1.5 rounded-lg border border-coral/40 bg-coral/10 px-2 py-1 text-coral">
          <span className="h-2 w-2 rounded-sm bg-coral" aria-hidden /> M mid
        </li>
        <li className="inline-flex items-center gap-1.5 rounded-lg border border-pink bg-pink/40 px-2 py-1 text-ink">
          <span className="h-2 w-2 rounded-sm bg-pink" aria-hidden /> H high
        </li>
        <li className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2 py-1 text-muted">
          Faded = eliminated
        </li>
      </ul>

      <div className="mt-4 rounded-2xl border border-line bg-canvas/60 p-4">
        <ArrayViz
          array={array}
          target={target}
          solution={hasSteps ? walkthrough : null}
          stepIndex={stepIndex}
        />
      </div>

      {step ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { k: 'low', v: step.low },
            { k: 'high', v: step.high },
            { k: 'mid', v: step.mid },
            { k: 'arr[mid]', v: step.value },
          ].map((cell) => (
            <div
              key={cell.k}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-center"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{cell.k}</p>
              <p className="font-mono text-lg font-semibold text-ink">{cell.v}</p>
            </div>
          ))}
        </div>
      ) : null}

      <p className="mt-3 min-h-[2.75rem] text-sm leading-relaxed text-ink">{caption}</p>

      {hasSteps ? (
        <div className="mt-2">
          <input
            type="range"
            min={0}
            max={maxStep}
            value={stepIndex}
            aria-label="Walkthrough step"
            onChange={(e) => {
              setPlaying(false);
              setStepIndex(Number(e.target.value));
            }}
            className="w-full accent-coral"
          />
        </div>
      ) : null}

      <div className="visual-tutor-controls mt-4">
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => {
            setPlaying(false);
            setStepIndex((s) => Math.max(0, s - 1));
          }}
          disabled={!hasSteps || stepIndex === 0}
        >
          <SkipBack className="h-4 w-4" aria-hidden />
          Previous
        </button>
        <button
          type="button"
          className="btn-primary text-sm"
          onClick={() => setPlaying((p) => !p)}
          disabled={!hasSteps}
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => {
            setPlaying(false);
            setStepIndex((s) => Math.min(maxStep, s + 1));
          }}
          disabled={!hasSteps || stepIndex >= maxStep}
        >
          Next
          <SkipForward className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={replay}
          disabled={!hasSteps}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Replay
        </button>
      </div>
    </section>
  );
}
