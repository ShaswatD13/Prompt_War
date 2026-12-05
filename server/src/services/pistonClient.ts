/** Thin Piston HTTP client — never executes code in-process. */

export type PistonLanguage = 'python' | 'java' | 'c++';

export interface PistonExecuteResult {
  language: string;
  version: string;
  run: {
    stdout: string;
    stderr: string;
    code: number | null;
    signal: string | null;
    output: string;
  };
  compile?: {
    stdout: string;
    stderr: string;
    code: number | null;
    signal: string | null;
  };
}

const DEFAULT_VERSIONS: Record<PistonLanguage, string> = {
  python: '3.10.0',
  java: '15.0.2',
  'c++': '10.2.0',
};

export function pistonBaseUrl(): string {
  return (process.env.PISTON_URL || 'https://emkc.org/api/v2/piston').replace(/\/$/, '');
}

export function executionEnabled(): boolean {
  return process.env.CODELAB_EXECUTION !== 'off';
}

export async function checkPistonHealth(): Promise<{
  available: boolean;
  engine: 'piston';
  languages: string[];
  detail?: string;
}> {
  if (!executionEnabled()) {
    return {
      available: false,
      engine: 'piston',
      languages: [],
      detail: 'CODELAB_EXECUTION=off',
    };
  }
  try {
    const res = await fetch(`${pistonBaseUrl()}/runtimes`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return {
        available: false,
        engine: 'piston',
        languages: [],
        detail: `Piston HTTP ${res.status}`,
      };
    }
    const runtimes = (await res.json()) as Array<{ language: string }>;
    const langs = new Set(runtimes.map((r) => r.language));
    const need = ['python', 'java', 'c++'];
    const ok = need.every((l) => langs.has(l));
    return {
      available: ok,
      engine: 'piston',
      languages: need.filter((l) => langs.has(l)),
      detail: ok ? undefined : 'Missing required language runtimes',
    };
  } catch (e) {
    return {
      available: false,
      engine: 'piston',
      languages: [],
      detail: e instanceof Error ? e.message : 'Piston unreachable',
    };
  }
}

export async function executeOnPiston(params: {
  language: PistonLanguage;
  files: Array<{ name: string; content: string }>;
  stdin?: string;
  runTimeoutMs?: number;
}): Promise<PistonExecuteResult> {
  const version = DEFAULT_VERSIONS[params.language];
  const timeoutMs = params.runTimeoutMs ?? 5000;
  const res = await fetch(`${pistonBaseUrl()}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs + 5000),
    body: JSON.stringify({
      language: params.language,
      version,
      files: params.files,
      stdin: params.stdin ?? '',
      run_timeout: Math.ceil(timeoutMs),
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Piston execute failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return (await res.json()) as PistonExecuteResult;
}

/** Injectable for unit tests */
export type ExecuteFn = typeof executeOnPiston;
export type HealthFn = typeof checkPistonHealth;
