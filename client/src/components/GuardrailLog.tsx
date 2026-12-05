import { useState } from 'react';
import { ChevronDown, Shield } from 'lucide-react';
import type { GuardrailEvent } from '../types';

interface Props {
  events: GuardrailEvent[];
}

export function GuardrailLog({ events }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <section className="surface rounded-2xl p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2 text-sm font-medium">
          <Shield className="h-4 w-4 text-violet" aria-hidden />
          Under the Hood — Guardrail Log
        </span>
        <ChevronDown className={`h-4 w-4 text-muted transition ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open ? (
        <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto text-xs text-muted">
          {events.length === 0 ? (
            <li>No events yet.</li>
          ) : (
            events.map((e) => (
              <li key={e.sequence} className="rounded-xl border border-line bg-canvas px-3 py-2">
                <div className="flex justify-between gap-2 text-ink">
                  <span>
                    #{e.sequence} {e.name}
                  </span>
                  <time dateTime={e.timestamp}>{new Date(e.timestamp).toLocaleTimeString()}</time>
                </div>
                <p className="mt-1">{e.explanation}</p>
                <p className="mt-0.5 text-violet">Decision: {e.decision}</p>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </section>
  );
}
