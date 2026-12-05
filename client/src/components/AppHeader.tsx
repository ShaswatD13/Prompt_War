import { Activity, BookOpen, Brain, Home, LineChart } from 'lucide-react';

export type NavKey = 'home' | 'learning' | 'tutor' | 'insights';

interface Props {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  onStart?: () => void;
  startLabel?: string;
  startDisabled?: boolean;
  aiConfigured?: boolean | null;
  showStart?: boolean;
}

const links: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'learning', label: 'My Learning', icon: BookOpen },
  { key: 'tutor', label: 'AI Tutor', icon: Brain },
  { key: 'insights', label: 'Learning Insights', icon: LineChart },
];

export function AppHeader({
  active,
  onNavigate,
  onStart,
  startLabel = 'Start Learning',
  startDisabled,
  aiConfigured,
  showStart = true,
}: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <button
          type="button"
          className="flex items-center gap-2 text-left"
          onClick={() => onNavigate('home')}
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet text-sm font-semibold text-white">
            M
          </span>
          <span>
            <span className="block font-[family-name:var(--font-display)] text-sm font-semibold tracking-tight">
              MindMate AI
            </span>
            <span className="block text-xs text-muted">Learn by thinking. Not by memorising.</span>
          </span>
        </button>

        <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
          {links.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${
                active === key
                  ? 'bg-lavender text-violet font-medium'
                  : 'text-muted hover:bg-white hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {aiConfigured !== undefined ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted sm:inline-flex">
              <Activity className="h-3.5 w-3.5 text-cyan" aria-hidden />
              {aiConfigured === null
                ? 'Checking AI…'
                : aiConfigured
                  ? 'Gemini ready'
                  : 'Fallback mode'}
            </span>
          ) : null}
          {showStart && onStart ? (
            <button
              type="button"
              className="btn-primary text-sm"
              onClick={onStart}
              disabled={startDisabled}
            >
              {startLabel}
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
