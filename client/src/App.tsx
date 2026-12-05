import { useCallback, useEffect, useState } from 'react';
import { Landing } from './components/Landing';
import { ConceptSpace } from './components/ConceptSpace';
import { ProblemPanel } from './components/ProblemPanel';
import { ProblemCanvas } from './components/ProblemCanvas';
import { TutorChat } from './components/TutorChat';
import { LearningReportView } from './components/LearningReport';
import { GuardrailLog } from './components/GuardrailLog';
import { JudgeTestLab } from './components/JudgeTestLab';
import { AppHeader, type NavKey } from './components/AppHeader';
import {
  createSession,
  getHealth,
  getPracticeCatalog,
  revealSolution,
  sendMessage,
  startNewRun,
} from './services/api';
import type { PracticeId, PracticeInfo, PracticeListItem, PublicSession } from './types';

type Screen = 'landing' | 'concept' | 'workspace';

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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start new run');
    } finally {
      setBusy(false);
    }
  }, [session]);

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
      }
    },
    [session, begin],
  );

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
          onStart={(id) => void begin(id || 'primary')}
          onNavigate={onNavigate}
          loading={busy}
          aiConfigured={aiConfigured}
          aiReady={aiReady}
          practice={practice}
          practices={practices}
        />
        {error ? (
          <p className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm text-rose-800 shadow-lg">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  if (!session) return null;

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
        aiConfigured={aiConfigured}
        aiReady={aiReady}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6">
        {session.runCompleted ? (
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="text-xs text-muted self-center">Continue with another instance:</span>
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
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
          <div className="order-2 lg:order-1">
            <ProblemPanel session={session} vizStep={vizStep} onVizStep={setVizStep} compact />
          </div>

          <div className="order-1 space-y-4 lg:order-2">
            <ProblemCanvas session={session} vizStep={vizStep} onVizStep={setVizStep} />
            {session.runCompleted && session.report ? (
              <LearningReportView
                report={session.report}
                solution={session.solution}
                onNewRun={() => void reset()}
                busy={busy}
              />
            ) : null}
          </div>

          <div className="order-3 space-y-4">
            <TutorChat
              session={session}
              draft={draft}
              onDraft={setDraft}
              onSubmit={submit}
              onReveal={reveal}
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
