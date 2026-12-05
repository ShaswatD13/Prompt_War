import type {
  HealthResponse,
  PracticeId,
  PracticeListItem,
  PracticeInfo,
  PublicSession,
  TutorLanguage,
} from '../types';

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
  return request<HealthResponse>('/api/health');
}

export function getPracticeCatalog() {
  return request<{ practices: PracticeListItem[]; default: PracticeInfo }>('/api/practice');
}

export function createSession(practiceId: PracticeId = 'primary') {
  return request<PublicSession>('/api/session', {
    method: 'POST',
    body: JSON.stringify({ practiceId }),
  });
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

export function startNewRun(id: string, practiceId?: PracticeId) {
  return request<PublicSession>(`/api/session/${id}/new-run`, {
    method: 'POST',
    body: JSON.stringify(practiceId ? { practiceId } : {}),
  });
}

export function updatePreferences(id: string, language: TutorLanguage) {
  return request<PublicSession>(`/api/session/${id}/preferences`, {
    method: 'PATCH',
    body: JSON.stringify({ language }),
  });
}
