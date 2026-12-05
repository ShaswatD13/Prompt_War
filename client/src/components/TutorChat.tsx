import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { Eye, Loader2, Send } from 'lucide-react';
import type { PublicSession } from '../types';

interface Props {
  session: PublicSession;
  draft: string;
  onDraft: (v: string) => void;
  onSubmit: () => void;
  onReveal: () => void;
  busy: boolean;
  error: string | null;
}

export function TutorChat({ session, draft, onDraft, onSubmit, onReveal, busy, error }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.conversation.length, busy]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!busy && !session.runCompleted) onSubmit();
  }

  return (
    <section className="glass flex h-full min-h-[28rem] flex-col rounded-2xl p-5 md:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold">MindMate Tutor</h2>
          <p className="text-sm text-muted">Teach, don&apos;t tell — share your Binary Search reasoning.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-white/15 px-3 py-1">
            Turn {session.turnCount} of {session.limits.maxTurns}
          </span>
          <span className="rounded-full border border-white/15 px-3 py-1">
            Hints {session.hintCount} of {session.limits.maxHints}
          </span>
          <span className="rounded-full border border-white/15 px-3 py-1">
            Clarification: {session.clarificationUsed ? 'Yes' : 'No'}
          </span>
          {session.usedFallback ? (
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-amber-200">
              Fallback (not live AI)
            </span>
          ) : null}
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1" role="log" aria-live="polite">
        {session.conversation.map((m, i) => (
          <div
            key={`${m.at}-${i}`}
            className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
              m.role === 'learner'
                ? 'ml-auto bg-violet/20 border border-violet/30'
                : 'mr-auto bg-white/5 border border-white/10'
            }`}
          >
            <div className="mb-1 text-[10px] uppercase tracking-wide text-muted">
              {m.role === 'learner' ? 'You' : 'Tutor'}
              {m.source === 'fallback' ? ' · labelled fallback' : null}
              {m.source === 'gemini' ? ' · Gemini' : null}
            </div>
            {m.content}
          </div>
        ))}
        {busy ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Thinking…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {error ? (
        <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-sm text-rose-100" role="alert">
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <label htmlFor="learner-input" className="sr-only">
          Your explanation
        </label>
        <textarea
          id="learner-input"
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
          disabled={busy || session.runCompleted}
          rows={4}
          placeholder="Explain how Binary Search finds 31 in the array…"
          className="w-full resize-y rounded-xl border border-white/15 bg-navy-2/80 px-4 py-3 text-sm text-ink placeholder:text-muted/70 disabled:opacity-50"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy || session.runCompleted}
            className="inline-flex items-center gap-2 rounded-xl bg-violet px-4 py-2.5 text-sm font-medium text-white hover:bg-violet/90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden />
            Submit
          </button>
          <button
            type="button"
            onClick={onReveal}
            disabled={busy || session.runCompleted}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/5 disabled:opacity-50"
          >
            <Eye className="h-4 w-4" aria-hidden />
            Show Solution
          </button>
        </div>
      </form>
    </section>
  );
}
