/** Compile / parse only — no test harness, no stdin execution of learner logic beyond compile. */
import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import type { CodeLabLang } from '../data/codeLabProblems.js';
import { wrapLearnerCode } from './codeLabHarness.js';

export interface SyntaxCheckResult {
  ok: boolean;
  language: CodeLabLang;
  message: string;
  stderr?: string;
}

function run(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs = 8000,
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, env: { PATH: process.env.PATH, HOME: process.env.HOME } });
    let stdout = '';
    let stderr = '';
    const t = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ code: null, stdout, stderr: stderr || 'Syntax check timed out' });
    }, timeoutMs);
    child.stdout.on('data', (d) => {
      stdout += String(d);
    });
    child.stderr.on('data', (d) => {
      stderr += String(d);
    });
    child.on('close', (code) => {
      clearTimeout(t);
      resolve({ code, stdout, stderr });
    });
    child.on('error', (err) => {
      clearTimeout(t);
      resolve({ code: 1, stdout, stderr: err.message });
    });
  });
}

export async function checkSyntax(
  language: CodeLabLang,
  code: string,
): Promise<SyntaxCheckResult> {
  if (!code.trim()) {
    return { ok: false, language, message: 'Code is empty' };
  }
  if (code.length > 32_000) {
    return { ok: false, language, message: 'Code too large' };
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mindmate-syntax-'));
  try {
    const wrapped = wrapLearnerCode(language, code);
    for (const f of wrapped.files) {
      await fs.writeFile(path.join(dir, f.name), f.content, 'utf8');
    }

    if (language === 'python') {
      const main = wrapped.files[0]?.name || 'main.py';
      const r = await run('python3', ['-m', 'py_compile', main], dir);
      if (r.code === 0) {
        return { ok: true, language, message: 'Python syntax OK' };
      }
      return {
        ok: false,
        language,
        message: 'Python syntax error',
        stderr: (r.stderr || r.stdout).slice(0, 2000),
      };
    }

    if (language === 'cpp') {
      const src = wrapped.files[0]?.name || 'main.cpp';
      const compiler = process.platform === 'darwin' ? 'clang++' : 'g++';
      const r = await run(compiler, ['-fsyntax-only', '-std=c++17', src], dir);
      if (r.code === 0) {
        return { ok: true, language, message: 'C++ syntax OK' };
      }
      return {
        ok: false,
        language,
        message: 'C++ syntax / compile error',
        stderr: (r.stderr || r.stdout).slice(0, 2000),
      };
    }

    // java
    const r = await run('javac', ['Main.java'], dir);
    if (r.code === 0) {
      return { ok: true, language, message: 'Java syntax OK (compiled)' };
    }
    return {
      ok: false,
      language,
      message: 'Java syntax / compile error',
      stderr: (r.stderr || r.stdout).slice(0, 2000),
    };
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
