import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Eye, Send } from 'lucide-react';
import type { PublicSession, TutorLanguage } from '../types';
import { chromeFor, LANGUAGE_OPTIONS } from '../i18n/chrome';

interface Props {
  session: PublicSession;
  draft: string;
  onDraft: (v: string) => void;
  onSubmit: () => void;
  onReveal: () => void;
  onLanguage: (lang: TutorLanguage) => void;
  busy: boolean;
  error: string | null;
}

export function TutorChat({
  session,
  draft,
  onDraft,
  onSubmit,
  onReveal,
  onLanguage,
  busy,
  error,
}: Props) {
  const endRef = useRef<HTMLDivElement>(null);
  const [waitMs, setWaitMs] = useState(0);
  const chrome = chromeFor(session.language || 'en');

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.conversation.length, busy]);

  useEffect(() => {
    if (!busy) {
      setWaitMs(0);
      return;
    }
    const started = Date.now();
    const id = window.setInterval(() => setWaitMs(Date.now() - started), 500);
    return () => window.clearInterval(id);
  }, [busy]);

  const thinkingCopy =
    waitMs >= 20000
      ? 'Still waiting on Gemini — large prompts can take up to ~45s…'
      : waitMs >= 8000
        ? 'Still waiting on Gemini…'
        : 'Tutor is thinking…';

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

  const lastTutor = [...session.conversation].reverse().find((m) => m.role === 'tutor');
  const showFallbackPill = session.usedFallback && lastTutor?.source === 'fallback';

  return (
    <section className="surface flex h-full min-h-[28rem] flex-col rounded-2xl p-5 md:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">
            Socratic tutor
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold">MindMate Tutor</h2>
          <p className="text-sm text-muted">
            {session.practice.label} — teach, don&apos;t tell.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted transition-colors">
            Turn {session.turnCount} / {session.limits.maxTurns}
          </span>
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted transition-colors">
            Hints {session.hintCount} / {session.limits.maxHints}
          </span>
          <span className="rounded-full border border-line bg-canvas px-3 py-1 text-muted transition-colors">
            Clarify: {session.clarificationUsed ? 'Used' : 'Available'}
          </span>
          {showFallbackPill ? (
            <span className="msg-enter rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-warning">
              Fallback (retry free)
            </span>
          ) : null}
        </div>
      </header>

      <div
        className="mb-3 flex flex-wrap items-center gap-2"
        role="group"
        aria-label={chrome.languageLabel}
      >
        <span className="text-xs text-muted">{chrome.languageLabel}</span>
        <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = (session.language || 'en') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={busy}
                onClick={() => onLanguage(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  active ? 'bg-coral/15 text-coral' : 'text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-1" role="log" aria-live="polite">
        {session.conversation.map((m, i) => (
          <div
            key={`${m.at}-${i}`}
            className={`msg-enter max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
              m.role === 'learner'
                ? 'ml-auto border border-coral/25 bg-coral/10 text-ink'
                : 'mr-auto border border-line bg-canvas text-ink'
            }`}
            style={{ animationDelay: `${Math.min(i, 6) * 20}ms` }}
          >
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
              {m.role === 'learner' ? 'You' : 'Tutor'}
              {m.source === 'fallback' ? ' · labelled fallback' : null}
              {m.source === 'gemini' ? ' · Gemini' : null}
              {m.source === 'system' ? ' · system' : null}
            </div>
            {m.content}
          </div>
        ))}
        {busy ? (
          <div className="msg-enter mr-auto inline-flex max-w-[92%] items-center gap-2 rounded-2xl border border-coral/20 bg-butter/70 px-4 py-3 text-sm text-ink">
            <span className="thinking-dot" />
            <span className="thinking-dot" />
            <span className="thinking-dot" />
            <span className="ml-1">{thinkingCopy}</span>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {error ? (
        <p
          className="msg-enter mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800"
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
          placeholder={chrome.placeholder}
          className="w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/80 transition-[border-color,box-shadow] duration-200 focus:border-blue focus:shadow-[0_0_0_3px_rgba(57,73,216,0.15)] focus:outline-none disabled:opacity-50"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy || session.runCompleted}
            className="btn-primary text-sm"
          >
            <Send className="h-4 w-4" aria-hidden />
            {chrome.submit}
          </button>
          <button
            type="button"
            onClick={onReveal}
            disabled={busy || session.runCompleted}
            className="btn-secondary text-sm"
          >
            <Eye className="h-4 w-4" aria-hidden />
            {chrome.showSolution}
          </button>
        </div>
        <p className="text-xs text-muted">{chrome.enterHint}</p>
      </form>
    </section>
  );
}
