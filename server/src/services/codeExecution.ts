/**
 * Hybrid execution: prefer local isolated sandbox, fall back to Piston if configured/healthy.
 * Never eval learner code inside the Express process that holds API keys.
 */
import {
  checkPistonHealth,
  executeOnPiston,
  executionEnabled,
  pistonBaseUrl,
  type PistonExecuteResult,
  type PistonLanguage,
} from './pistonClient.js';
import {
  detectLocalLanguages,
  executeLocally,
  localSandboxAvailable,
} from './localSandbox.js';

export type ExecEngine = 'local' | 'piston' | 'none';

export async function checkExecutionHealth(): Promise<{
  available: boolean;
  engine: ExecEngine;
  languages: string[];
  detail?: string;
}> {
  if (!executionEnabled()) {
    return { available: false, engine: 'none', languages: [], detail: 'CODELAB_EXECUTION=off' };
  }

  const localLangs = detectLocalLanguages();
  if (localLangs.length > 0) {
    return {
      available: true,
      engine: 'local',
      languages: localLangs,
      detail: `Local sandbox (${localLangs.join(', ')})`,
    };
  }

  const piston = await checkPistonHealth();
  if (piston.available) {
    return {
      available: true,
      engine: 'piston',
      languages: piston.languages,
      detail: `Piston @ ${pistonBaseUrl()}`,
    };
  }

  return {
    available: false,
    engine: 'none',
    languages: [],
    detail:
      piston.detail ||
      'No local python3/g++/javac and Piston unavailable (public API may require whitelist).',
  };
}

export async function executeCode(params: {
  language: PistonLanguage;
  files: Array<{ name: string; content: string }>;
  stdin?: string;
  runTimeoutMs?: number;
}): Promise<PistonExecuteResult> {
  const localLangs = detectLocalLanguages();
  const pistonLang = params.language;

  if (localLangs.includes(pistonLang === 'c++' ? 'c++' : pistonLang)) {
    return executeLocally(params);
  }

  // Fall back to Piston for languages not installed locally
  try {
    return await executeOnPiston(params);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/401|whitelist|403/i.test(msg)) {
      throw new Error(
        'Code execution sandbox unavailable (Piston public API is whitelist-only). Install python3 locally or set PISTON_URL to a self-hosted instance.',
      );
    }
    throw e;
  }
}

export { localSandboxAvailable, detectLocalLanguages };
