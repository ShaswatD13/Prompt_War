import { useEffect, useRef } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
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

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!busy && !session.runCompleted) onSubmit();
    }
  }

  return (
    <section className="surface flex h-full min-h-[28rem] flex-col rounded-2xl p-5 md:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-violet">Socratic tutor</p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold">
            MindMate Tutor
          </h2>
          <p className="text-sm text-muted">Teach, don&apos;t tell — explain your reasoning.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">
            Turn {session.turnCount} / {session.limits.maxTurns}
          </span>
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">
            Hints {session.hintCount} / {session.limits.maxHints}
          </span>
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted">
            Clarify: {session.clarificationUsed ? 'Used' : 'Available'}
          </span>
          {session.usedFallback ? (
            <span className="rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-warning">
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
                ? 'ml-auto border border-violet/20 bg-lavender text-ink'
                : 'mr-auto border border-line bg-canvas text-ink'
            }`}
          >
            <div className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted">
              {m.role === 'learner' ? 'You' : 'Tutor'}
              {m.source === 'fallback' ? ' · labelled fallback' : null}
              {m.source === 'gemini' ? ' · Gemini' : null}
            </div>
            {m.content}
          </div>
        ))}
        {busy ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Thinking…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {error ? (
        <p
          className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800"
          role="alert"
        >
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
          onKeyDown={onKeyDown}
          disabled={busy || session.runCompleted}
          rows={4}
          placeholder="Explain your reasoning..."
          className="w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/80 disabled:opacity-50"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy || session.runCompleted}
            className="btn-primary text-sm"
          >
            <Send className="h-4 w-4" aria-hidden />
            Submit
          </button>
          <button
            type="button"
            onClick={onReveal}
            disabled={busy || session.runCompleted}
            className="btn-secondary text-sm"
          >
            <Eye className="h-4 w-4" aria-hidden />
            Show Solution
          </button>
        </div>
        <p className="text-xs text-muted">Enter to submit · Shift+Enter for a new line</p>
      </form>
    </section>
  );
}
