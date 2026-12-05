import { REFERENCE } from '../data/referenceAnswer.js';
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

function extractNumbers(text: string): number[] {
  return (text.match(/-?\d+/g) || []).map(Number);
}

export function verifyLearnerText(text: string, ai?: AiAssessment | null): {
  evidence: EvidenceItem[];
  isCorrect: boolean;
  isPartial: boolean;
  missing: EvidenceCriterion[];
  misconceptionTag: MisconceptionTag;
  disagreement: boolean;
} {
  const t = text || '';
  const nums = extractNumbers(t);

  const hasInitial =
    /(low\s*=\s*0|low\s*[:=]\s*0)/i.test(t) &&
    /(high\s*=\s*8|high\s*[:=]\s*8)/i.test(t);

  const midSeqOk =
    /4[\s,]+6[\s,]+5/.test(t) ||
    (t.includes('mid = 4') && t.includes('mid = 6') && t.includes('mid = 5')) ||
    (t.includes('mid=4') && t.includes('mid=6') && t.includes('mid=5')) ||
    (/\bmid\b[^\n]*\b4\b/i.test(t) &&
      /\bmid\b[^\n]*\b6\b/i.test(t) &&
      /\bmid\b[^\n]*\b5\b/i.test(t) &&
      /array\[4\]\s*=\s*23|arr\[4\]\s*=\s*23|23/i.test(t) &&
      /38/i.test(t) &&
      /31/i.test(t));

  // Stronger mid sequence: presence of mids 4,6,5 in order in extracted narrative
  const midMentions = [...t.matchAll(/mid\s*=\s*(\d+)/gi)].map((m) => Number(m[1]));
  const midOrderOk =
    midMentions.length >= 3 &&
    midMentions[0] === 4 &&
    midMentions.includes(6) &&
    midMentions[midMentions.length - 1] === 5;

  const middleSequence = midSeqOk || midOrderOk || /4\s*,\s*6\s*,\s*5/.test(t);

  const boundaryUpdates =
    /(low\s*=\s*5|low\s*[:=]\s*5|set\s+low\s*(to|=)\s*5)/i.test(t) &&
    /(high\s*=\s*5|high\s*[:=]\s*5|set\s+high\s*(to|=)\s*5)/i.test(t);

  const finalIndex =
    /(index\s*[:=]?\s*5|found\s+at\s+(index\s+)?5|at\s+index\s+5)/i.test(t) ||
    (/array\[5\]\s*=\s*31/i.test(t) && /found/i.test(t));

  const midsInspected =
    /(3\s+middle|three\s+middle|inspected\s*[:=]?\s*3|middle\s+elements\s+inspected\s*[:=]?\s*3)/i.test(
      t,
    );

  // Linear scan misconception
  const linearScan =
    /(one\s+by\s+one|checks?\s+3,\s*8,\s*12|linear)/i.test(t) &&
    !middleSequence;

  const evidence: EvidenceItem[] = [
    {
      criterion: 'initial_bounds',
      status: status(hasInitial),
      learnerEvidence: hasInitial ? 'Mentioned low=0 and high=8' : '',
    },
    {
      criterion: 'middle_sequence',
      status: status(middleSequence),
      learnerEvidence: middleSequence ? 'Mid sequence includes 4, 6, 5' : '',
    },
    {
      criterion: 'boundary_updates',
      status: status(boundaryUpdates),
      learnerEvidence: boundaryUpdates ? 'Described low/high updates to 5' : '',
    },
    {
      criterion: 'final_index',
      status: status(finalIndex),
      learnerEvidence: finalIndex ? 'Stated final index 5' : '',
    },
    {
      criterion: 'mids_inspected',
      status: status(midsInspected),
      learnerEvidence: midsInspected ? 'Stated 3 middle elements inspected' : '',
    },
  ];

  // Merge AI-claimed demonstrated quotes when verifier agrees criterion is demonstrated
  if (ai?.evidence?.length) {
    for (const item of evidence) {
      const aiItem = ai.evidence.find((e) => normalizeCriterion(e.criterion) === item.criterion);
      if (aiItem?.learner_evidence && item.status === 'demonstrated' && !item.learnerEvidence) {
        item.learnerEvidence = aiItem.learner_evidence.slice(0, 240);
      }
      if (
        aiItem?.status === 'demonstrated' &&
        aiItem.learner_evidence &&
        item.status === 'demonstrated'
      ) {
        item.learnerEvidence = aiItem.learner_evidence.slice(0, 240);
      }
    }
  }

  const missing = evidence.filter((e) => e.status !== 'demonstrated').map((e) => e.criterion);
  const demonstratedCount = CRITERIA.length - missing.length;

  // Correct requires all five; guessing only final index is not enough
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

  // Ignore unused nums lint
  void nums;
  void REFERENCE;

  return {
    evidence,
    isCorrect,
    isPartial,
    missing,
    misconceptionTag,
    disagreement,
  };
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

/** Fully correct sample used in tests / judge lab */
export const CORRECT_SAMPLE = `low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.`;
