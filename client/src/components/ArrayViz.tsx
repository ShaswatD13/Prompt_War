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
          let ring = 'border-line bg-canvas';
          let label = '';
          if (step) {
            const eliminated = index < step.low || index > step.high;
            if (eliminated) ring = 'border-line/60 bg-canvas opacity-40';
            if (index === step.low) {
              ring = 'border-cyan/70 bg-cyan/10';
              label = 'L';
            }
            if (index === step.high) {
              ring = 'border-violet/50 bg-lavender';
              label = label ? 'L/H' : 'H';
            }
            if (index === step.mid) {
              ring = 'border-warning/60 bg-warning/10';
              label = 'M';
            }
            if (
              solution &&
              index === solution.finalIndex &&
              stepIndex >= solution.iterations.length - 1
            ) {
              ring = 'border-success/50 bg-success/10';
              label = 'Found';
            }
          }

          return (
            <div
              key={index}
              className={`min-w-[3.1rem] rounded-xl border px-2 py-2 text-center ${ring}`}
            >
              <div className="text-[10px] tracking-wide text-muted">i={index}</div>
              <div className="text-lg font-semibold text-ink">{value}</div>
              {label ? <div className="text-[10px] font-medium text-violet">{label}</div> : null}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted">
        Target <span className="font-medium text-ink">{target}</span>
        {step
          ? ` · Step ${step.iteration}: low=${step.low}, high=${step.high}, mid=${step.mid}`
          : ' · Full array visible; solution steps appear only after reveal.'}
      </p>
    </div>
  );
}
