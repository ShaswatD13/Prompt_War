import { Activity, BookOpen, Brain, Code2, Dumbbell, Home, LineChart } from 'lucide-react';

export type NavKey = 'home' | 'learning' | 'tutor' | 'insights' | 'arena' | 'codelab';

interface Props {
  active: NavKey;
  onNavigate: (key: NavKey) => void;
  onStart?: () => void;
  startLabel?: string;
  startDisabled?: boolean;
  aiConfigured?: boolean | null;
  aiReady?: boolean | null;
  showStart?: boolean;
  showArena?: boolean;
}

const links: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'learning', label: 'My Learning', icon: BookOpen },
  { key: 'tutor', label: 'AI Tutor', icon: Brain },
  { key: 'codelab', label: 'CodeLab', icon: Code2 },
  { key: 'insights', label: 'Learning Insights', icon: LineChart },
  { key: 'arena', label: 'Practice Arena', icon: Dumbbell },
];

export function AppHeader({
  active,
  onNavigate,
  onStart,
  startLabel = 'Start Learning',
  startDisabled,
  aiConfigured,
  aiReady,
  showStart = true,
  showArena = true,
}: Props) {
  const live = aiReady ?? aiConfigured;
  const navLinks = links.filter((l) => l.key !== 'arena' || showArena);

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <button
          type="button"
          className="flex items-center gap-2 text-left"
          onClick={() => onNavigate('home')}
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-sm font-bold text-white shadow-[0_6px_14px_rgba(255,107,74,0.35)]">
            M
          </span>
          <span>
            <span className="font-display block text-sm font-semibold tracking-tight">
              MindMate AI
            </span>
            <span className="block text-xs text-muted">Learn by thinking. Not by memorising.</span>
          </span>
        </button>

        <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
          {navLinks.map(({ key, label, icon: Icon }) => {
            const isActive = active === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-colors duration-200 ${
                  isActive
                    ? 'bg-butter font-semibold text-ink'
                    : 'text-muted hover:bg-surface hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {label}
                {isActive ? (
                  <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-coral" />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {aiConfigured !== undefined ? (
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted sm:inline-flex">
              <Activity
                className={`h-3.5 w-3.5 ${live ? 'text-blue' : 'text-warning'}`}
                aria-hidden
              />
              {aiConfigured === null
                ? 'Checking AI…'
                : live
                  ? 'Gemini live'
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
