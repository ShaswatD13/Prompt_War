import { useCallback, useEffect, useState } from 'react';
import { Landing } from './components/Landing';
import { ConceptSpace } from './components/ConceptSpace';
import { ProblemPanel } from './components/ProblemPanel';
import { ProblemCanvas } from './components/ProblemCanvas';
import { TutorChat } from './components/TutorChat';
import { LearningReportView } from './components/LearningReport';
import { GuardrailLog } from './components/GuardrailLog';
import { JudgeTestLab } from './components/JudgeTestLab';
import { VisualTutor } from './components/VisualTutor';
import { CodeMode } from './components/CodeMode';
import { CodeLab } from './components/CodeLab';
import { PracticeArena } from './components/PracticeArena';
import { LearningPath } from './components/LearningPath';
import { AppHeader, type NavKey } from './components/AppHeader';
import {
  createSession,
  getHealth,
  getPracticeCatalog,
  revealSolution,
  sendMessage,
  startNewRun,
  updatePreferences,
} from './services/api';
import type { PracticeId, PracticeInfo, PracticeListItem, PublicSession, TutorLanguage } from './types';
import {
  practiceArenaUnlocked,
  visualTutorUnlocked,
  type JourneyStep,
} from './lib/learningGates';

type Screen = 'landing' | 'concept' | 'workspace' | 'arena' | 'codelab';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [session, setSession] = useState<PublicSession | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [vizStep, setVizStep] = useState(0);
  const [practice, setPractice] = useState<PracticeInfo | null>(null);
  const [practices, setPractices] = useState<PracticeListItem[]>([]);
  const [workspaceTab, setWorkspaceTab] = useState<'canvas' | 'code'>('canvas');
  const [confirmPassed, setConfirmPassed] = useState(false);
  /** When true, open Arena on Practice phase (direct jump). */
  const [arenaPreferPractice, setArenaPreferPractice] = useState(false);

  useEffect(() => {
    getHealth()
      .then((h) => {
        setAiConfigured(h.aiConfigured);
        setAiReady(h.aiReady ?? h.aiConfigured);
      })
      .catch(() => {
        setAiConfigured(null);
        setAiReady(null);
      });
    getPracticeCatalog()
      .then((c) => {
        setPractices(c.practices);
        setPractice(c.default);
      })
      .catch(() => undefined);
  }, []);

  const refreshHealth = useCallback(() => {
    getHealth()
      .then((h) => {
        setAiConfigured(h.aiConfigured);
        setAiReady(h.aiReady ?? h.aiConfigured);
      })
      .catch(() => undefined);
  }, []);

  const begin = useCallback(async (practiceId: PracticeId = 'primary') => {
    setBusy(true);
    setError(null);
    try {
      const s = await createSession(practiceId);
      setSession(s);
      setPractice(s.practice);
      setDraft('');
      setVizStep(0);
      setWorkspaceTab('canvas');
      setConfirmPassed(false);
      setScreen('workspace');
      refreshHealth();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start session');
    } finally {
      setBusy(false);
    }
  }, [refreshHealth]);

  const submit = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    setError(null);
    const preserved = draft;
    try {
      const next = await sendMessage(session.sessionId, draft, crypto.randomUUID());
      setSession(next);
      setDraft('');
      if (next.solutionRevealed) setVizStep((next.solution?.iterations.length || 1) - 1);
      refreshHealth();
    } catch (e) {
      setDraft(preserved);
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }, [session, draft, refreshHealth]);

  const reveal = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const next = await revealSolution(session.sessionId);
      setSession(next);
      setVizStep((next.solution?.iterations.length || 1) - 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reveal failed');
    } finally {
      setBusy(false);
    }
  }, [session]);

  const reset = useCallback(async (practiceId?: PracticeId) => {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const next = await startNewRun(
        session.sessionId,
        practiceId || session.practice.practiceId,
      );
      setSession(next);
      setPractice(next.practice);
      setDraft('');
      setVizStep(0);
      setWorkspaceTab('canvas');
      setConfirmPassed(false);
      setScreen('workspace');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start new run');
    } finally {
      setBusy(false);
    }
  }, [session]);

  const changeLanguage = useCallback(
    async (language: TutorLanguage) => {
      if (!session || session.language === language) return;
      setBusy(true);
      setError(null);
      try {
        const next = await updatePreferences(session.sessionId, language);
        setSession(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not update language');
      } finally {
        setBusy(false);
      }
    },
    [session],
  );

  const openArena = useCallback((preferPractice = false) => {
    setArenaPreferPractice(preferPractice);
    setScreen('arena');
  }, []);

  const onJourneySelect = useCallback(
    (step: JourneyStep) => {
      if (step === 'understand') {
        setScreen('concept');
        return;
      }
      if (step === 'tutor') {
        if (session) setScreen('workspace');
        else void begin('primary');
        return;
      }
      if (step === 'visual') {
        if (session) {
          setScreen('workspace');
          window.setTimeout(() => {
            document
              .querySelector('[aria-label="Visual Tutor"], [aria-label="Visual Tutor locked"]')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 50);
        }
        return;
      }
      if (step === 'confirm') {
        openArena(false);
        return;
      }
      if (step === 'practice') {
        openArena(true);
      }
    },
    [session, begin, openArena],
  );

  const onNavigate = useCallback(
    (key: NavKey) => {
      if (key === 'home') {
        setScreen('landing');
        return;
      }
      if (key === 'learning') {
        setScreen('concept');
        return;
      }
      if (key === 'tutor') {
        if (session) setScreen('workspace');
        else void begin('primary');
        return;
      }
      if (key === 'insights') {
        if (session) setScreen('workspace');
        else setScreen('concept');
        return;
      }
      if (key === 'arena') {
        openArena(true);
        return;
      }
      if (key === 'codelab') {
        setScreen('codelab');
      }
    },
    [session, begin, openArena],
  );

  if (screen === 'codelab') {
    return (
      <CodeLab
        onNavigate={onNavigate}
        aiConfigured={aiConfigured}
        aiReady={aiReady}
      />
    );
  }

  if (screen === 'landing') {
    return (
      <>
        <Landing
          onStart={() => void begin('primary')}
          onExplore={() => setScreen('concept')}
          onNavigate={onNavigate}
          loading={busy}
          aiConfigured={aiConfigured}
          aiReady={aiReady}
          practice={practice}
        />
        {error ? (
          <p className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm text-rose-800 shadow-lg">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  if (screen === 'concept') {
    return (
      <>
        <ConceptSpace
          onStart={(id) => {
            if (session && (!id || id === session.practice.practiceId)) {
              setScreen('workspace');
              return;
            }
            void begin(id || 'primary');
          }}
          onNavigate={onNavigate}
          onJourneySelect={onJourneySelect}
          loading={busy}
          aiConfigured={aiConfigured}
          aiReady={aiReady}
          practice={practice}
          practices={practices}
          sessionStarted={Boolean(session)}
          runCompleted={Boolean(session?.runCompleted)}
          solutionRevealed={Boolean(session?.solutionRevealed)}
          confirmPassed={confirmPassed}
        />
        {error ? (
          <p className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm text-rose-800 shadow-lg">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  const journeyCtx = {
    screen,
    runCompleted: Boolean(session?.runCompleted),
    solutionRevealed: Boolean(session?.solutionRevealed),
    confirmPassed,
  };
  const arenaUnlocked = practiceArenaUnlocked(session?.runCompleted);
  const arenaInitialPhase =
    arenaPreferPractice || confirmPassed ? ('practice' as const) : ('confirm' as const);

  if (screen === 'arena') {
    return (
      <div className="min-h-screen pb-10">
        <AppHeader
          active="arena"
          onNavigate={onNavigate}
          onStart={() => {
            if (!session) void begin('primary');
            else if (session.runCompleted) void reset();
            else setScreen('workspace');
          }}
          startLabel={
            !session
              ? 'Start AI Tutor'
              : session.runCompleted
                ? 'Start New Run'
                : 'Resume Tutor'
          }
          startDisabled={busy}
          showStart
          showArena
          aiConfigured={aiConfigured}
          aiReady={aiReady}
        />
        <div className="mx-auto max-w-3xl space-y-4 px-4 pt-6 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LearningPath ctx={journeyCtx} onSelect={onJourneySelect} className="flex-1" />
            <button
              type="button"
              className="btn-primary text-sm"
              onClick={() => openArena(true)}
            >
              Jump to Practice
            </button>
          </div>
          <PracticeArena
            key={`arena-${arenaInitialPhase}-${confirmPassed}`}
            unlocked={arenaUnlocked}
            onConfirmPassedChange={setConfirmPassed}
            initialPhase={arenaInitialPhase}
            seedConfirmPassed={confirmPassed}
          />
          <button
            type="button"
            className="btn-secondary text-sm"
            onClick={() => setScreen(session ? 'workspace' : 'concept')}
          >
            {session ? 'Back to workspace' : 'Back to My Learning'}
          </button>
        </div>
      </div>
    );
  }

  if (!session) return null;

  const visualUnlocked = visualTutorUnlocked(
    session.solutionRevealed,
    session.runCompleted,
  );

  const headerActive: NavKey = session.runCompleted ? 'insights' : 'tutor';

  return (
    <div className="min-h-screen pb-10">
      <AppHeader
        active={headerActive}
        onNavigate={onNavigate}
        onStart={() => void reset()}
        startLabel="Start New Run"
        startDisabled={busy || !session.runCompleted}
        showStart={session.runCompleted}
        showArena
        aiConfigured={aiConfigured}
        aiReady={aiReady}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <LearningPath ctx={journeyCtx} onSelect={onJourneySelect} className="min-w-0 flex-1" />
          <button
            type="button"
            className="btn-primary shrink-0 text-sm"
            onClick={() => openArena(true)}
          >
            Practice Arena
          </button>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted self-center">Jump ahead:</span>
          <button
            type="button"
            className="lift rounded-lg border border-pink/30 bg-pink/10 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-pink/20"
            onClick={() => openArena(false)}
          >
            Confirm concepts
          </button>
          <button
            type="button"
            className="lift rounded-lg border border-coral/30 bg-coral/10 px-3 py-1.5 text-xs font-semibold text-coral hover:bg-coral/15"
            onClick={() => openArena(true)}
          >
            Practice drills
          </button>
          {session.runCompleted ? (
            <>
              <span className="mx-1 text-muted">·</span>
              <span className="text-xs text-muted self-center">Another instance:</span>
              {practices.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="lift rounded-lg border border-line bg-surface px-3 py-1.5 text-xs hover:bg-butter disabled:opacity-50"
                  disabled={busy}
                  onClick={() => void reset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </>
          ) : null}
        </div>

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <div className="order-2 lg:order-1">
            <ProblemPanel session={session} vizStep={vizStep} onVizStep={setVizStep} compact />
          </div>

          <div className="order-1 space-y-4 lg:order-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  workspaceTab === 'canvas'
                    ? 'border-coral bg-coral/15 text-coral'
                    : 'border-line bg-canvas text-muted'
                }`}
                onClick={() => setWorkspaceTab('canvas')}
              >
                Problem canvas
              </button>
              <button
                type="button"
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  workspaceTab === 'code'
                    ? 'border-blue bg-blue/10 text-blue'
                    : 'border-line bg-canvas text-muted'
                }`}
                onClick={() => setWorkspaceTab('code')}
              >
                Code Mode
              </button>
            </div>

            {workspaceTab === 'canvas' ? (
              <ProblemCanvas session={session} vizStep={vizStep} onVizStep={setVizStep} />
            ) : (
              <CodeMode
                revealed={session.solutionRevealed}
                onOpenCodeLab={() => setScreen('codelab')}
              />
            )}

            <VisualTutor
              array={session.practice.array}
              target={session.practice.target}
              solution={session.solution}
              unlocked={visualUnlocked}
            />

            {session.runCompleted && session.report ? (
              <LearningReportView
                report={session.report}
                solution={session.solution}
                onNewRun={() => void reset()}
                busy={busy}
              />
            ) : null}

            <PracticeArena
              key={`ws-arena-${confirmPassed}`}
              unlocked={arenaUnlocked}
              onConfirmPassedChange={setConfirmPassed}
              initialPhase={confirmPassed ? 'practice' : 'confirm'}
              seedConfirmPassed={confirmPassed}
            />
          </div>

          <div className="order-3 space-y-4">
            <TutorChat
              session={session}
              draft={draft}
              onDraft={setDraft}
              onSubmit={submit}
              onReveal={reveal}
              onLanguage={(lang) => void changeLanguage(lang)}
              busy={busy}
              error={error}
            />
            <JudgeTestLab onPrefill={setDraft} disabled={busy || session.runCompleted} />
            <GuardrailLog events={session.events} />
          </div>
        </div>
      </div>
    </div>
  );
}
