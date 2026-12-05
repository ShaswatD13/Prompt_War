import { RotateCcw } from 'lucide-react';
import type { LearningReport as Report, PublicSolution } from '../types';

interface Props {
  report: Report;
  solution: PublicSolution | null;
  onNewRun: () => void;
  busy: boolean;
}

const labelStyles: Record<string, string> = {
  'Demonstrated Understanding': 'border-success/30 bg-success/10 text-success',
  Developing: 'border-blue/30 bg-blue/10 text-blue',
  'Getting Started': 'border-warning/30 bg-warning/10 text-warning',
};

export function LearningReportView({ report, solution, onNewRun, busy }: Props) {
  return (
    <section className="surface msg-enter rounded-2xl p-5 md:p-6" aria-labelledby="report-heading">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Learning Insights</p>
      <h2 id="report-heading" className="font-display mt-1 text-xl font-semibold">
        Learning report
      </h2>
      <div
        className={`mt-3 inline-flex rounded-full border px-3 py-1 text-sm font-medium ${labelStyles[report.label]}`}
      >
        {report.label}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{report.explanation}</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="msg-enter" style={{ animationDelay: '40ms' }}>
          <h3 className="text-sm font-semibold">Demonstrated</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {report.understood.length ? (
              report.understood.map((u) => <li key={u}>• {u}</li>)
            ) : (
              <li>• None yet</li>
            )}
          </ul>
        </div>
        <div className="msg-enter" style={{ animationDelay: '80ms' }}>
          <h3 className="text-sm font-semibold">Gap</h3>
          <p className="mt-2 text-sm text-muted">{report.gap}</p>
        </div>
      </div>

      <div className="msg-enter mt-5" style={{ animationDelay: '120ms' }}>
        <h3 className="text-sm font-semibold">Divergence point</h3>
        <p className="mt-2 text-sm text-muted">{report.divergencePoint}</p>
      </div>

      <div className="msg-enter mt-5" style={{ animationDelay: '160ms' }}>
        <h3 className="text-sm font-semibold">Evidence tracker</h3>
        <ul className="mt-2 space-y-2">
          {report.evidence.map((e, i) => {
            const done = e.status === 'demonstrated';
            return (
              <li
                key={e.criterion}
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm"
                style={{ animationDelay: `${180 + i * 40}ms` }}
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <span className="capitalize text-ink">{e.criterion.replaceAll('_', ' ')}</span>
                  <span className={done ? 'font-medium text-success' : 'text-muted'}>
                    {done ? 'Demonstrated' : 'Not yet demonstrated'}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-butter">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                      done ? 'w-full bg-gradient-to-r from-coral to-blue' : 'w-[18%] bg-line'
                    }`}
                  />
                </div>
                {e.learnerEvidence ? (
                  <span className="mt-1 block text-xs text-muted">“{e.learnerEvidence}”</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="msg-enter mt-5 rounded-xl border border-blue/20 bg-butter/70 p-4" style={{ animationDelay: '220ms' }}>
        <h3 className="text-sm font-semibold text-ink">Next step</h3>
        <p className="mt-1 text-sm text-muted">{report.nextStep}</p>
      </div>

      {solution ? (
        <div className="msg-enter mt-5 overflow-x-auto" style={{ animationDelay: '260ms' }}>
          <h3 className="text-sm font-semibold">Worked solution</h3>
          <table className="mt-2 w-full min-w-[32rem] text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-2">Iter</th>
                <th className="py-1 pr-2">Low</th>
                <th className="py-1 pr-2">High</th>
                <th className="py-1 pr-2">Mid</th>
                <th className="py-1 pr-2">Value</th>
                <th className="py-1">Decision</th>
              </tr>
            </thead>
            <tbody>
              {solution.iterations.map((row) => (
                <tr key={row.iteration} className="border-t border-line">
                  <td className="py-1 pr-2">{row.iteration}</td>
                  <td className="py-1 pr-2">{row.low}</td>
                  <td className="py-1 pr-2">{row.high}</td>
                  <td className="py-1 pr-2 font-semibold text-coral">{row.mid}</td>
                  <td className="py-1 pr-2">{row.value}</td>
                  <td className="py-1">{row.decision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <button type="button" onClick={onNewRun} disabled={busy} className="btn-primary mt-6 text-sm">
        <RotateCcw className="h-4 w-4" aria-hidden />
        Start New Run
      </button>
    </section>
  );
}
