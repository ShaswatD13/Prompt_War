import type { PublicSession } from '../types';
import { ArrayViz } from './ArrayViz';

interface Props {
  session: PublicSession;
  vizStep: number;
  onVizStep: (n: number) => void;
  compact?: boolean;
}

export function ProblemPanel({ session, vizStep, onVizStep, compact }: Props) {
  const { practice, solution, solutionRevealed } = session;

  return (
    <aside
      className={`surface flex h-full flex-col gap-5 rounded-2xl p-5 ${compact ? 'md:p-5' : 'md:p-6'}`}
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Concept</p>
        <h2 className="font-display mt-1 text-xl font-semibold md:text-2xl">{practice.topic}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{practice.objective}</p>
      </div>

      <div className="rounded-xl border border-line bg-butter/60 p-4">
        <p className="text-xs text-muted">Formula</p>
        <code className="mt-1 block text-sm font-semibold text-blue">{practice.formula}</code>
        <p className="mt-2 text-xs text-muted">
          Time {practice.complexity.time} · Space {practice.complexity.space}
        </p>
      </div>

      {!compact ? (
        <ul className="space-y-2 text-sm text-muted">
          {practice.notes.slice(0, 3).map((n) => (
            <li key={n} className="leading-relaxed before:mr-2 before:text-coral before:content-['•']">
              {n}
            </li>
          ))}
        </ul>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold">Practice problem</h3>
        <p className="mt-1 text-sm text-muted">Target {practice.target} in the array below.</p>
        <div className="mt-4">
          <ArrayViz
            array={practice.array}
            target={practice.target}
            solution={solutionRevealed ? solution : null}
            stepIndex={vizStep}
          />
        </div>
        {solutionRevealed && solution && solution.iterations.length > 0 ? (
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="viz-step" className="text-xs text-muted">
              Replay step
            </label>
            <input
              id="viz-step"
              type="range"
              min={0}
              max={Math.max(0, solution.iterations.length - 1)}
              value={vizStep}
              onChange={(e) => onVizStep(Number(e.target.value))}
              className="flex-1 accent-coral"
            />
          </div>
        ) : null}
      </div>
    </aside>
  );
}
