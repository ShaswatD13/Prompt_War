import { ArrowRight, Binary } from 'lucide-react';
import { AppHeader, type NavKey } from './AppHeader';

interface Props {
  onStart: () => void;
  onNavigate: (key: NavKey) => void;
  loading: boolean;
  aiConfigured: boolean | null;
}

export function ConceptSpace({ onStart, onNavigate, loading, aiConfigured }: Props) {
  return (
    <div className="min-h-screen">
      <AppHeader
        active="learning"
        onNavigate={onNavigate}
        onStart={onStart}
        startLabel="Start practice"
        startDisabled={loading}
        aiConfigured={aiConfigured}
      />

      <main className="mx-auto max-w-5xl px-4 py-10 md:px-6 md:py-14">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet">Concept Space</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight md:text-4xl">
          My Learning
        </h1>
        <p className="mt-2 max-w-2xl text-muted">
          One module from the official Concept Card. No extra topics — just Binary Search, taught
          Socratically.
        </p>

        <article className="surface mt-8 rounded-3xl p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex gap-4">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender text-violet">
                <Binary className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold">Binary Search</h2>
                <p className="mt-1 text-muted">
                  Learn how to locate an element efficiently in a sorted array.
                </p>
              </div>
            </div>
            <button type="button" className="btn-primary" onClick={onStart} disabled={loading}>
              {loading ? 'Starting…' : 'Start practice'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium">Learning objective</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Explain how Binary Search works on a sorted array, trace changes to search boundaries,
                and identify the position of a target element.
              </p>
              <h3 className="mt-6 text-sm font-medium">Practice problem</h3>
              <p className="mt-2 font-mono text-sm">
                Array: [3, 8, 12, 17, 23, 31, 38, 42, 56]
              </p>
              <p className="mt-1 font-mono text-sm">Target: 31</p>
            </div>
            <div className="rounded-2xl border border-line bg-canvas p-5">
              <h3 className="text-sm font-medium">Concept notes</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                <li>• Sorted ascending input; 0-based indexing.</li>
                <li>• mid = floor((low + high) / 2)</li>
                <li>• Discard half the range each comparison.</li>
                <li>• Time O(log n) · Space O(1) iterative.</li>
              </ul>
              <p className="mt-4 text-xs text-muted">
                Formula and complexity come only from the supplied Concept Card.
              </p>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
