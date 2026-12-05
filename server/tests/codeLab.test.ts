import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getCodeLabProblem,
  listPublicProblems,
  toPublicProblem,
} from '../src/data/codeLabProblems.js';
import { buildCodeCoachSystem, buildCodeCoachUser } from '../src/prompts/codeCoach.js';
import { wrapLearnerCode, buildStdin } from '../src/services/codeLabHarness.js';
import {
  runCodeLabSuite,
  setExecuteFnForTests,
  setHealthFnForTests,
} from '../src/services/codeLabRunner.js';

describe('CodeLab problem DTOs', () => {
  it('public list never includes hiddenTests or references', () => {
    const list = listPublicProblems();
    expect(list.length).toBe(6);
    for (const p of list) {
      expect(p).not.toHaveProperty('hiddenTests');
      expect(p).not.toHaveProperty('references');
      expect(p.sampleTests.length).toBeGreaterThan(0);
      expect(p.starters.python).toBeTruthy();
      expect(p.starters.java).toBeTruthy();
      expect(p.starters.cpp).toBeTruthy();
    }
  });

  it('toPublicProblem strips hidden fields', () => {
    const full = getCodeLabProblem('bs_from_scratch')!;
    expect(full.hiddenTests.length).toBeGreaterThan(0);
    const pub = toPublicProblem(full) as Record<string, unknown>;
    expect(pub.hiddenTests).toBeUndefined();
    expect(pub.references).toBeUndefined();
  });
});

describe('CodeLab harness', () => {
  it('builds stdin and wraps python', () => {
    expect(buildStdin([3, 8], 8)).toBe('[3,8]\n8\n');
    const w = wrapLearnerCode('python', 'def binary_search(arr, target):\n    return 0\n');
    expect(w.files[0]!.name).toBe('main.py');
    expect(w.files[0]!.content).toContain('binary_search(_arr, _target)');
  });
});

describe('CodeLab runner with mocked Piston', () => {
  beforeEach(() => {
    delete process.env.CODELAB_EXECUTION;
    setHealthFnForTests(async () => ({
      available: true,
      engine: 'local',
      languages: ['python', 'java', 'c++'],
      detail: 'test mock',
    }));
    setExecuteFnForTests(async ({ stdin }) => {
      const lines = (stdin || '').trim().split('\n');
      const arr = JSON.parse(lines[0] || '[]') as number[];
      const target = Number(lines[1]);
      const idx = arr.indexOf(target);
      return {
        language: 'python',
        version: '3.10.0',
        run: {
          stdout: String(idx),
          stderr: '',
          code: 0,
          signal: null,
          output: String(idx),
        },
      };
    });
  });

  afterEach(() => {
    setExecuteFnForTests(null);
    setHealthFnForTests(null);
    delete process.env.CODELAB_EXECUTION;
  });

  it('scores Accepted from execution output only', async () => {
    const result = await runCodeLabSuite({
      problemId: 'bs_from_scratch',
      language: 'python',
      code: 'def binary_search(arr, target):\n    return arr.index(target) if target in arr else -1\n',
      mode: 'sample',
    });
    expect(result.verdict).toBe('Accepted');
    expect(result.passed).toBe(result.total);
  });

  it('marks Wrong Answer when output mismatches', async () => {
    setExecuteFnForTests(async () => ({
      language: 'python',
      version: '3.10.0',
      run: { stdout: '0\n', stderr: '', code: 0, signal: null, output: '0\n' },
    }));

    const result = await runCodeLabSuite({
      problemId: 'bs_from_scratch',
      language: 'python',
      code: 'def binary_search(arr, target):\n    return 0\n',
      mode: 'sample',
    });
    expect(result.verdict).toBe('Wrong Answer');
    expect(result.passed).toBeLessThan(result.total);
  });

  it('hides expected values on failed hidden cases', async () => {
    setExecuteFnForTests(async () => ({
      language: 'python',
      version: '3.10.0',
      run: { stdout: '0\n', stderr: '', code: 0, signal: null, output: '0\n' },
    }));
    const result = await runCodeLabSuite({
      problemId: 'bs_from_scratch',
      language: 'python',
      code: 'def binary_search(arr, target):\n    return 0\n',
      mode: 'submit',
    });
    const hiddenFail = result.cases.find((c) => c.hidden && !c.passed);
    expect(hiddenFail).toBeTruthy();
    expect(hiddenFail?.expected).toBeUndefined();
    expect(hiddenFail?.arr).toBeUndefined();
  });

  it('CODELAB_EXECUTION=off returns Execution Unavailable', async () => {
    process.env.CODELAB_EXECUTION = 'off';
    const result = await runCodeLabSuite({
      problemId: 'bs_from_scratch',
      language: 'python',
      code: 'def binary_search(arr, target):\n    return -1\n',
      mode: 'sample',
    });
    expect(result.verdict).toBe('Execution Unavailable');
  });
});

describe('Code coach prompts', () => {
  it('includes attested failure context', () => {
    const sys = buildCodeCoachSystem('en');
    expect(sys).toMatch(/Never invent/i);
    const user = buildCodeCoachUser({
      problemTitle: 'Test',
      statement: 'Implement BS',
      language: 'python',
      code: 'def binary_search(arr, target): return -1',
      lastResult: {
        verdict: 'Wrong Answer',
        passed: 0,
        total: 2,
        cases: [
          {
            id: 's1',
            hidden: false,
            passed: false,
            status: 'Wrong Answer',
            arr: [1, 2, 3],
            target: 2,
            expected: 1,
            got: '-1',
          },
        ],
      },
      coachTurn: 0,
      showSolution: false,
    });
    expect(user).toContain('Wrong Answer');
    expect(user).toContain('firstFailure');
  });
});
