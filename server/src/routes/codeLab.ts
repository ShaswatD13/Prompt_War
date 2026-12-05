import { Router } from 'express';
import {
  getCodeLabProblem,
  listPublicProblems,
  toPublicProblem,
  type CodeLabLang,
} from '../data/codeLabProblems.js';
import { runCodeLabSuite, type RunSuiteResult } from '../services/codeLabRunner.js';
import { checkExecutionHealth } from '../services/codeExecution.js';
import { checkSyntax } from '../services/syntaxCheck.js';
import { allowRequest, clientKey } from '../services/codeLabRateLimit.js';
import {
  buildCodeCoachSystem,
  buildCodeCoachUser,
  type CoachLocale,
} from '../prompts/codeCoach.js';
import {
  coachWithGemini,
  fallbackCodeCoach,
  isAiConfigured,
  AiProviderError,
} from '../services/aiService.js';

const router = Router();

const LANGS: CodeLabLang[] = ['python', 'java', 'cpp'];

function isLang(v: unknown): v is CodeLabLang {
  return typeof v === 'string' && (LANGS as string[]).includes(v);
}

function isLocale(v: unknown): v is CoachLocale {
  return v === 'en' || v === 'hi' || v === 'hinglish';
}

router.get('/codelab/execution', async (_req, res) => {
  const health = await checkExecutionHealth();
  res.json({
    available: health.available,
    engine: health.engine,
    languages: health.languages,
    detail: health.detail,
    note: health.available
      ? `Run/Submit use an isolated ${health.engine} sandbox (not in-process with API keys).`
      : 'Execution unavailable — Run/Submit disabled. Editor and templates still work. Public Piston may be whitelist-only; local python3/g++ preferred.',
  });
});

router.get('/codelab/problems', (_req, res) => {
  res.json({ problems: listPublicProblems() });
});

router.get('/codelab/problems/:id', (req, res) => {
  const p = getCodeLabProblem(req.params.id);
  if (!p) return res.status(404).json({ error: 'Problem not found' });
  const pub = toPublicProblem(p);
  // Belt-and-suspenders: never include hiddenTests / references
  res.json(pub);
});

router.post('/codelab/syntax', async (req, res) => {
  const key = `syntax:${clientKey(req)}`;
  if (!allowRequest(key, 30, 60_000)) {
    return res.status(429).json({ error: 'Too many syntax checks — slow down.' });
  }
  try {
    const { language, code } = req.body || {};
    if (!isLang(language) || typeof code !== 'string') {
      return res.status(400).json({ error: 'language and code are required (python | java | cpp)' });
    }
    const result = await checkSyntax(language, code);
    return res.json(result);
  } catch (err) {
    const e = err as Error;
    return res.status(500).json({ error: e.message || 'Syntax check failed' });
  }
});

router.post('/codelab/run', async (req, res) => {
  const key = `run:${clientKey(req)}`;
  if (!allowRequest(key, 20, 60_000)) {
    return res.status(429).json({ error: 'Too many run requests — slow down.' });
  }
  try {
    // Ignore any client-provided passed / verdict spoof fields
    const { problemId, language, code } = req.body || {};
    if (typeof problemId !== 'string' || !isLang(language) || typeof code !== 'string') {
      return res.status(400).json({ error: 'problemId, language, and code are required' });
    }
    const result = await runCodeLabSuite({
      problemId,
      language,
      code,
      mode: 'sample',
    });
    return res.json(result);
  } catch (err) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Run failed' });
  }
});

router.post('/codelab/submit', async (req, res) => {
  const key = `submit:${clientKey(req)}`;
  if (!allowRequest(key, 10, 60_000)) {
    return res.status(429).json({ error: 'Too many submit requests — slow down.' });
  }
  try {
    const { problemId, language, code } = req.body || {};
    if (typeof problemId !== 'string' || !isLang(language) || typeof code !== 'string') {
      return res.status(400).json({ error: 'problemId, language, and code are required' });
    }
    const result = await runCodeLabSuite({
      problemId,
      language,
      code,
      mode: 'submit',
    });
    return res.json(result);
  } catch (err) {
    const e = err as Error & { status?: number };
    return res.status(e.status || 500).json({ error: e.message || 'Submit failed' });
  }
});

router.post('/codelab/coach', async (req, res) => {
  const key = `coach:${clientKey(req)}`;
  if (!allowRequest(key, 12, 60_000)) {
    return res.status(429).json({ error: 'Too many coach requests — slow down.' });
  }
  try {
    const {
      problemId,
      language,
      code,
      lastResult,
      locale,
      coachTurn,
      showSolution,
    } = req.body || {};
    if (typeof problemId !== 'string' || !isLang(language) || typeof code !== 'string') {
      return res.status(400).json({ error: 'problemId, language, and code are required' });
    }
    const problem = getCodeLabProblem(problemId);
    if (!problem) return res.status(404).json({ error: 'Problem not found' });

    const loc: CoachLocale = isLocale(locale) ? locale : 'en';
    const turn = typeof coachTurn === 'number' && coachTurn >= 0 ? coachTurn : 0;
    const attested =
      lastResult && typeof lastResult === 'object'
        ? (lastResult as RunSuiteResult)
        : null;

    const system = buildCodeCoachSystem(loc);
    const user = buildCodeCoachUser({
      problemTitle: problem.title,
      statement: problem.statement,
      language,
      code,
      lastResult: attested,
      coachTurn: turn,
      showSolution: Boolean(showSolution),
    });

    if (!isAiConfigured()) {
      return res.json({
        ...fallbackCodeCoach({ lastResultVerdict: attested?.verdict }),
        source: 'fallback',
      });
    }

    try {
      const reply = await coachWithGemini({ system, user });
      return res.json({ ...reply, source: 'gemini' });
    } catch (err) {
      const e = err as AiProviderError;
      return res.json({
        ...fallbackCodeCoach({ lastResultVerdict: attested?.verdict }),
        source: 'fallback',
        providerError: e.message?.slice(0, 160),
      });
    }
  } catch (err) {
    const e = err as Error;
    return res.status(500).json({ error: e.message || 'Coach failed' });
  }
});

export default router;
