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
          let scale = '';

          if (step) {
            const inRange = index >= step.low && index <= step.high;
            const eliminated = !inRange;
            if (eliminated) {
              ring = 'border-line/50 bg-canvas opacity-35';
            } else {
              ring = 'border-butter bg-butter/70';
            }
            if (index === step.low) {
              ring = 'border-blue/70 bg-blue/10';
              label = 'L';
            }
            if (index === step.high) {
              ring = 'border-pink bg-pink/40';
              label = label ? 'L/H' : 'H';
            }
            if (index === step.mid) {
              ring = 'border-coral bg-coral/15 shadow-[0_0_0_3px_rgba(255,107,74,0.18)]';
              label = 'M';
              scale = 'scale-105';
            }
            if (
              solution &&
              solution.success &&
              index === solution.finalIndex &&
              stepIndex >= solution.iterations.length - 1
            ) {
              ring =
                'border-coral bg-coral text-white shadow-[0_8px_20px_rgba(255,107,74,0.35)]';
              label = 'Found';
              scale = 'scale-105';
            }
          }

          return (
            <div
              key={index}
              className={`cell-enter min-w-[3.1rem] rounded-xl border px-2 py-2 text-center transition-[transform,opacity,background-color,border-color,box-shadow] duration-300 ease-out ${ring} ${scale}`}
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <div
                className={`text-[10px] tracking-wide ${
                  label === 'Found' ? 'text-white/80' : 'text-muted'
                }`}
              >
                i={index}
              </div>
              <div
                className={`text-lg font-semibold ${
                  label === 'Found' ? 'text-white' : 'text-ink'
                }`}
              >
                {value}
              </div>
              {label ? (
                <div
                  className={`text-[10px] font-semibold ${
                    label === 'Found' ? 'text-white' : 'text-blue'
                  }`}
                >
                  {label}
                </div>
              ) : null}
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
