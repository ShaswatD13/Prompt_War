import { useMemo, useState } from 'react';
import { ChevronDown, Shield } from 'lucide-react';
import type { GuardrailEvent } from '../types';

interface Props {
  events: GuardrailEvent[];
}

export function GuardrailLog({ events }: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'disagreement' | 'fallback'>('all');

  const filtered = useMemo(() => {
    if (filter === 'disagreement') {
      return events.filter((e) => e.name.includes('disagreement'));
    }
    if (filter === 'fallback') {
      return events.filter(
        (e) => e.name.includes('fallback') || e.name.includes('provider_failure'),
      );
    }
    return events;
  }, [events, filter]);

  const disagreementCount = events.filter((e) => e.name.includes('disagreement')).length;

  return (
    <section className="surface rounded-2xl p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2 text-sm font-medium">
          <Shield className="h-4 w-4 text-coral" aria-hidden />
          Under the Hood — Guardrail Log
          {disagreementCount > 0 ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
              {disagreementCount} AI≠verifier
            </span>
          ) : null}
        </span>
        <ChevronDown className={`h-4 w-4 text-muted transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(
              [
                ['all', 'All'],
                ['disagreement', 'AI vs verifier'],
                ['fallback', 'Provider / fallback'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full border px-2.5 py-1 ${
                  filter === key
                    ? 'border-coral bg-butter text-ink'
                    : 'border-line bg-canvas text-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <ul className="max-h-56 space-y-2 overflow-y-auto text-xs text-muted">
            {filtered.length === 0 ? (
              <li>No events in this filter.</li>
            ) : (
              filtered.map((e) => {
                const isDisagreement = e.name.includes('disagreement');
                return (
                  <li
                    key={e.sequence}
                    className={`rounded-xl border px-3 py-2 ${
                      isDisagreement
                        ? 'border-amber-300 bg-amber-50 text-amber-950'
                        : 'border-line bg-canvas'
                    }`}
                  >
                    <div className="flex justify-between gap-2 text-ink">
                      <span>
                        #{e.sequence} {e.name}
                        {isDisagreement ? ' · verifier wins' : null}
                      </span>
                      <time dateTime={e.timestamp}>{new Date(e.timestamp).toLocaleTimeString()}</time>
                    </div>
                    <p className="mt-1">{e.explanation}</p>
                    <p className="mt-0.5 text-blue">Decision: {e.decision}</p>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
