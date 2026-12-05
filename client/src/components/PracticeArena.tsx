import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Lock, XCircle } from 'lucide-react';
import { itemsForPhase, type ArenaItem, type ArenaPhase } from '../data/practiceArena';

interface Props {
  unlocked: boolean;
  /** Notify parent when Confirm phase is fully passed (all confirm items correct). */
  onConfirmPassedChange?: (passed: boolean) => void;
  /** Start on practice when parent already knows confirm passed */
  initialPhase?: ArenaPhase;
  /** Seed confirm answers when remounting after a prior pass */
  seedConfirmPassed?: boolean;
}

function seedAnswered(seed: boolean): Record<string, boolean> {
  if (!seed) return {};
  return Object.fromEntries(itemsForPhase('confirm').map((c) => [c.id, true]));
}

export function PracticeArena({
  unlocked,
  onConfirmPassedChange,
  initialPhase = 'confirm',
  seedConfirmPassed = false,
}: Props) {
  const [phase, setPhase] = useState<ArenaPhase>(
    seedConfirmPassed && initialPhase === 'practice' ? 'practice' : initialPhase,
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [answered, setAnswered] = useState<Record<string, boolean>>(() =>
    seedAnswered(seedConfirmPassed),
  );

  const items = useMemo(() => itemsForPhase(phase), [phase]);
  const item: ArenaItem = items[Math.min(index, Math.max(0, items.length - 1))]!;

  const confirmItems = useMemo(() => itemsForPhase('confirm'), []);
  const confirmPassed = confirmItems.every((c) => answered[c.id] === true);

  useEffect(() => {
    onConfirmPassedChange?.(confirmPassed);
  }, [confirmPassed, onConfirmPassedChange]);

  const progressLabel = useMemo(() => {
    const phaseAnswered = items.filter((i) => answered[i.id] !== undefined).length;
    const phaseCorrect = items.filter((i) => answered[i.id] === true).length;
    return `${phaseAnswered}/${items.length} attempted · ${phaseCorrect} correct`;
  }, [answered, items]);

  if (!unlocked) {
    return (
      <section className="surface rounded-2xl p-5 md:p-6" aria-label="Practice Arena locked">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pink">
          Confirm &amp; Practice
        </p>
        <h2 className="font-display mt-1 flex items-center gap-2 text-xl font-semibold">
          <Lock className="h-5 w-5 text-muted" aria-hidden />
          Practice Arena unavailable
        </h2>
        <p className="mt-2 text-sm text-muted">
          Concept-Card drills stay separate from your official Learning Report.
        </p>
      </section>
    );
  }

  function submitChoice(choiceIndex: number) {
    if (!item.choices) return;
    setSelected(choiceIndex);
    const ok = choiceIndex === item.correct;
    setFeedback({ ok, text: item.explanation });
    if (answered[item.id] === undefined) {
      setAnswered((a) => ({ ...a, [item.id]: ok }));
      if (ok) setCorrectCount((c) => c + 1);
    }
  }

  function next() {
    setSelected(null);
    setFeedback(null);
    setIndex((i) => (i + 1) % items.length);
  }

  function goPractice() {
    setPhase('practice');
    setIndex(0);
    setSelected(null);
    setFeedback(null);
  }

  function goConfirm() {
    setPhase('confirm');
    setIndex(0);
    setSelected(null);
    setFeedback(null);
  }

  return (
    <section className="surface rounded-2xl p-5 md:p-6" aria-label="Practice Arena" id="practice-arena">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pink">
            {phase === 'confirm' ? 'Confirm key concepts' : 'Practice Arena'}
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold">
            {phase === 'confirm'
              ? 'Quick checks before drills'
              : 'Binary Search Concept-Card drills'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Separate from your official Learning Report · Concept Card only
          </p>
        </div>
        <span className="rounded-full border border-line bg-canvas px-3 py-1 text-xs text-muted">
          {progressLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            phase === 'confirm'
              ? 'border-pink bg-pink/20 text-ink'
              : 'border-line bg-canvas text-muted'
          }`}
          onClick={goConfirm}
        >
          Confirm
        </button>
        <button
          type="button"
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            phase === 'practice'
              ? 'border-coral bg-coral/15 text-coral'
              : 'border-line bg-canvas text-muted'
          }`}
          onClick={goPractice}
        >
          Practice
        </button>
      </div>

      {phase === 'confirm' ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2">
          <p className="text-sm text-muted">
            {confirmPassed
              ? 'Concepts confirmed. Ready for practice drills.'
              : 'Optional checks — or jump straight into practice.'}
          </p>
          <button type="button" className="btn-primary text-xs" onClick={goPractice}>
            {confirmPassed ? 'Continue to Practice' : 'Skip to Practice'}
          </button>
        </div>
      ) : null}

      <article className="mt-5 rounded-2xl border border-line bg-butter/40 p-4">
        <h3 className="font-semibold text-ink">{item.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{item.prompt}</p>
        <ul className="mt-4 space-y-2">
          {(item.choices || []).map((c, i) => {
            const isSel = selected === i;
            const showMark = feedback && isSel;
            return (
              <li key={c}>
                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => submitChoice(i)}
                  className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    isSel
                      ? feedback?.ok
                        ? 'border-success/40 bg-success/10'
                        : 'border-coral/40 bg-coral/10'
                      : 'border-line bg-surface hover:bg-canvas'
                  } disabled:cursor-default`}
                >
                  <span className="mt-0.5 font-mono text-xs text-muted">{i + 1}.</span>
                  <span className="flex-1">{c}</span>
                  {showMark ? (
                    feedback?.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                    ) : (
                      <XCircle className="h-4 w-4 text-coral" aria-hidden />
                    )
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
        {feedback ? (
          <p
            className={`mt-3 text-sm leading-relaxed ${
              feedback.ok ? 'text-success' : 'text-ink'
            }`}
          >
            {feedback.ok ? 'Correct. ' : 'Not quite. '}
            {feedback.text}
          </p>
        ) : null}
      </article>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary text-sm" onClick={next}>
          Next activity
        </button>
        <p className="self-center text-xs text-muted">
          Answers here never edit your Learning Report label or tutor counters.
        </p>
      </div>

      {/* silence unused correctCount lint if any — still useful for local progress */}
      <span className="sr-only">{correctCount} correct overall</span>
    </section>
  );
}
