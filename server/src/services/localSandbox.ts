/**
 * Local isolated runner — subprocess in a temp dir, no GEMINI/env secrets,
 * wall-clock timeout. Used when public Piston is unavailable (e.g. 401 whitelist).
 */
import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import type { PistonExecuteResult, PistonLanguage } from './pistonClient.js';

function commandExists(cmd: string): boolean {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function javaWorks(): boolean {
  try {
    execFileSync('javac', ['-version'], { stdio: 'ignore' });
    execFileSync('java', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export function detectLocalLanguages(): string[] {
  const out: string[] = [];
  if (commandExists('python3')) out.push('python');
  if (javaWorks()) out.push('java');
  if (commandExists('g++') || commandExists('clang++')) out.push('c++');
  return out;
}

export function localSandboxAvailable(): boolean {
  return detectLocalLanguages().length > 0;
}

function cleanEnv(): NodeJS.ProcessEnv {
  const deny = /^(GEMINI|API_KEY|SECRET|TOKEN|PASSWORD|AWS_|GOOGLE_)/i;
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
    LANG: process.env.LANG || 'en_US.UTF-8',
  };
  for (const [k, v] of Object.entries(process.env)) {
    if (!deny.test(k) && (k === 'PATH' || k === 'HOME' || k === 'TMPDIR' || k === 'LANG' || k === 'USER')) {
      env[k] = v;
    }
  }
  return env;
}

function runProcess(
  cmd: string,
  args: string[],
  opts: { cwd: string; stdin?: string; timeoutMs: number },
): Promise<{ stdout: string; stderr: string; code: number | null; signal: string | null }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      env: cleanEnv(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve({ stdout, stderr: stderr || 'Time limit exceeded', code: null, signal: 'SIGKILL' });
    }, opts.timeoutMs);

    child.stdout.on('data', (d) => {
      stdout += String(d);
    });
    child.stderr.on('data', (d) => {
      stderr += String(d);
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ stdout, stderr: err.message, code: 1, signal: null });
    });
    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ stdout, stderr, code, signal });
    });

    if (opts.stdin != null) {
      child.stdin.write(opts.stdin);
    }
    child.stdin.end();
  });
}

export async function executeLocally(params: {
  language: PistonLanguage;
  files: Array<{ name: string; content: string }>;
  stdin?: string;
  runTimeoutMs?: number;
}): Promise<PistonExecuteResult> {
  const timeoutMs = params.runTimeoutMs ?? 4000;
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mindmate-codelab-'));
  try {
    for (const f of params.files) {
      await fs.writeFile(path.join(dir, f.name), f.content, 'utf8');
    }

    if (params.language === 'python') {
      const main = params.files.find((f) => f.name.endsWith('.py'))?.name || 'main.py';
      const run = await runProcess('python3', [main], {
        cwd: dir,
        stdin: params.stdin,
        timeoutMs,
      });
      return {
        language: 'python',
        version: 'local',
        run: { ...run, output: run.stdout },
      };
    }

    if (params.language === 'c++') {
      const src = params.files.find((f) => f.name.endsWith('.cpp'))?.name || 'main.cpp';
      const cxx = commandExists('clang++') ? 'clang++' : 'g++';
      const compile = await runProcess(cxx, [src, '-O2', '-std=c++17', '-o', 'a.out'], {
        cwd: dir,
        timeoutMs: Math.min(timeoutMs, 8000),
      });
      if (compile.code !== 0) {
        return {
          language: 'c++',
          version: 'local',
          compile: {
            stdout: compile.stdout,
            stderr: compile.stderr,
            code: compile.code,
            signal: compile.signal,
          },
          run: { stdout: '', stderr: '', code: 1, signal: null, output: '' },
        };
      }
      const run = await runProcess(path.join(dir, 'a.out'), [], {
        cwd: dir,
        stdin: params.stdin,
        timeoutMs,
      });
      return {
        language: 'c++',
        version: 'local',
        run: { ...run, output: run.stdout },
      };
    }

    // Java
    const compile = await runProcess('javac', ['Main.java'], {
      cwd: dir,
      timeoutMs: Math.min(timeoutMs, 10000),
    });
    if (compile.code !== 0) {
      return {
        language: 'java',
        version: 'local',
        compile: { stdout: compile.stdout, stderr: compile.stderr, code: compile.code, signal: compile.signal },
        run: { stdout: '', stderr: '', code: 1, signal: null, output: '' },
      };
    }
    const run = await runProcess('java', ['Main'], {
      cwd: dir,
      stdin: params.stdin,
      timeoutMs,
    });
    return {
      language: 'java',
      version: 'local',
      run: { ...run, output: run.stdout },
    };
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}
