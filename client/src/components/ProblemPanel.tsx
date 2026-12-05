import type { PublicSession } from '../types';

interface Props {
  session: PublicSession;
  compact?: boolean;
}

export function ProblemPanel({ session, compact }: Props) {
  const { practice } = session;

  return (
    <aside
      className={`surface flex h-full flex-col gap-4 rounded-2xl p-5 ${compact ? 'md:p-5' : 'md:p-6'}`}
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
        <p className="mt-1 text-sm text-muted">
          Target <span className="font-semibold text-ink">{practice.target}</span>
        </p>
        <p className="mt-2 break-all font-mono text-xs leading-relaxed text-muted">
          [{practice.array.join(', ')}]
        </p>
      </div>
    </aside>
  );
}
