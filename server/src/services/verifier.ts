import { getReference, type PracticeId } from '../data/practiceProblems.js';
import type {
  AiAssessment,
  EvidenceCriterion,
  EvidenceItem,
  EvidenceStatus,
  MisconceptionTag,
} from '../types/index.js';

const CRITERIA: EvidenceCriterion[] = [
  'initial_bounds',
  'middle_sequence',
  'boundary_updates',
  'final_index',
  'mids_inspected',
];

function status(ok: boolean): EvidenceStatus {
  return ok ? 'demonstrated' : 'not_yet_demonstrated';
}

function flattenTableRows(text: string): string {
  // Allow markdown / ASCII tables: join cells so mid|4 becomes mid 4
  return text
    .replace(/\|/g, ' ')
    .replace(/\t/g, ' ')
    .replace(/\s+/g, ' ');
}

function collectMidMentions(text: string): number[] {
  const patterns = [
    /mid\s*(?:index)?\s*[=:]\s*(\d+)/gi,
    /mid\s+(?:index|is|at|was|were)?\s*(\d+)/gi,
    /middle\s+(?:index|element)?\s*(?:is|=|:|was|were)?\s*(\d+)/gi,
    /first\s+mid\s+(?:was|is|=|:)?\s*(\d+)/gi,
  ];
  const hits: Array<{ idx: number; value: number }> = [];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      hits.push({ idx: m.index ?? 0, value: Number(m[1]) });
    }
  }
  hits.sort((a, b) => a.idx - b.idx || a.value - b.value);
  // Dedupe identical (index,value) from overlapping regexes
  const out: number[] = [];
  let lastIdx = -1;
  let lastVal = NaN;
  for (const h of hits) {
    if (h.idx === lastIdx && h.value === lastVal) continue;
    out.push(h.value);
    lastIdx = h.idx;
    lastVal = h.value;
  }
  return out;
}

function sequenceAppearsInOrder(haystack: number[], needle: number[]): boolean {
  if (!needle.length) return true;
  let i = 0;
  for (const n of haystack) {
    if (n === needle[i]) i += 1;
    if (i >= needle.length) return true;
  }
  return false;
}

export function verifyLearnerText(
  text: string,
  ai?: AiAssessment | null,
  practiceId: PracticeId = 'primary',
): {
  evidence: EvidenceItem[];
  isCorrect: boolean;
  isPartial: boolean;
  missing: EvidenceCriterion[];
  misconceptionTag: MisconceptionTag;
  disagreement: boolean;
} {
  const ref = getReference(practiceId);
  const t = flattenTableRows(text || '');

  const hasInitial =
    new RegExp(`low\\s*[=:]\\s*${ref.initial.low}\\b`, 'i').test(t) &&
    new RegExp(`high\\s*[=:]\\s*${ref.initial.high}\\b`, 'i').test(t);

  const midMentions = collectMidMentions(t);
  const midOrderOk = sequenceAppearsInOrder(midMentions, ref.midSequence);

  const csvSeq = ref.midSequence.join('\\s*,\\s*');
  const midCsvOk = ref.midSequence.length
    ? new RegExp(csvSeq).test(t) || new RegExp(ref.midSequence.join('[\\s,]+')).test(t)
    : /no\s+mid|zero\s+mid|0\s+middle|empty/i.test(t);

  const midExplicit =
    ref.midSequence.length > 0 &&
    ref.midSequence.every((m) => {
      const re = new RegExp(`(?:mid\\s*(?:index)?\\s*[=:]\\s*${m}\\b|mid\\s+(?:index\\s+)?${m}\\b)`, 'i');
      return re.test(t);
    });

  const middleSequence =
    ref.midSequence.length === 0
      ? /no\s+iteration|empty\s+array|low\s*>\s*high|0\s+middle/i.test(t)
      : midCsvOk || midOrderOk || midExplicit;

  // Boundary updates: for multi-iteration traces, require the low/high values that appear after first step
  let boundaryUpdates = false;
  if (ref.iterations.length >= 2) {
    const afterFirst = ref.iterations[1]!;
    const lowOk = new RegExp(`low\\s*[=:]\\s*${afterFirst.low}\\b`, 'i').test(t);
    const highOk = new RegExp(`high\\s*[=:]\\s*${afterFirst.high}\\b`, 'i').test(t);
    // Also accept explicit set low/high from first decision
    const first = ref.iterations[0]!;
    const setFromDecision =
      (/set\s+low/i.test(first.decision) &&
        new RegExp(`low\\s*(?:to|=)\\s*${afterFirst.low}\\b`, 'i').test(t)) ||
      (/set\s+high/i.test(first.decision) &&
        new RegExp(`high\\s*(?:to|=)\\s*${afterFirst.high}\\b`, 'i').test(t));
    boundaryUpdates = (lowOk && highOk) || setFromDecision;

    // Primary-friendly: low=5 and high=5 somewhere for success traces with 3 iters
    if (!boundaryUpdates && ref.success && ref.iterations.length >= 3) {
      const last = ref.iterations[ref.iterations.length - 1]!;
      boundaryUpdates =
        new RegExp(`low\\s*[=:]\\s*${last.low}\\b`, 'i').test(t) &&
        new RegExp(`high\\s*[=:]\\s*${last.high}\\b`, 'i').test(t);
    }
  } else if (ref.array.length === 0) {
    boundaryUpdates = /empty|no\s+update|cannot\s+compute|low\s*>\s*high/i.test(t);
  } else {
    // Single iteration success — boundary stay or find immediately
    boundaryUpdates = /found|equal|target/i.test(t) || middleSequence;
  }

  let finalIndex = false;
  if (ref.success) {
    finalIndex =
      new RegExp(
        `(?:index|position)\\s*[=:]?\\s*${ref.finalIndex}\\b|found\\s+at\\s+(?:index\\s+|position\\s+)?${ref.finalIndex}\\b`,
        'i',
      ).test(t) ||
      (new RegExp(`array\\[${ref.finalIndex}\\]\\s*=\\s*${ref.target}`, 'i').test(t) &&
        /found|equal|match/i.test(t));
  } else {
    finalIndex =
      /not\s+found|absent|not\s+present|does\s+not\s+exist|no\s+such|low\s*>\s*high/i.test(t);
  }

  const midsInspected =
    ref.midsInspected === 0
      ? /0\s+middle|zero\s+middle|no\s+middle|none\s+inspected/i.test(t)
      : new RegExp(
          `${ref.midsInspected}\\s+middle|${numberWord(ref.midsInspected)}\\s+middle|inspected\\s*[=:]?\\s*${ref.midsInspected}\\b|middle\\s+elements\\s+inspected\\s*[=:]?\\s*${ref.midsInspected}\\b`,
          'i',
        ).test(t);

  const linearScan =
    /(one\s+by\s+one|checks?\s+3,\s*8,\s*12|linear\s+scan|linear)/i.test(t) && !middleSequence;

  const evidence: EvidenceItem[] = [
    {
      criterion: 'initial_bounds',
      status: status(hasInitial),
      learnerEvidence: hasInitial
        ? `Mentioned low=${ref.initial.low} and high=${ref.initial.high}`
        : '',
    },
    {
      criterion: 'middle_sequence',
      status: status(middleSequence),
      learnerEvidence: middleSequence
        ? ref.midSequence.length
          ? `Mid sequence includes ${ref.midSequence.join(', ')}`
          : 'Empty-range / no mids'
        : '',
    },
    {
      criterion: 'boundary_updates',
      status: status(boundaryUpdates),
      learnerEvidence: boundaryUpdates ? 'Described boundary updates' : '',
    },
    {
      criterion: 'final_index',
      status: status(finalIndex),
      learnerEvidence: finalIndex
        ? ref.success
          ? `Stated final index ${ref.finalIndex}`
          : 'Stated target absent'
        : '',
    },
    {
      criterion: 'mids_inspected',
      status: status(midsInspected),
      learnerEvidence: midsInspected
        ? `Stated ${ref.midsInspected} middle elements inspected`
        : '',
    },
  ];

  if (ai?.evidence?.length) {
    for (const item of evidence) {
      const aiItem = ai.evidence.find((e) => normalizeCriterion(e.criterion) === item.criterion);
      if (aiItem?.learner_evidence && item.status === 'demonstrated') {
        item.learnerEvidence = aiItem.learner_evidence.slice(0, 240);
      }
    }
  }

  const missing = evidence.filter((e) => e.status !== 'demonstrated').map((e) => e.criterion);
  const demonstratedCount = CRITERIA.length - missing.length;

  const isCorrect = missing.length === 0;
  const isPartial = !isCorrect && demonstratedCount >= 2;

  let misconceptionTag: MisconceptionTag = 'none';
  if (linearScan) misconceptionTag = 'linear_scan';
  else if (missing.includes('middle_sequence') && demonstratedCount <= 1)
    misconceptionTag = 'incomplete_trace';
  else if (missing.includes('boundary_updates')) misconceptionTag = 'incorrect_boundary_update';
  else if (missing.includes('middle_sequence')) misconceptionTag = 'incorrect_mid_calculation';
  else if (missing.length > 0) misconceptionTag = 'incomplete_trace';

  if (ai?.misconception_tag && misconceptionTag === 'none' && !isCorrect) {
    misconceptionTag = ai.misconception_tag;
  }

  let disagreement = false;
  if (ai) {
    const aiSaysCorrect = ai.correctness === 'correct';
    if (aiSaysCorrect && !isCorrect) disagreement = true;
    if (!aiSaysCorrect && isCorrect) disagreement = true;
  }

  return {
    evidence,
    isCorrect,
    isPartial,
    missing,
    misconceptionTag,
    disagreement,
  };
}

function numberWord(n: number): string {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  return words[n] ?? String(n);
}

function normalizeCriterion(c: string): EvidenceCriterion | null {
  const map: Record<string, EvidenceCriterion> = {
    initial_bounds: 'initial_bounds',
    initial_low_high: 'initial_bounds',
    first_bounds: 'initial_bounds',
    middle_sequence: 'middle_sequence',
    mid_sequence: 'middle_sequence',
    first_mid: 'middle_sequence',
    boundary_updates: 'boundary_updates',
    low_high_updates: 'boundary_updates',
    final_index: 'final_index',
    mids_inspected: 'mids_inspected',
    iteration_count: 'mids_inspected',
  };
  return map[c] ?? null;
}

/** Fully correct sample used in tests / judge lab (primary practice). */
export const CORRECT_SAMPLE = `low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.`;
