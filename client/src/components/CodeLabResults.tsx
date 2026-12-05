import type { CodeLabRunResult } from '../types';

interface Props {
  result: CodeLabRunResult | null;
  busy?: boolean;
}

export function CodeLabResults({ result, busy }: Props) {
  if (busy) {
    return (
      <div className="rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-muted">
        Executing in isolated sandbox…
      </div>
    );
  }
  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-butter/30 px-4 py-3 text-sm text-muted">
        Run sample tests or Submit to see real results here. Nothing is simulated.
      </div>
    );
  }

  const tone =
    result.verdict === 'Accepted'
      ? 'border-success/30 bg-success/10 text-success'
      : result.verdict === 'Execution Unavailable'
        ? 'border-warning/30 bg-warning/10 text-ink'
        : 'border-coral/30 bg-coral/10 text-coral';

  return (
    <div className="space-y-3">
      <div className={`rounded-xl border px-4 py-3 ${tone}`}>
        <p className="text-sm font-semibold">
          {result.verdict}
          {result.total > 0 ? (
            <span className="ml-2 font-normal text-ink">
              · {result.passed}/{result.total} passed
            </span>
          ) : null}
        </p>
        {result.engineDetail ? (
          <p className="mt-1 text-xs text-muted">{result.engineDetail}</p>
        ) : null}
      </div>

      <ul className="space-y-2">
        {result.cases.map((c) => (
          <li
            key={c.id}
            className={`rounded-xl border px-3 py-2 text-sm ${
              c.passed ? 'border-success/25 bg-success/5' : 'border-line bg-surface'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {c.hidden ? `Hidden ${c.id}` : `Sample ${c.id}`}
              </span>
              <span className={c.passed ? 'text-success' : 'text-coral'}>{c.status}</span>
            </div>
            {!c.hidden && c.arr ? (
              <p className="mt-1 font-mono text-xs text-muted">
                arr={JSON.stringify(c.arr)} target={c.target} expected={c.expected} got=
                {c.got ?? '—'}
              </p>
            ) : null}
            {c.hidden && !c.passed ? (
              <p className="mt-1 text-xs text-muted">Hidden case failed (details withheld).</p>
            ) : null}
            {c.stderr ? (
              <pre className="mt-2 max-h-28 overflow-auto rounded-lg bg-[#1e1e1e] p-2 font-mono text-[11px] text-zinc-200">
                {c.stderr}
              </pre>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
