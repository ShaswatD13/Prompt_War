import {
  getCodeLabProblem,
  type CodeLabLang,
  type CodeLabTestCase,
} from '../data/codeLabProblems.js';
import { buildStdin, toPistonLanguage, wrapLearnerCode } from './codeLabHarness.js';
import { checkExecutionHealth, executeCode } from './codeExecution.js';
import { executionEnabled, type PistonExecuteResult } from './pistonClient.js';

export type Verdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Execution Unavailable';

export interface CaseResult {
  id: string;
  hidden: boolean;
  passed: boolean;
  arr?: number[];
  target?: number;
  expected?: number;
  got?: string | null;
  stderr?: string;
  status: Verdict;
}

export interface RunSuiteResult {
  verdict: Verdict;
  passed: number;
  total: number;
  cases: CaseResult[];
  compileStderr?: string;
  engineDetail?: string;
}

const MAX_SOURCE = 32_000;
const CASE_TIMEOUT_MS = 4000;

type ExecuteFn = typeof executeCode;
type HealthFn = typeof checkExecutionHealth;

let executeFn: ExecuteFn = executeCode;
let healthFn: HealthFn = checkExecutionHealth;

/** Test helpers */
export function setExecuteFnForTests(fn: ExecuteFn | null) {
  executeFn = fn || executeCode;
}
export function setHealthFnForTests(fn: HealthFn | null) {
  healthFn = fn || checkExecutionHealth;
}

function parseStdoutInt(stdout: string): string {
  const line = stdout.trim().split(/\r?\n/).filter(Boolean).pop() ?? '';
  return line.trim();
}

function classifyExec(
  result: PistonExecuteResult,
): { status: Verdict; got: string | null; stderr: string } {
  const compileErr = result.compile?.stderr?.trim() || '';
  const compileCode = result.compile?.code;
  if (compileErr && compileCode !== 0 && compileCode !== null) {
    return { status: 'Compilation Error', got: null, stderr: compileErr.slice(0, 2000) };
  }
  if (result.compile?.signal === 'SIGKILL' || result.run?.signal === 'SIGKILL') {
    return { status: 'Time Limit Exceeded', got: null, stderr: 'Process killed (timeout)' };
  }
  const runCode = result.run?.code;
  const stderr = (result.run?.stderr || '').trim();
  if (runCode !== 0 && runCode !== null) {
    if (/time|timeout|SIGKILL|killed/i.test(stderr) || result.run?.signal) {
      return {
        status: 'Time Limit Exceeded',
        got: null,
        stderr: stderr.slice(0, 2000) || 'Time limit exceeded',
      };
    }
    return {
      status: 'Runtime Error',
      got: parseStdoutInt(result.run?.stdout || ''),
      stderr: stderr.slice(0, 2000) || `Exit code ${runCode}`,
    };
  }
  return {
    status: 'Accepted',
    got: parseStdoutInt(result.run?.stdout || ''),
    stderr: stderr.slice(0, 2000),
  };
}

function isUnavailableError(msg: string): boolean {
  return /401|403|whitelist|sandbox unavailable|Execution Unavailable|PISTON_URL/i.test(msg);
}

async function runOneCase(
  lang: CodeLabLang,
  code: string,
  tc: CodeLabTestCase,
  reveal: boolean,
): Promise<CaseResult> {
  const wrapped = wrapLearnerCode(lang, code);
  try {
    const execResult = await executeFn({
      language: toPistonLanguage(lang),
      files: wrapped.files,
      stdin: buildStdin(tc.arr, tc.target),
      runTimeoutMs: CASE_TIMEOUT_MS,
    });
    const classified = classifyExec(execResult);
    if (classified.status !== 'Accepted') {
      return {
        id: tc.id,
        hidden: Boolean(tc.hidden),
        passed: false,
        status: classified.status,
        stderr: classified.stderr,
        ...(reveal
          ? { arr: tc.arr, target: tc.target, expected: tc.expected, got: classified.got }
          : { got: null }),
      };
    }
    const gotNum = Number(classified.got);
    const passed = Number.isFinite(gotNum) && gotNum === tc.expected;
    return {
      id: tc.id,
      hidden: Boolean(tc.hidden),
      passed,
      status: passed ? 'Accepted' : 'Wrong Answer',
      stderr: classified.stderr || undefined,
      ...(reveal
        ? {
            arr: tc.arr,
            target: tc.target,
            expected: tc.expected,
            got: classified.got,
          }
        : passed
          ? {}
          : { got: null }),
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (isUnavailableError(msg)) {
      return {
        id: tc.id,
        hidden: Boolean(tc.hidden),
        passed: false,
        status: 'Execution Unavailable',
        stderr: msg.slice(0, 2000),
        ...(reveal ? { arr: tc.arr, target: tc.target, expected: tc.expected } : {}),
      };
    }
    if (/timeout|aborted|AbortError/i.test(msg)) {
      return {
        id: tc.id,
        hidden: Boolean(tc.hidden),
        passed: false,
        status: 'Time Limit Exceeded',
        stderr: msg,
        ...(reveal ? { arr: tc.arr, target: tc.target, expected: tc.expected } : {}),
      };
    }
    return {
      id: tc.id,
      hidden: Boolean(tc.hidden),
      passed: false,
      status: 'Runtime Error',
      stderr: msg.slice(0, 2000),
      ...(reveal ? { arr: tc.arr, target: tc.target, expected: tc.expected } : {}),
    };
  }
}

function aggregate(cases: CaseResult[]): RunSuiteResult {
  const passed = cases.filter((c) => c.passed).length;
  const total = cases.length;
  let verdict: Verdict = 'Accepted';
  for (const c of cases) {
    if (c.passed) continue;
    verdict = c.status;
    break;
  }
  if (passed === total && total > 0) verdict = 'Accepted';
  if (total === 0) verdict = 'Runtime Error';
  return { verdict, passed, total, cases };
}

export async function runCodeLabSuite(params: {
  problemId: string;
  language: CodeLabLang;
  code: string;
  mode: 'sample' | 'submit';
}): Promise<RunSuiteResult> {
  if (!executionEnabled()) {
    return {
      verdict: 'Execution Unavailable',
      passed: 0,
      total: 0,
      cases: [],
      engineDetail: 'CODELAB_EXECUTION=off',
    };
  }

  const code = params.code ?? '';
  if (!code.trim()) {
    throw Object.assign(new Error('Code is empty'), { status: 400 });
  }
  if (code.length > MAX_SOURCE) {
    throw Object.assign(new Error(`Code exceeds ${MAX_SOURCE} characters`), { status: 400 });
  }

  const problem = getCodeLabProblem(params.problemId);
  if (!problem) {
    throw Object.assign(new Error('Problem not found'), { status: 404 });
  }

  const health = await healthFn();
  if (!health.available) {
    return {
      verdict: 'Execution Unavailable',
      passed: 0,
      total: 0,
      cases: [],
      engineDetail: health.detail || 'Sandbox unavailable',
    };
  }

  // Language not supported by current engine
  const pistonLang = toPistonLanguage(params.language);
  const engLangs = health.languages || [];
  if (engLangs.length && !engLangs.includes(pistonLang) && !engLangs.includes(params.language)) {
    return {
      verdict: 'Execution Unavailable',
      passed: 0,
      total: 0,
      cases: [],
      engineDetail: `${params.language} is not available on this machine (${engLangs.join(', ') || 'none'}). Try Python.`,
    };
  }

  const tests =
    params.mode === 'sample'
      ? problem.sampleTests
      : [...problem.sampleTests, ...problem.hiddenTests];

  const cases: CaseResult[] = [];
  for (const tc of tests) {
    const reveal = !tc.hidden;
    const result = await runOneCase(params.language, code, tc, reveal);
    cases.push(result);
    if (!result.passed) {
      if (
        result.status === 'Compilation Error' ||
        result.status === 'Execution Unavailable'
      ) {
        break;
      }
    }
  }

  const out = aggregate(cases);
  out.engineDetail = health.detail;
  return out;
}

export { checkExecutionHealth as checkPistonHealth, executionEnabled };
