import { ArrowRight, Brain, Eye, Lightbulb, Sparkles } from 'lucide-react';
import { AppHeader, type NavKey } from './AppHeader';

interface Props {
  onStart: () => void;
  onExplore: () => void;
  onNavigate: (key: NavKey) => void;
  loading: boolean;
  aiConfigured: boolean | null;
}

export function Landing({ onStart, onExplore, onNavigate, loading, aiConfigured }: Props) {
  return (
    <div className="min-h-screen">
      <AppHeader
        active="home"
        onNavigate={onNavigate}
        onStart={onStart}
        startDisabled={loading}
        aiConfigured={aiConfigured}
      />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 md:px-6 md:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="chip">Socratic AI learning companion</span>
            <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-ink md:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
              Understand more.
              <br />
              Memorise less.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted md:text-lg">
              Meet your AI learning companion. Explore concepts, think through problems, and discover
              answers with intelligent guidance — never answer dumps.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={onStart} disabled={loading}>
                {loading ? 'Starting…' : 'Start Learning'}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" className="btn-secondary" onClick={onExplore}>
                Explore how it works
              </button>
            </div>
          </div>

          <div className="surface relative overflow-hidden rounded-3xl p-5 md:p-6">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet">Workspace preview</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold">
              Binary Search practice
            </h2>
            <p className="mt-1 text-sm text-muted">Array · target 31 · guided reasoning</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[3, 8, 12, 17, 23, 31, 38, 42, 56].map((n, i) => (
                <div
                  key={i}
                  className={`min-w-[2.75rem] rounded-xl border px-2 py-2 text-center ${
                    i === 4
                      ? 'border-violet/40 bg-lavender'
                      : 'border-line bg-canvas'
                  }`}
                >
                  <div className="text-[10px] text-muted">i={i}</div>
                  <div className="font-semibold">{n}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-2xl border border-line bg-canvas p-4 text-sm text-muted">
              <p className="font-medium text-ink">Tutor</p>
              <p className="mt-1">
                Share how you would locate 31 — I&apos;ll guide with questions and progressive hints,
                not the full answer.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16 md:mt-24">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold">How MindMate works</h2>
          <p className="mt-2 max-w-2xl text-muted">
            One focused Binary Search Concept Card. Four steps from reasoning to insight.
          </p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Brain, title: 'Share reasoning', body: 'Explain your Binary Search steps in your own words.' },
              { icon: Lightbulb, title: 'Adaptive guidance', body: 'Get progressive hints that target your gap.' },
              { icon: Eye, title: 'Discover the answer', body: 'Earn the solution — or reveal it when ready.' },
              { icon: Sparkles, title: 'Learning report', body: 'See evidence, labels, and one next step.' },
            ].map(({ icon: Icon, title, body }) => (
              <li key={title} className="surface rounded-2xl p-5">
                <Icon className="h-5 w-5 text-violet" aria-hidden />
                <h3 className="mt-3 font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
