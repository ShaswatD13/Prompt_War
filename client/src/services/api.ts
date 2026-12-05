import type { PublicSession } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function getHealth() {
  return request<{ ok: boolean; aiConfigured: boolean }>('/api/health');
}

export function createSession() {
  return request<PublicSession>('/api/session', { method: 'POST' });
}

export function getSession(id: string) {
  return request<PublicSession>(`/api/session/${id}`);
}

export function sendMessage(id: string, message: string, clientRequestId: string) {
  return request<PublicSession>(`/api/session/${id}/message`, {
    method: 'POST',
    body: JSON.stringify({ message, clientRequestId }),
  });
}

export function revealSolution(id: string) {
  return request<PublicSession>(`/api/session/${id}/reveal`, { method: 'POST' });
}

export function startNewRun(id: string) {
  return request<PublicSession>(`/api/session/${id}/new-run`, { method: 'POST' });
}
