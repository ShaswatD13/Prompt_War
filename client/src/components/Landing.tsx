import { Brain, Lightbulb, Route, Sparkles } from 'lucide-react';

interface Props {
  onStart: () => void;
  loading: boolean;
}

export function Landing({ onStart, loading }: Props) {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <div className="glass rounded-3xl p-8 md:p-12 shadow-2xl shadow-violet/10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet/40 bg-violet/10 px-3 py-1 text-sm text-cyan">
          <Sparkles className="h-4 w-4" aria-hidden />
          Socratic AI tutor
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight md:text-6xl">
          MindMate <span className="text-violet">AI</span>
        </h1>
        <p className="mt-3 text-xl text-cyan/90">Think deeper. Learn smarter.</p>
        <p className="mt-6 max-w-2xl text-muted leading-relaxed">
          Don&apos;t tell learners what to think. Help them discover how to think. MindMate evaluates
          your reasoning on Binary Search, asks precise questions, and gives progressive hints — never
          dumping the answer first.
        </p>

        <ol className="mt-8 grid gap-3 sm:grid-cols-2">
          {[
            { icon: Brain, text: 'Share your reasoning' },
            { icon: Lightbulb, text: 'Receive adaptive guidance' },
            { icon: Route, text: 'Discover the answer' },
            { icon: Sparkles, text: 'Understand your progress' },
          ].map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm"
            >
              <Icon className="h-4 w-4 text-violet" aria-hidden />
              {text}
            </li>
          ))}
        </ol>

        <button
          type="button"
          onClick={onStart}
          disabled={loading}
          className="mt-10 inline-flex items-center justify-center rounded-xl bg-violet px-6 py-3 font-medium text-white transition hover:bg-violet/90 disabled:opacity-60"
        >
          {loading ? 'Starting…' : 'Start Learning'}
        </button>
      </div>
    </div>
  );
}
