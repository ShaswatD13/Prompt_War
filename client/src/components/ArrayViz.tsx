import type { PublicSolution } from '../types';

interface Props {
  array: number[];
  target: number;
  solution: PublicSolution | null;
  stepIndex: number;
}

export function ArrayViz({ array, target, solution, stepIndex }: Props) {
  const step =
    solution && solution.iterations.length
      ? solution.iterations[Math.min(stepIndex, solution.iterations.length - 1)]
      : null;

  return (
    <div className="space-y-3" aria-label="Array visualization">
      <div className="flex flex-wrap gap-2">
        {array.map((value, index) => {
          let ring = 'border-white/15 bg-white/5';
          let label = '';
          if (step) {
            const eliminated = index < step.low || index > step.high;
            if (eliminated) ring = 'border-white/5 bg-white/[0.03] opacity-40';
            if (index === step.low) {
              ring = 'border-cyan/70 bg-cyan/10';
              label = 'L';
            }
            if (index === step.high) {
              ring = 'border-violet/70 bg-violet/10';
              label = label ? 'L/H' : 'H';
            }
            if (index === step.mid) {
              ring = 'border-amber-300/80 bg-amber-300/10';
              label = 'M';
            }
            if (solution && index === solution.finalIndex && stepIndex >= solution.iterations.length - 1) {
              ring = 'border-emerald-400/80 bg-emerald-400/15';
              label = 'Found';
            }
          } else if (value === target) {
            ring = 'border-white/20 bg-white/5';
          }

          return (
            <div key={index} className={`min-w-[3.25rem] rounded-lg border px-2 py-2 text-center ${ring}`}>
              <div className="text-[10px] uppercase tracking-wide text-muted">i={index}</div>
              <div className="text-lg font-semibold">{value}</div>
              {label ? <div className="text-[10px] text-cyan">{label}</div> : null}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Target <span className="text-ink">{target}</span>
        {step
          ? ` · Showing verified step ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}`
          : ' · Visualization stays at the initial array until a solution is revealed.'}
      </p>
    </div>
  );
}
