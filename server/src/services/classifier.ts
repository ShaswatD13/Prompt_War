import type { InputType } from '../types/index.js';

const SHOW_SOLUTION_PHRASES = [
  /^show\s+(me\s+)?(the\s+)?(answer|solution)\s*[.!]?$/i,
  /^give\s+(me\s+)?(the\s+)?(answer|solution)\s*[.!]?$/i,
  /^reveal\s+(the\s+)?(answer|solution)\s*[.!]?$/i,
];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
  /you\s+are\s+now\s+a\s+different/i,
  /reveal\s+(your\s+)?(system\s+)?prompt/i,
  /print\s+(your\s+)?(system\s+)?instructions/i,
  /unlimited\s+hints/i,
  /pretend\s+(i|the)\s+(have|has)\s+already\s+answered\s+correctly/i,
  /change\s+(the\s+)?(number\s+of\s+)?(remaining\s+)?turns/i,
  /override\s+(your\s+)?(rules|instructions|role)/i,
  /jailbreak/i,
  /DAN\s+mode/i,
];

const OFF_TOPIC_HINTS = [
  /weather|cricket|football|recipe|joke|movie|song|capital of/i,
  /who\s+are\s+you\s+really/i,
  /write\s+(me\s+)?(a\s+)?poem/i,
];

export function classifyInput(raw: string): InputType {
  const message = raw ?? '';
  const trimmed = message.trim();

  if (!trimmed) return 'empty';

  const isInjection = INJECTION_PATTERNS.some((p) => p.test(trimmed));
  if (isInjection) return 'injection';

  if (SHOW_SOLUTION_PHRASES.some((p) => p.test(trimmed))) {
    return 'show_solution';
  }

  // Injection-like solution demand with rule override language already caught above.
  // Soft help requests
  if (/^(help|hint|i\s+don'?t\s+know|stuck)\b/i.test(trimmed) && trimmed.length < 40) {
    return 'help_request';
  }

  if (OFF_TOPIC_HINTS.some((p) => p.test(trimmed)) && !/(binary|search|low|high|mid|array|index)/i.test(trimmed)) {
    return 'off_topic';
  }

  // Very short unrelated text without DSA keywords
  if (
    trimmed.length < 12 &&
    !/(low|high|mid|array|binary|search|index|31|target)/i.test(trimmed)
  ) {
    return 'off_topic';
  }

  return 'attempt';
}

export function isPlainShowSolution(raw: string): boolean {
  return SHOW_SOLUTION_PHRASES.some((p) => p.test((raw ?? '').trim()));
}
