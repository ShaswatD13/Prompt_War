import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Code2, Maximize2, Minimize2, Play, RotateCcw, Send } from 'lucide-react';
import { AppHeader, type NavKey } from './AppHeader';
import { CodeEditor } from './CodeEditor';
import { CodeLabResults } from './CodeLabResults';
import { CodeCoach } from './CodeCoach';
import {
  checkCodeLabSyntax,
  getCodeLabExecution,
  listCodeLabProblems,
  loadDraft,
  runCodeLab,
  saveDraft,
  submitCodeLab,
} from '../services/codeLabApi';
import type {
  CodeLabExecutionHealth,
  CodeLabLang,
  CodeLabProblem,
  CodeLabRunResult,
  TutorLanguage,
} from '../types';

interface Props {
  onNavigate: (key: NavKey) => void;
  aiConfigured: boolean | null;
  aiReady: boolean | null;
}

const LANGS: Array<{ id: CodeLabLang; label: string; monacoOk: boolean }> = [
  { id: 'python', label: 'Python 3', monacoOk: true },
  { id: 'java', label: 'Java', monacoOk: true },
  { id: 'cpp', label: 'C++', monacoOk: true },
];

export function CodeLab({ onNavigate, aiConfigured, aiReady }: Props) {
  const [problems, setProblems] = useState<CodeLabProblem[]>([]);
  const [problemId, setProblemId] = useState<string>('');
  const [language, setLanguage] = useState<CodeLabLang>('python');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<CodeLabRunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exec, setExec] = useState<CodeLabExecutionHealth | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [coachLocale, setCoachLocale] = useState<TutorLanguage>('en');
  const [syntaxMsg, setSyntaxMsg] = useState<string | null>(null);
  const [syntaxOk, setSyntaxOk] = useState<boolean | null>(null);

  const problem = useMemo(
    () => problems.find((p) => p.id === problemId) || problems[0],
    [problems, problemId],
  );

  const loadProblems = useCallback(async () => {
    setLoadError(null);
    try {
      const [list, health] = await Promise.all([
        listCodeLabProblems(),
        getCodeLabExecution(),
      ]);
      setProblems(list.problems);
      setExec(health);
      const first = list.problems[0];
      if (first) {
        setProblemId((prev) => prev || first.id);
        setCode((prev) =>
          prev
            ? prev
            : loadDraft(first.id, 'python', first.starters.python),
        );
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load CodeLab';
      setLoadError(
        /502|503|Failed to fetch|NetworkError/i.test(msg)
          ? `${msg} — API may be down. Start the server on :3010, then Retry.`
          : msg,
      );
    }
  }, []);

  useEffect(() => {
    void loadProblems();
  }, [loadProblems]);

  const switchLanguage = useCallback(
    (next: CodeLabLang) => {
      if (!problem) return;
      saveDraft(problem.id, language, code);
      const nextCode = loadDraft(problem.id, next, problem.starters[next]);
      setLanguage(next);
      setCode(nextCode);
      setResult(null);
    },
    [problem, language, code],
  );

  const switchProblem = useCallback(
    (id: string) => {
      const p = problems.find((x) => x.id === id);
      if (!p) return;
      if (problem) saveDraft(problem.id, language, code);
      setProblemId(id);
      setCode(loadDraft(id, language, p.starters[language]));
      setResult(null);
      setShowHints(false);
    },
    [problems, problem, language, code],
  );

  const onCodeChange = useCallback(
    (v: string) => {
      setCode(v);
      if (problem) saveDraft(problem.id, language, v);
    },
    [problem, language],
  );

  const resetCode = useCallback(() => {
    if (!problem) return;
    const starter = problem.starters[language];
    setCode(starter);
    saveDraft(problem.id, language, starter);
    setResult(null);
  }, [problem, language]);

  async function checkSyntaxOnly() {
    setBusy(true);
    setSyntaxMsg(null);
    setSyntaxOk(null);
    setLoadError(null);
    try {
      const out = await checkCodeLabSyntax({ language, code });
      setSyntaxOk(out.ok);
      setSyntaxMsg(
        out.ok
          ? out.message
          : `${out.message}${out.stderr ? `\n${out.stderr}` : ''}`,
      );
    } catch (e) {
      setSyntaxOk(false);
      setSyntaxMsg(e instanceof Error ? e.message : 'Syntax check failed');
    } finally {
      setBusy(false);
    }
  }

  async function run(mode: 'run' | 'submit') {
    if (!problem || !exec?.available) return;
    setBusy(true);
    setLoadError(null);
    try {
      const fn = mode === 'run' ? runCodeLab : submitCodeLab;
      const out = await fn({ problemId: problem.id, language, code });
      setResult(out);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Execution failed');
    } finally {
      setBusy(false);
    }
  }

  const executionBlocked = !exec?.available;

  return (
    <div className="min-h-screen pb-10">
      <AppHeader
        active="codelab"
        onNavigate={onNavigate}
        showStart={false}
        showArena
        aiConfigured={aiConfigured}
        aiReady={aiReady}
      />

      <div
        className={`mx-auto px-4 pt-4 md:px-6 ${
          fullscreen ? 'max-w-none' : 'max-w-7xl'
        }`}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-coral">
              CodeLab
            </p>
            <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
              Binary Search coding practice
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Write real code in Python, Java, or C++. Run sample tests and Submit against hidden
              cases via an isolated sandbox — separate from the Socratic 3/2/1 assessment.
            </p>
          </div>
          <label className="text-sm">
            <span className="mb-1 block text-xs text-muted">Problem</span>
            <select
              className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
              value={problem?.id || ''}
              onChange={(e) => switchProblem(e.target.value)}
            >
              {problems.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        {exec && !exec.available ? (
          <p
            className="mb-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-ink"
            role="status"
          >
            <strong>Execution unavailable.</strong>{' '}
            {exec.detail || exec.note || 'Sandbox offline.'} You can still edit code and templates —
            Run/Submit stay disabled so we never fake results.
          </p>
        ) : null}

        {loadError ? (
          <div className="mb-4 flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-coral">{loadError}</p>
            <button type="button" className="btn-secondary text-sm" onClick={() => void loadProblems()}>
              Retry
            </button>
          </div>
        ) : null}

        {!problem && !loadError ? (
          <p className="text-sm text-muted">Loading problems…</p>
        ) : !problem ? null : (
          <div
            className={`grid gap-4 ${
              fullscreen
                ? 'lg:grid-cols-1'
                : 'lg:grid-cols-[minmax(280px,0.95fr)_minmax(0,1.25fr)]'
            }`}
          >
            {!fullscreen ? (
              <aside className="surface max-h-[calc(100vh-8rem)] space-y-4 overflow-y-auto rounded-2xl p-5">
                <div>
                  <span className="rounded-full border border-line bg-canvas px-2 py-0.5 text-[10px] font-semibold uppercase text-muted">
                    {problem.difficulty}
                  </span>
                  <h2 className="font-display mt-2 text-xl font-semibold">{problem.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{problem.learningObjective}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Description</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                    {problem.statement}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Input / Output</h3>
                  <p className="mt-1 text-sm text-muted">{problem.inputSpec}</p>
                  <p className="mt-1 text-sm text-muted">{problem.outputSpec}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Constraints</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                    {problem.constraints.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Examples</h3>
                  <ul className="mt-2 space-y-2">
                    {problem.examples.map((ex) => (
                      <li
                        key={ex.input}
                        className="rounded-xl border border-line bg-butter/40 px-3 py-2 font-mono text-xs"
                      >
                        <div>Input: {ex.input}</div>
                        <div>Output: {ex.output}</div>
                        {ex.explanation ? (
                          <div className="mt-1 font-sans text-muted">{ex.explanation}</div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Sample tests</h3>
                  <ul className="mt-2 space-y-1 font-mono text-xs text-muted">
                    {problem.sampleTests.map((t) => (
                      <li key={t.id}>
                        {t.id}: arr={JSON.stringify(t.arr)} target={t.target} → {t.expected}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <button
                    type="button"
                    className="text-xs font-semibold text-blue"
                    onClick={() => setShowHints((h) => !h)}
                  >
                    {showHints ? 'Hide hints' : 'Optional hints'}
                  </button>
                  {showHints ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                      {problem.hints.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </aside>
            ) : null}

            <div className="space-y-4">
              <div className="surface rounded-2xl p-4 md:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {LANGS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => switchLanguage(l.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          language === l.id
                            ? 'border-coral bg-coral/15 text-coral'
                            : 'border-line bg-canvas text-muted'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-secondary text-sm"
                      onClick={() => setFullscreen((f) => !f)}
                    >
                      {fullscreen ? (
                        <Minimize2 className="h-4 w-4" aria-hidden />
                      ) : (
                        <Maximize2 className="h-4 w-4" aria-hidden />
                      )}
                      {fullscreen ? 'Exit full' : 'Fullscreen'}
                    </button>
                    <button type="button" className="btn-secondary text-sm" onClick={resetCode}>
                      <RotateCcw className="h-4 w-4" aria-hidden />
                      Reset
                    </button>
                    <button
                      type="button"
                      className="btn-secondary text-sm"
                      disabled={busy}
                      onClick={() => void checkSyntaxOnly()}
                      title="Compile/parse only — no test cases"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                      Check Syntax
                    </button>
                    <button
                      type="button"
                      className="btn-secondary text-sm"
                      disabled={busy || executionBlocked}
                      onClick={() => void run('run')}
                    >
                      <Play className="h-4 w-4" aria-hidden />
                      Run Code
                    </button>
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      disabled={busy || executionBlocked}
                      onClick={() => void run('submit')}
                    >
                      <Send className="h-4 w-4" aria-hidden />
                      Submit
                    </button>
                  </div>
                </div>

                <p className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted">
                  <Code2 className="h-3.5 w-3.5 text-coral" aria-hidden />
                  Editable editor · drafts saved per language · not the tutor assessment
                </p>

                <div className="mb-3 rounded-xl border border-line bg-butter/50 px-3 py-2">
                  <p className="text-xs font-semibold text-ink">
                    How Run works
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    You do <strong>not</strong> type inputs by hand. Click <strong>Run Code</strong> —
                    the server feeds each <strong>Sample test</strong> (arr + target from the left
                    panel) into your function via stdin and shows output below. Use{' '}
                    <strong>Submit</strong> for hidden tests too.
                  </p>
                  {problem.sampleTests.length ? (
                    <ul className="mt-2 space-y-1 font-mono text-[11px] text-ink">
                      {problem.sampleTests.map((t) => (
                        <li key={t.id}>
                          {t.id}: input arr={JSON.stringify(t.arr)} target={t.target} → expect{' '}
                          {t.expected}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {exec?.detail ? (
                    <p className="mt-2 text-[11px] text-muted">Engine: {exec.detail}</p>
                  ) : null}
                </div>

                <CodeEditor
                  language={language}
                  value={code}
                  onChange={(v) => {
                    onCodeChange(v);
                    setSyntaxMsg(null);
                    setSyntaxOk(null);
                  }}
                  height={fullscreen ? '70vh' : '420px'}
                />

                {syntaxMsg ? (
                  <pre
                    className={`mt-3 max-h-40 overflow-auto rounded-xl border px-3 py-2 font-mono text-xs whitespace-pre-wrap ${
                      syntaxOk
                        ? 'border-success/30 bg-success/10 text-ink'
                        : 'border-coral/30 bg-coral/10 text-ink'
                    }`}
                    role="status"
                  >
                    {syntaxMsg}
                  </pre>
                ) : null}
              </div>

              <div className="surface rounded-2xl p-4 md:p-5">
                <h3 className="text-sm font-semibold">Test results &amp; console (output)</h3>
                <p className="mt-1 text-xs text-muted">
                  After Run/Submit, each case shows expected vs got (or stderr). This is the output
                  panel — not the explanation-only Code Mode tab in the AI Tutor workspace.
                </p>
                <div className="mt-3">
                  <CodeLabResults result={result} busy={busy} />
                </div>
              </div>

              <CodeCoach
                problemId={problem.id}
                language={language}
                code={code}
                lastResult={result}
                locale={coachLocale}
                onLocale={setCoachLocale}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
