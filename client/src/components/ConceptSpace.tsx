import type { ReactNode } from 'react';
import { ArrowRight, Binary } from 'lucide-react';
import { AppHeader, type NavKey } from './AppHeader';
import { LearningPath } from './LearningPath';
import { useInView } from '../hooks/useInView';
import type { PracticeId, PracticeInfo, PracticeListItem } from '../types';
import type { JourneyStep } from '../lib/learningGates';

interface Props {
  onStart: (practiceId?: PracticeId) => void;
  onNavigate: (key: NavKey) => void;
  onJourneySelect?: (step: JourneyStep) => void;
  loading: boolean;
  aiConfigured: boolean | null;
  aiReady: boolean | null;
  practice: PracticeInfo | null;
  practices: PracticeListItem[];
  sessionStarted?: boolean;
  runCompleted?: boolean;
  solutionRevealed?: boolean;
  confirmPassed?: boolean;
}

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${inView ? 'is-in' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function ConceptSpace({
  onStart,
  onNavigate,
  onJourneySelect,
  loading,
  aiConfigured,
  aiReady,
  practice,
  practices,
  sessionStarted = false,
  runCompleted = false,
  solutionRevealed = false,
  confirmPassed = false,
}: Props) {
  const primary = practices.find((p) => p.id === 'primary') ?? practices[0];
  const variants = practices.filter((p) => p.id !== 'primary');

  return (
    <div className="min-h-screen overflow-x-hidden">
      <AppHeader
        active="learning"
        onNavigate={onNavigate}
        onStart={() => onStart('primary')}
        startLabel="Start AI Tutor"
        startDisabled={loading}
        aiConfigured={aiConfigured}
        aiReady={aiReady}
        showArena
      />

      <main className="relative mx-auto max-w-5xl px-4 py-10 md:px-6 md:py-14">
        <div
          className="blob right-[-10%] top-10 h-56 w-56 bg-pink/40"
          aria-hidden
        />
        <div
          className="blob left-[-12%] bottom-20 h-48 w-48 bg-coral/20"
          style={{ animationDelay: '-5s' }}
          aria-hidden
        />

        <Reveal>
          <LearningPath
            ctx={{
              screen: 'concept',
              runCompleted,
              solutionRevealed,
              confirmPassed,
            }}
            onSelect={onJourneySelect}
          />
        </Reveal>

        <Reveal className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coral">
            Step 1 — Understand the problem
          </p>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            My Learning
          </h1>
          <p className="mt-2 max-w-2xl text-muted">
            Study the Binary Search Concept Card first. Next you&apos;ll work with the AI Tutor,
            then confirm key concepts and practice drills — same card, no extra DSA topics.
          </p>
        </Reveal>

        <Reveal className="mt-8">
          <article className="surface relative overflow-hidden rounded-3xl p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex gap-4">
                <span className="float-mid inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pink/50 text-blue">
                  <Binary className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <h2 className="font-display text-2xl font-semibold">
                    {practice?.topic ?? 'Binary Search'}
                  </h2>
                  <p className="mt-1 text-muted">
                    {practice?.objective ??
                      'Learn how to locate an element efficiently in a sorted array.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-stretch gap-2 sm:items-end">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onStart('primary')}
                  disabled={loading}
                >
                  {loading ? 'Starting…' : sessionStarted ? 'Resume AI Tutor' : 'Start AI Tutor'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onJourneySelect?.('practice')}
                >
                  Jump to Practice Arena
                </button>
                <p className="max-w-xs text-right text-xs text-muted">
                  Or start the tutor first — Practice is always available as a shortcut.
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold">Learning objective</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{practice?.objective}</p>
                <h3 className="mt-6 text-sm font-semibold">Primary practice</h3>
                <p className="mt-2 font-mono text-sm">
                  Array: [{(primary?.array ?? practice?.array ?? []).join(', ')}]
                </p>
                <p className="mt-1 font-mono text-sm">
                  Target: {primary?.target ?? practice?.target}
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-butter/50 p-5">
                <h3 className="text-sm font-semibold">Concept notes</h3>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {(practice?.notes ?? []).slice(0, 4).map((n) => (
                    <li key={n}>• {n}</li>
                  ))}
                  {!practice ? (
                    <>
                      <li>• Sorted ascending input; 0-based indexing.</li>
                      <li>• mid = floor((low + high) / 2)</li>
                    </>
                  ) : null}
                </ul>
                <p className="mt-4 text-xs text-muted">
                  Formula: {practice?.formula ?? 'mid = floor((low + high) / 2)'} ·{' '}
                  {practice?.complexity
                    ? `${practice.complexity.time} / ${practice.complexity.space}`
                    : 'O(log n)'}
                </p>
              </div>
            </div>
          </article>
        </Reveal>

        {variants.length ? (
          <Reveal className="mt-8">
            <h2 className="font-display text-xl font-semibold">More Binary Search instances</h2>
            <p className="mt-1 text-sm text-muted">
              Same concept card — different inputs (absent target, empty array, single element).
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {variants.map((v, i) => (
                <li
                  key={v.id}
                  className="lift surface rounded-2xl p-4"
                  style={{ transitionDelay: `${i * 40}ms` }}
                >
                  <h3 className="font-semibold">{v.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{v.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-muted">
                    [{v.array.join(', ') || 'empty'}] → {v.target}
                  </p>
                  <button
                    type="button"
                    className="btn-secondary mt-3 w-full text-sm"
                    disabled={loading}
                    onClick={() => onStart(v.id)}
                  >
                    Practice this
                  </button>
                </li>
              ))}
            </ul>
          </Reveal>
        ) : null}
      </main>
    </div>
  );
}
