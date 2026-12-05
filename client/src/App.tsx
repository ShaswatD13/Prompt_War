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
  revealSolution,
  sendMessage,
  startNewRun,
} from './services/api';
import type { PublicSession } from './types';

type Screen = 'landing' | 'concept' | 'workspace';

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [session, setSession] = useState<PublicSession | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [vizStep, setVizStep] = useState(0);

  useEffect(() => {
    getHealth()
      .then((h) => setAiConfigured(h.aiConfigured))
      .catch(() => setAiConfigured(null));
  }, []);

  const begin = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const s = await createSession();
      setSession(s);
      setDraft('');
      setVizStep(0);
      setScreen('workspace');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to start session');
    } finally {
      setBusy(false);
    }
  }, []);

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
    } catch (e) {
      setDraft(preserved);
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }, [session, draft]);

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

  const reset = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const next = await startNewRun(session.sessionId);
      setSession(next);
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
        else void begin();
        return;
      }
      if (key === 'insights') {
        if (session?.runCompleted) setScreen('workspace');
        else if (session) setScreen('workspace');
        else setScreen('concept');
      }
    },
    [session, begin],
  );

  if (screen === 'landing') {
    return (
      <>
        <Landing
          onStart={begin}
          onExplore={() => setScreen('concept')}
          onNavigate={onNavigate}
          loading={busy}
          aiConfigured={aiConfigured}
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
          onStart={begin}
          onNavigate={onNavigate}
          loading={busy}
          aiConfigured={aiConfigured}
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
        onStart={reset}
        startLabel="Start New Run"
        startDisabled={busy || !session.runCompleted}
        showStart={session.runCompleted}
        aiConfigured={aiConfigured}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6">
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
                onNewRun={reset}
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
