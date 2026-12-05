/** Module-level Gemini health for /api/health (not sticky per session). */

export type ProviderStatus = 'unknown' | 'ok' | 'error' | 'missing_key';

let status: ProviderStatus = 'unknown';
let lastError: string | null = null;
let lastCheckedAt: string | null = null;
let lastCode: string | null = null;

export function noteProviderOk(): void {
  status = 'ok';
  lastError = null;
  lastCode = null;
  lastCheckedAt = new Date().toISOString();
}

export function noteProviderError(code: string, message: string): void {
  status = code === 'missing_key' ? 'missing_key' : 'error';
  lastCode = code;
  lastError = message.slice(0, 300);
  lastCheckedAt = new Date().toISOString();
}

export function noteMissingKey(): void {
  status = 'missing_key';
  lastCode = 'missing_key';
  lastError = 'GEMINI_API_KEY not configured';
  lastCheckedAt = new Date().toISOString();
}

export function getProviderHealth() {
  return {
    status,
    lastError,
    lastCode,
    lastCheckedAt,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  };
}
