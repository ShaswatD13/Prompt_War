import type { PublicSession } from '../types';
import { ArrayViz } from './ArrayViz';

interface Props {
  session: PublicSession;
  vizStep: number;
  onVizStep: (n: number) => void;
}

export function ProblemCanvas({ session, vizStep, onVizStep }: Props) {
  const { practice, solution, solutionRevealed } = session;

  return (
    <section className="surface rounded-2xl p-5 md:p-6">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-violet">Problem canvas</p>
      <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold">
        Let&apos;s solve this together.
      </h2>
      <p className="mt-2 text-sm text-muted">{practice.prompt}</p>

      <div className="mt-5 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">
          Target <strong className="ml-1 text-ink">{practice.target}</strong>
        </span>
        <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">
          Sorted ascending · 0-based indexes
        </span>
      </div>

      <div className="mt-6">
        <ArrayViz
          array={practice.array}
          target={practice.target}
          solution={solutionRevealed ? solution : null}
          stepIndex={vizStep}
        />
      </div>

      {solutionRevealed && solution ? (
        <div className="mt-4 flex items-center gap-2">
          <label htmlFor="canvas-viz-step" className="text-xs text-muted">
            Replay step
          </label>
          <input
            id="canvas-viz-step"
            type="range"
            min={0}
            max={solution.iterations.length - 1}
            value={vizStep}
            onChange={(e) => onVizStep(Number(e.target.value))}
            className="flex-1 accent-violet"
          />
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted">
          Visualization stays honest during the run — no premature solution reveal.
        </p>
      )}
    </section>
  );
}
