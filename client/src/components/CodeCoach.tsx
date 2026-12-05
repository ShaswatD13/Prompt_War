import { useState } from 'react';
import { askCodeCoach } from '../services/codeLabApi';
import type { CodeCoachReply, CodeLabLang, CodeLabRunResult, TutorLanguage } from '../types';

interface Props {
  problemId: string;
  language: CodeLabLang;
  code: string;
  lastResult: CodeLabRunResult | null;
  locale: TutorLanguage;
  onLocale: (l: TutorLanguage) => void;
}

export function CodeCoach({
  problemId,
  language,
  code,
  lastResult,
  locale,
  onLocale,
}: Props) {
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [replies, setReplies] = useState<CodeCoachReply[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function ask(showSolution = false) {
    setBusy(true);
    setError(null);
    try {
      const reply = await askCodeCoach({
        problemId,
        language,
        code,
        lastResult,
        locale,
        coachTurn: turn,
        showSolution,
      });
      setReplies((r) => [...r, reply]);
      setTurn((t) => t + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Coach failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="surface rounded-2xl p-4" aria-label="AI Code Coach">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue">AI Code Coach</p>
          <p className="mt-1 text-sm text-muted">
            Uses attested Run/Submit results — never invents pass/fail.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-line bg-canvas p-0.5">
          {([
            ['en', 'EN'],
            ['hi', 'हिंदी'],
            ['hinglish', 'Hinglish'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded-md px-2 py-1 text-xs font-semibold ${
                locale === id ? 'bg-blue/10 text-blue' : 'text-muted'
              }`}
              onClick={() => onLocale(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary text-sm"
          disabled={busy}
          onClick={() => void ask(false)}
        >
          {busy ? 'Thinking…' : 'Ask for a hint'}
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          disabled={busy || turn < 2}
          onClick={() => void ask(true)}
          title={turn < 2 ? 'Ask for hints twice first' : 'Show guided solution'}
        >
          Show solution sketch
        </button>
      </div>

      {!lastResult ? (
        <p className="mt-2 text-xs text-muted">Run or Submit first so the coach has real errors.</p>
      ) : null}

      {error ? (
        <p className="mt-2 text-sm text-coral" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
        {replies.map((r, i) => (
          <div
            key={`${i}-${r.focus}`}
            className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm leading-relaxed"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              {r.source === 'fallback' ? 'Fallback' : 'Gemini'} · {r.hintLevel}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{r.message}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
