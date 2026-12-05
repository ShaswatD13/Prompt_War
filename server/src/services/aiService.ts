import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import type {
  AiAssessment,
  MisconceptionTag,
  PracticeId,
  TutorLanguage,
} from '../types/index.js';
import { buildSystemPrompt, buildUserPayload } from '../prompts/tutorSystem.js';
import { SAFE_CLARIFY, SAFE_REDIRECT, safeHint1, safeHint2 } from './outputGuard.js';
import { noteMissingKey, noteProviderError, noteProviderOk } from './providerHealth.js';

const AiSchema = z.object({
  input_type: z.enum([
    'attempt',
    'help_request',
    'empty',
    'off_topic',
    'injection',
    'show_solution',
  ]),
  correctness: z.enum(['correct', 'partial', 'incorrect', 'insufficient', 'not_evaluated']),
  missing_items: z.array(z.string()).max(10).default([]),
  misconception_tag: z
    .enum([
      'linear_scan',
      'low_equals_mid',
      'incorrect_mid_calculation',
      'incorrect_boundary_update',
      'wrong_search_half',
      'one_based_indexing',
      'incorrect_iteration_count',
      'sorted_requirement_misunderstanding',
      'incomplete_trace',
      'ambiguous_reasoning',
      'none',
    ])
    .default('none'),
  message: z.string().min(1).max(4000),
  evidence: z
    .array(
      z.object({
        criterion: z.string(),
        learner_evidence: z.string(),
        status: z.enum(['demonstrated', 'not_yet_demonstrated']),
      }),
    )
    .max(10)
    .default([]),
  confidence: z.enum(['low', 'medium', 'high']).default('medium'),
});

export class AiProviderError extends Error {
  constructor(
    message: string,
    public code: 'missing_key' | 'quota' | 'unavailable' | 'invalid_json' | 'timeout' | 'model',
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

/** Stable default; override with GEMINI_MODEL. */
export const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fence ? fence[1].trim() : trimmed;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object');
  return JSON.parse(raw.slice(start, end + 1));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classifyError(msg: string): AiProviderError['code'] {
  if (/quota|429|resource\.exhausted/i.test(msg)) return 'quota';
  if (/API[_ ]?key|PERMISSION_DENIED|401|invalid.*api.*key/i.test(msg)) return 'missing_key';
  if (/404|not\s+found|model.*does not exist|unsupported.*model/i.test(msg)) return 'model';
  if (/timeout|aborted|deadline/i.test(msg)) return 'timeout';
  if (
    /fetch failed|ECONN|ENOTFOUND|ETIMEDOUT|network|socket|unavailable|EAI_AGAIN|\b503\b|\b502\b|\b500\b/i.test(
      msg,
    )
  ) {
    return 'unavailable';
  }
  return 'invalid_json';
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Gemini request timeout after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function assessWithGemini(params: {
  learnerMessage: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  allowed: string[];
  conversationSummary: string;
  practiceId?: PracticeId;
  language?: TutorLanguage;
  repairInstruction?: string;
}): Promise<AiAssessment> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    noteMissingKey();
    throw new AiProviderError('GEMINI_API_KEY is not configured', 'missing_key');
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    },
  });

  const practiceId = params.practiceId || 'primary';
  const language = params.language || 'en';
  const system = buildSystemPrompt(practiceId, language);
  const user = buildUserPayload({ ...params, practiceId, language });
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS || 60000);

  const runOnce = async (extra?: string) => {
    const result = await withTimeout(
      model.generateContent([
        { text: system },
        { text: user + (extra ? `\n\n${extra}` : '') },
      ]),
      timeoutMs,
    );
    const text = result.response.text();
    const parsed = extractJson(text);
    return AiSchema.parse(parsed) as AiAssessment;
  };

  const maxAttempts = 3;
  let lastErr: Error | null = null;
  let timeoutRetries = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const extra =
        attempt === 0
          ? params.repairInstruction
          : attempt === 1
            ? 'Return ONLY valid JSON matching the schema. No markdown.'
            : 'Your previous response was invalid. Return ONLY a single JSON object matching the schema. No prose.';
      const assessment = await runOnce(extra);
      noteProviderOk();
      return assessment;
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      const code = classifyError(lastErr.message);

      if (code === 'missing_key' || code === 'model') {
        noteProviderError(code, lastErr.message);
        throw new AiProviderError(lastErr.message.slice(0, 300), code);
      }

      // One timeout retry only — long prompts already spend most of the budget
      if (code === 'timeout' && timeoutRetries < 1 && attempt < maxAttempts - 1) {
        timeoutRetries += 1;
        await sleep(500);
        continue;
      }

      const retryable = code === 'quota' || code === 'unavailable';
      if (retryable && attempt < maxAttempts - 1) {
        await sleep(400 * 2 ** attempt);
        continue;
      }

      if (code === 'invalid_json' && attempt < maxAttempts - 1) {
        await sleep(200);
        continue;
      }

      noteProviderError(code, lastErr.message);
      throw new AiProviderError(lastErr.message.slice(0, 300), code);
    }
  }

  const msg = lastErr?.message || 'Gemini failed';
  noteProviderError('unavailable', msg);
  throw new AiProviderError(msg.slice(0, 300), 'unavailable');
}

const CoachSchema = z.object({
  message: z.string().min(1).max(4000),
  hintLevel: z.enum(['nudge', 'guide', 'solution']).default('nudge'),
  focus: z.string().max(200).default('binary_search'),
});

export type CodeCoachReply = z.infer<typeof CoachSchema>;

/** CodeLab coach — separate from Socratic assessWithGemini / 3-2-1 limits. */
export async function coachWithGemini(params: {
  system: string;
  user: string;
}): Promise<CodeCoachReply> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    noteMissingKey();
    throw new AiProviderError('GEMINI_API_KEY is not configured', 'missing_key');
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 900,
      responseMimeType: 'application/json',
    },
  });
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS || 60000);

  try {
    const result = await withTimeout(
      model.generateContent([{ text: params.system }, { text: params.user }]),
      timeoutMs,
    );
    const parsed = extractJson(result.response.text());
    noteProviderOk();
    return CoachSchema.parse(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = classifyError(msg);
    noteProviderError(code, msg);
    throw new AiProviderError(msg.slice(0, 300), code);
  }
}

export function fallbackCodeCoach(params: {
  lastResultVerdict?: string;
}): CodeCoachReply {
  if (!params.lastResultVerdict || params.lastResultVerdict === 'Execution Unavailable') {
    return {
      message:
        'Coach unavailable or no attested run yet. Click Run Code or Submit first, then ask again with the real error output.',
      hintLevel: 'nudge',
      focus: 'need_execution',
    };
  }
  return {
    message: `Coach fallback (not live AI): your last attested verdict was "${params.lastResultVerdict}". Check mid = (low+high)//2 and use low=mid+1 / high=mid-1 — never low=mid or high=mid when discarding mid.`,
    hintLevel: 'guide',
    focus: 'boundary_update',
  };
}

/** Clearly labelled rule-based fallback — never claim as generative AI. */
export function fallbackAssessment(params: {
  learnerMessage: string;
  hintCount: number;
  verifiedCorrect: boolean;
  verifiedPartial: boolean;
  insufficient: boolean;
  misconceptionTag: MisconceptionTag;
  practiceId?: PracticeId;
}): AiAssessment {
  const practiceId = params.practiceId || 'primary';
  let message = SAFE_REDIRECT;
  let correctness: AiAssessment['correctness'] = 'incorrect';

  if (params.verifiedCorrect) {
    correctness = 'correct';
    message =
      'Your explanation covers the required Binary Search trace components for this problem. Well reasoned.';
  } else if (params.insufficient) {
    correctness = 'insufficient';
    message = SAFE_CLARIFY;
  } else if (params.hintCount === 0) {
    correctness = params.verifiedPartial ? 'partial' : 'incorrect';
    message = safeHint1(practiceId);
  } else {
    correctness = params.verifiedPartial ? 'partial' : 'incorrect';
    message = safeHint2(practiceId);
  }

  return {
    input_type: 'attempt',
    correctness,
    missing_items: [],
    misconception_tag: params.misconceptionTag,
    message,
    evidence: [],
    confidence: 'low',
  };
}
