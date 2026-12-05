import type {
  CodeCoachReply,
  CodeLabExecutionHealth,
  CodeLabLang,
  CodeLabProblem,
  CodeLabRunResult,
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

export function getCodeLabExecution() {
  return request<CodeLabExecutionHealth>('/api/codelab/execution');
}

export function listCodeLabProblems() {
  return request<{ problems: CodeLabProblem[] }>('/api/codelab/problems');
}

export function getCodeLabProblem(id: string) {
  return request<CodeLabProblem>(`/api/codelab/problems/${id}`);
}

export function checkCodeLabSyntax(params: { language: CodeLabLang; code: string }) {
  return request<{ ok: boolean; language: CodeLabLang; message: string; stderr?: string }>(
    '/api/codelab/syntax',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
}

export function runCodeLab(params: {
  problemId: string;
  language: CodeLabLang;
  code: string;
}) {
  return request<CodeLabRunResult>('/api/codelab/run', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function submitCodeLab(params: {
  problemId: string;
  language: CodeLabLang;
  code: string;
}) {
  return request<CodeLabRunResult>('/api/codelab/submit', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function askCodeCoach(params: {
  problemId: string;
  language: CodeLabLang;
  code: string;
  lastResult: CodeLabRunResult | null;
  locale: TutorLanguage;
  coachTurn: number;
  showSolution?: boolean;
}) {
  return request<CodeCoachReply>('/api/codelab/coach', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export function draftKey(problemId: string, lang: CodeLabLang) {
  return `codelab:${problemId}:${lang}`;
}

export function loadDraft(problemId: string, lang: CodeLabLang, fallback: string) {
  try {
    const v = localStorage.getItem(draftKey(problemId, lang));
    return v != null ? v : fallback;
  } catch {
    return fallback;
  }
}

export function saveDraft(problemId: string, lang: CodeLabLang, code: string) {
  try {
    localStorage.setItem(draftKey(problemId, lang), code);
  } catch {
    /* ignore quota */
  }
}
