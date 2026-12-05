import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import type { AiAssessment, MisconceptionTag } from '../types/index.js';
import { buildSystemPrompt, buildUserPayload } from '../prompts/tutorSystem.js';
import { SAFE_HINT_1, SAFE_HINT_2, SAFE_CLARIFY, SAFE_REDIRECT } from './outputGuard.js';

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
    public code: 'missing_key' | 'quota' | 'unavailable' | 'invalid_json' | 'timeout',
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fence ? fence[1].trim() : trimmed;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object');
  return JSON.parse(raw.slice(start, end + 1));
}

export async function assessWithGemini(params: {
  learnerMessage: string;
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  allowed: string[];
  conversationSummary: string;
}): Promise<AiAssessment> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new AiProviderError('GEMINI_API_KEY is not configured', 'missing_key');

  const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
    },
  });

  const system = buildSystemPrompt();
  const user = buildUserPayload(params);

  const runOnce = async (extra?: string) => {
    const result = await model.generateContent([
      { text: system },
      { text: user + (extra ? `\n\n${extra}` : '') },
    ]);
    const text = result.response.text();
    const parsed = extractJson(text);
    return AiSchema.parse(parsed) as AiAssessment;
  };

  const classify = (msg: string): AiProviderError['code'] => {
    if (/quota|429|resource\.exhausted/i.test(msg)) return 'quota';
    if (/API[_ ]?key|PERMISSION|401|403|invalid.*key/i.test(msg)) return 'missing_key';
    if (/fetch failed|ECONN|ENOTFOUND|ETIMEDOUT|network|socket|unavailable|503|500/i.test(msg)) {
      return 'unavailable';
    }
    return 'invalid_json';
  };

  try {
    return await runOnce();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = classify(msg);
    if (code === 'quota' || code === 'missing_key' || code === 'unavailable') {
      throw new AiProviderError(msg.slice(0, 300), code);
    }
    try {
      return await runOnce('Return ONLY valid JSON matching the schema. No markdown.');
    } catch (err2) {
      const msg2 = err2 instanceof Error ? err2.message : String(err2);
      const code2 = classify(msg2);
      throw new AiProviderError(msg2.slice(0, 300), code2);
    }
  }
}

/** Clearly labelled rule-based fallback — never claim as generative AI. */
export function fallbackAssessment(params: {
  learnerMessage: string;
  hintCount: number;
  verifiedCorrect: boolean;
  verifiedPartial: boolean;
  insufficient: boolean;
  misconceptionTag: MisconceptionTag;
}): AiAssessment {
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
    message = SAFE_HINT_1;
  } else {
    correctness = params.verifiedPartial ? 'partial' : 'incorrect';
    message = SAFE_HINT_2;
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
