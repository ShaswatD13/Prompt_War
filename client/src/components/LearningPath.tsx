import {
  JOURNEY_STEPS,
  journeyStep,
  journeyStepReachable,
  type JourneyContext,
  type JourneyStep,
} from '../lib/learningGates';

interface Props {
  ctx: JourneyContext;
  onSelect?: (step: JourneyStep) => void;
  className?: string;
}

export function LearningPath({ ctx, onSelect, className = '' }: Props) {
  const active = journeyStep(ctx);

  return (
    <nav
      className={`surface rounded-2xl px-3 py-3 md:px-4 ${className}`}
      aria-label="Learning path"
    >
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
        Learning path
      </p>
      <ol className="flex flex-wrap items-center gap-1.5 md:gap-2">
        {JOURNEY_STEPS.map((s, i) => {
          const reachable = journeyStepReachable(s.id, ctx);
          const isActive = active === s.id;
          return (
            <li key={s.id} className="flex items-center gap-1.5 md:gap-2">
              {i > 0 ? (
                <span className="hidden text-muted sm:inline" aria-hidden>
                  →
                </span>
              ) : null}
              <button
                type="button"
                disabled={!reachable || !onSelect}
                onClick={() => reachable && onSelect?.(s.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-coral/15 text-coral ring-1 ring-coral/30'
                    : reachable
                      ? 'bg-canvas text-ink hover:bg-butter'
                      : 'cursor-not-allowed bg-canvas/50 text-muted/50'
                }`}
                aria-current={isActive ? 'step' : undefined}
              >
                <span className="mr-1 font-mono text-[10px] opacity-70">{i + 1}</span>
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
