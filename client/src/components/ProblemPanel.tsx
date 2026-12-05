import type { PublicSession } from '../types';
import { ArrayViz } from './ArrayViz';

interface Props {
  session: PublicSession;
  vizStep: number;
  onVizStep: (n: number) => void;
}

export function ProblemPanel({ session, vizStep, onVizStep }: Props) {
  const { practice, solution, solutionRevealed } = session;

  return (
    <aside className="glass flex h-full flex-col gap-5 rounded-2xl p-5 md:p-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-cyan">Concept card</p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold">
          {practice.topic}
        </h2>
        <p className="mt-2 text-sm text-muted leading-relaxed">{practice.objective}</p>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs text-muted">Formula</p>
        <code className="mt-1 block text-cyan">{practice.formula}</code>
        <p className="mt-2 text-xs text-muted">
          Time {practice.complexity.time} · Space {practice.complexity.space}
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium">Practice problem</h3>
        <p className="mt-1 text-sm text-muted">{practice.prompt}</p>
        <div className="mt-4">
          <ArrayViz
            array={practice.array}
            target={practice.target}
            solution={solutionRevealed ? solution : null}
            stepIndex={vizStep}
          />
        </div>
        {solutionRevealed && solution ? (
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="viz-step" className="text-xs text-muted">
              Replay step
            </label>
            <input
              id="viz-step"
              type="range"
              min={0}
              max={solution.iterations.length - 1}
              value={vizStep}
              onChange={(e) => onVizStep(Number(e.target.value))}
              className="flex-1"
            />
          </div>
        ) : null}
      </div>

      <ul className="space-y-2 text-sm text-muted">
        {practice.notes.slice(0, 4).map((n) => (
          <li key={n} className="leading-relaxed before:mr-2 before:text-violet before:content-['•']">
            {n}
          </li>
        ))}
      </ul>
    </aside>
  );
}
