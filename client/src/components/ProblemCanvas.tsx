import type { PublicSession } from '../types';

interface Props {
  session: PublicSession;
  onOpenVisual?: () => void;
}

export function ProblemCanvas({ session, onOpenVisual }: Props) {
  const { practice } = session;

  return (
    <section className="surface rounded-2xl p-5 md:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">Problem canvas</p>
      <h2 className="font-display mt-1 text-2xl font-semibold">Let&apos;s solve this together.</h2>
      <p className="mt-2 text-sm text-muted">{practice.prompt}</p>

      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <span className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-muted">
          Target <strong className="ml-1 text-ink">{practice.target}</strong>
        </span>
        <span className="rounded-lg border border-line bg-canvas px-3 py-1.5 text-muted">
          Sorted ascending · 0-based indexes
        </span>
        {practice.label ? (
          <span className="rounded-lg border border-coral/20 bg-coral/10 px-3 py-1.5 text-xs font-medium text-coral">
            {practice.label}
          </span>
        ) : null}
      </div>

      <div className="mt-5 rounded-xl border border-line bg-butter/40 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Array</p>
        <p className="mt-1 break-all font-mono text-sm text-ink">
          [{practice.array.join(', ')}]
        </p>
      </div>

      {onOpenVisual ? (
        <button type="button" className="btn-primary mt-5 text-sm" onClick={onOpenVisual}>
          Open Visual walkthrough
        </button>
      ) : null}

      <p className="mt-4 text-xs text-muted">
        Use the Visual tab to play low / mid / high step-by-step. The tutor chat on the right stays
        for your reasoning — Visual does not change your assessment score.
      </p>
    </section>
  );
}
