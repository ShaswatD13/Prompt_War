import { RotateCcw } from 'lucide-react';
import type { LearningReport as Report, PublicSolution } from '../types';

interface Props {
  report: Report;
  solution: PublicSolution | null;
  onNewRun: () => void;
  busy: boolean;
}

const labelStyles: Record<string, string> = {
  'Demonstrated Understanding': 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200',
  Developing: 'border-cyan/50 bg-cyan/10 text-cyan',
  'Getting Started': 'border-amber-300/50 bg-amber-300/10 text-amber-100',
};

export function LearningReportView({ report, solution, onNewRun, busy }: Props) {
  return (
    <section className="glass rounded-2xl p-5 md:p-6" aria-labelledby="report-heading">
      <h2 id="report-heading" className="font-[family-name:var(--font-display)] text-xl font-semibold">
        Learning report
      </h2>
      <div className={`mt-3 inline-flex rounded-full border px-3 py-1 text-sm ${labelStyles[report.label]}`}>
        {report.label}
      </div>
      <p className="mt-3 text-sm text-muted leading-relaxed">{report.explanation}</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-medium">Demonstrated</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {report.understood.length ? (
              report.understood.map((u) => <li key={u}>• {u}</li>)
            ) : (
              <li>• None yet</li>
            )}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-medium">Gap</h3>
          <p className="mt-2 text-sm text-muted">{report.gap}</p>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-medium">Divergence point</h3>
        <p className="mt-2 text-sm text-muted">{report.divergencePoint}</p>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-medium">Evidence tracker</h3>
        <ul className="mt-2 space-y-2">
          {report.evidence.map((e) => (
            <li
              key={e.criterion}
              className="flex flex-col gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="capitalize">{e.criterion.replaceAll('_', ' ')}</span>
              <span
                className={
                  e.status === 'demonstrated' ? 'text-emerald-300' : 'text-muted'
                }
              >
                {e.status === 'demonstrated' ? 'Demonstrated' : 'Not yet demonstrated'}
              </span>
              {e.learnerEvidence ? (
                <span className="basis-full text-xs text-muted">“{e.learnerEvidence}”</span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-xl border border-cyan/30 bg-cyan/5 p-4">
        <h3 className="text-sm font-medium text-cyan">Next step</h3>
        <p className="mt-1 text-sm">{report.nextStep}</p>
      </div>

      {solution ? (
        <div className="mt-5 overflow-x-auto">
          <h3 className="text-sm font-medium">Worked solution</h3>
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
                <tr key={row.iteration} className="border-t border-white/10">
                  <td className="py-1 pr-2">{row.iteration}</td>
                  <td className="py-1 pr-2">{row.low}</td>
                  <td className="py-1 pr-2">{row.high}</td>
                  <td className="py-1 pr-2">{row.mid}</td>
                  <td className="py-1 pr-2">{row.value}</td>
                  <td className="py-1">{row.decision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onNewRun}
        disabled={busy}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet px-4 py-2.5 text-sm font-medium text-white hover:bg-violet/90 disabled:opacity-50"
      >
        <RotateCcw className="h-4 w-4" aria-hidden />
        Start New Run
      </button>
    </section>
  );
}
