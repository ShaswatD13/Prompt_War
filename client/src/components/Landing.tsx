import type { ReactNode } from 'react';
import { ArrowRight, Binary, Brain, Lightbulb, Sparkles } from 'lucide-react';
import { AppHeader, type NavKey } from './AppHeader';
import { useInView } from '../hooks/useInView';
import { useParallax } from '../hooks/useParallax';
import type { PracticeInfo } from '../types';

interface Props {
  onStart: () => void;
  onExplore: () => void;
  onNavigate: (key: NavKey) => void;
  loading: boolean;
  aiConfigured: boolean | null;
  aiReady: boolean | null;
  practice: PracticeInfo | null;
}

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ transitionDelay: inView ? `${delay}ms` : '0ms' }}
    >
      {children}
    </div>
  );
}

export function Landing({
  onStart,
  onExplore,
  onNavigate,
  loading,
  aiConfigured,
  aiReady,
  practice,
}: Props) {
  const parallaxRef = useParallax<HTMLDivElement>(true);
  const array = practice?.array ?? [3, 8, 12, 17, 23, 31, 38, 42, 56];
  const target = practice?.target ?? 31;

  return (
    <div className="min-h-screen overflow-x-hidden">
      <AppHeader
        active="home"
        onNavigate={onNavigate}
        onStart={onStart}
        startDisabled={loading}
        aiConfigured={aiConfigured}
        aiReady={aiReady}
      />

      <main className="relative mx-auto max-w-7xl px-4 pb-24 pt-8 md:px-6 md:pt-12">
        {/* Ambient blobs */}
        <div
          className="blob left-[-8%] top-16 h-56 w-56 bg-pink/50 md:h-72 md:w-72"
          aria-hidden
        />
        <div
          className="blob right-[-6%] top-40 h-64 w-64 bg-coral/25 md:h-80 md:w-80"
          style={{ animationDelay: '-4s' }}
          aria-hidden
        />
        <div
          className="blob bottom-32 left-[35%] hidden h-48 w-48 bg-blue/15 lg:block"
          style={{ animationDelay: '-8s' }}
          aria-hidden
        />

        {/* HERO */}
        <section
          ref={parallaxRef}
          className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-8"
          style={{ ['--px' as string]: 0, ['--py' as string]: 0 }}
        >
          <div className="relative z-10">
            <span className="chip">Socratic AI learning companion</span>
            <h1 className="font-display mt-5 text-5xl font-semibold leading-[1.05] tracking-tight text-ink md:text-6xl lg:text-[4.25rem]">
              Think it.
              <br />
              Explore it.
              <br />
              <span className="text-coral">Own it.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg">
              Meet the AI learning companion that helps you understand concepts through curiosity,
              reasoning and discovery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={onStart} disabled={loading}>
                {loading ? 'Starting…' : 'Start Learning'}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" className="btn-secondary" onClick={onExplore}>
                Explore MindMate
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            {/* Floating concept chips */}
            <div
              className="parallax-layer float-slow absolute -left-2 top-6 z-20 hidden rounded-2xl border border-line bg-surface px-3 py-2 text-xs font-semibold shadow-lg sm:block md:-left-8"
              style={{ ['--parallax-x' as string]: '18px', ['--parallax-y' as string]: '14px' }}
            >
              Binary Search
            </div>
            <div
              className="parallax-layer float-mid absolute -right-1 top-24 z-20 hidden rounded-2xl border border-line bg-butter px-3 py-2 font-mono text-[11px] font-semibold text-blue shadow-lg sm:block md:-right-6"
              style={{
                ['--parallax-x' as string]: '-16px',
                ['--parallax-y' as string]: '12px',
                animationDelay: '-1.2s',
              }}
            >
              mid = ⌊(L+H)/2⌋
            </div>
            <div
              className="parallax-layer float-fast absolute bottom-16 -left-4 z-20 hidden rounded-2xl border border-pink/40 bg-pink/40 px-3 py-2 text-xs font-semibold text-ink shadow-lg md:block"
              style={{
                ['--parallax-x' as string]: '10px',
                ['--parallax-y' as string]: '-14px',
                animationDelay: '-2.4s',
              }}
            >
              O(log n)
            </div>

            {/* Decorative dots */}
            <span className="float-mid absolute right-8 top-4 h-2.5 w-2.5 rounded-full bg-coral md:right-12" aria-hidden />
            <span className="float-slow absolute bottom-28 right-2 h-2 w-2 rounded-full bg-blue" aria-hidden />
            <span className="float-fast absolute left-10 top-1/2 h-1.5 w-1.5 rounded-full bg-pink" aria-hidden />

            <div
              className="parallax-layer float-slow relative z-10 rounded-[1.75rem] border border-line bg-surface p-5 shadow-[0_30px_60px_rgba(36,32,42,0.12)] md:p-6"
              style={{ ['--parallax-x' as string]: '8px', ['--parallax-y' as string]: '6px' }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue">
                Workspace preview
              </p>
              <h2 className="font-display mt-2 text-xl font-semibold">
                {practice?.topic ?? 'Binary Search'} practice
              </h2>
              <p className="mt-1 text-sm text-muted">Array · target {target} · guided reasoning</p>

              <div className="mt-5 flex flex-wrap gap-2">
                {array.map((n, i) => (
                  <div
                    key={i}
                    className={`cell-enter min-w-[2.65rem] rounded-xl border px-2 py-2 text-center ${
                      n === target
                        ? 'border-coral/50 bg-coral/10'
                        : 'border-line bg-canvas'
                    }`}
                    style={{ animationDelay: `${i * 45}ms` }}
                  >
                    <div className="text-[10px] text-muted">i={i}</div>
                    <div className="font-semibold">{n}</div>
                  </div>
                ))}
                {array.length === 0 ? (
                  <p className="text-sm text-muted">Empty array edge case</p>
                ) : null}
              </div>

              <div className="mt-5 rounded-2xl border border-line bg-butter/60 p-4 text-sm text-muted">
                <p className="font-semibold text-ink">Tutor</p>
                <p className="mt-1">
                  Share how you would locate {target} — I&apos;ll guide with questions and progressive
                  hints, not the full answer.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* STORY BANDS */}
        <section className="relative mt-24 space-y-20 md:mt-32 md:space-y-28">
          <Reveal>
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coral">
                  Concept Space
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold md:text-4xl">
                  Learn the idea before you chase the answer.
                </h2>
                <p className="mt-3 max-w-md text-muted">
                  One Concept Card — Binary Search — with practice instances that stay inside the
                  official scope.
                </p>
              </div>
              <div className="relative">
                <div className="surface relative z-10 rounded-3xl p-6">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-pink/50 text-blue">
                      <Binary className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="font-display text-lg font-semibold">Binary Search</p>
                      <p className="text-sm text-muted">Sorted arrays · boundary tracing</p>
                    </div>
                  </div>
                  <ul className="mt-5 space-y-2 text-sm text-muted">
                    <li className="rounded-xl bg-butter/70 px-3 py-2">Sorted ascending · 0-based indexes</li>
                    <li className="rounded-xl bg-canvas px-3 py-2 font-mono text-blue">
                      mid = floor((low + high) / 2)
                    </li>
                    <li className="rounded-xl bg-pink/30 px-3 py-2">Discard half the range each step</li>
                  </ul>
                </div>
                <div className="float-mid absolute -right-3 -top-4 z-20 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold shadow-md">
                  Concept notes
                </div>
                <div
                  className="float-slow absolute -bottom-3 -left-2 z-0 h-full w-full rounded-3xl bg-blue/10"
                  aria-hidden
                />
              </div>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div className="order-2 lg:order-1">
                <div className="surface space-y-3 rounded-3xl p-5 md:p-6">
                  <div className="ml-auto max-w-[85%] rounded-2xl bg-coral/15 px-4 py-3 text-sm">
                    I set low=0 and high=8, then look at the middle…
                  </div>
                  <div className="mr-auto max-w-[90%] rounded-2xl border border-line bg-canvas px-4 py-3 text-sm">
                    Nice start — using the formula, what mid index do you get, and what value sits
                    there?
                  </div>
                  <div className="flex items-center gap-1.5 pl-2 text-xs text-muted">
                    <span className="thinking-dot" />
                    <span className="thinking-dot" />
                    <span className="thinking-dot" />
                    <span className="ml-1">Preview of Socratic pacing</span>
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue">
                  Socratic AI Tutor
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold md:text-4xl">
                  Questions that unlock thinking.
                </h2>
                <p className="mt-3 max-w-md text-muted">
                  Progressive hints. One clarification. Real Gemini when live — never an answer dump.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium">
                  <Brain className="h-3.5 w-3.5 text-coral" aria-hidden />
                  Teach, don&apos;t tell
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="grid items-start gap-10 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-coral">
                  Visual Learning
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold md:text-4xl">
                  See the search space breathe.
                </h2>
                <p className="mt-3 max-w-md text-muted">
                  The signature array becomes expressive after you earn the solution — never spoiling
                  mid-run.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {array.map((n, i) => (
                    <div
                      key={i}
                      className={`cell-enter min-w-[2.5rem] rounded-xl border px-2 py-2 text-center ${
                        n === target
                          ? 'border-coral/40 bg-coral/10'
                          : 'border-line bg-surface'
                      }`}
                      style={{ animationDelay: `${80 + i * 40}ms` }}
                    >
                      <div className="text-[9px] text-muted">{i}</div>
                      <div className="text-sm font-semibold">{n}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted">
                  Preview only — live L/M/H pointers appear after reveal in the tutor workspace.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue">
                  Learning Insights
                </p>
                <h2 className="font-display mt-2 text-3xl font-semibold md:text-4xl">
                  Evidence, not vanity metrics.
                </h2>
                <p className="mt-3 max-w-md text-muted">
                  Official labels and criterion trackers from your real run — no fabricated dashboards.
                </p>
                <div className="surface mt-6 space-y-3 rounded-3xl p-5">
                  {[
                    { label: 'Initial bounds', pct: 100 },
                    { label: 'Middle sequence', pct: 66 },
                    { label: 'Boundary updates', pct: 40 },
                  ].map((row, i) => (
                    <div key={row.label} style={{ animationDelay: `${i * 80}ms` }}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium">{row.label}</span>
                        <span className="text-muted">Preview</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-butter">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-coral to-blue transition-[width] duration-700"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="pt-1 text-[11px] text-muted">
                    Illustrative preview · live bars use your session evidence
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-butter px-2.5 py-1 font-medium">
                    <Lightbulb className="h-3 w-3 text-coral" aria-hidden /> Progressive hints
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-pink/40 px-2.5 py-1 font-medium">
                    <Sparkles className="h-3 w-3 text-blue" aria-hidden /> Evidence labels
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
    </div>
  );
}
