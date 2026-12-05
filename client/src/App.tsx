import { useCallback, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { Landing } from './components/Landing';
import { ProblemPanel } from './components/ProblemPanel';
import { TutorChat } from './components/TutorChat';
import { LearningReportView } from './components/LearningReport';
import { GuardrailLog } from './components/GuardrailLog';
import { JudgeTestLab } from './components/JudgeTestLab';
import {
  createSession,
  getHealth,
  revealSolution,
  sendMessage,
  startNewRun,
} from './services/api';
import type { PublicSession } from './types';

type Screen = 'landing' | 'workspace';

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

  if (screen === 'landing') {
    return (
      <>
        <Landing onStart={begin} loading={busy} />
        {error ? (
          <p className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-rose-400/40 bg-rose-950/90 px-4 py-2 text-sm">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  if (!session) return null;

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-6 md:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold">
            MindMate <span className="text-violet">AI</span>
          </p>
          <p className="text-sm text-muted">Learn by thinking, not memorizing.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs text-muted">
          <Activity className="h-3.5 w-3.5 text-cyan" aria-hidden />
          {aiConfigured === null
            ? 'Checking AI…'
            : aiConfigured
              ? 'Gemini ready'
              : 'Fallback mode (set GEMINI_API_KEY)'}
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <ProblemPanel session={session} vizStep={vizStep} onVizStep={setVizStep} />
        <div className="space-y-4">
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
          {session.runCompleted && session.report ? (
            <LearningReportView
              report={session.report}
              solution={session.solution}
              onNewRun={reset}
              busy={busy}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
