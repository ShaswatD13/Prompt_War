import type {
  EvidenceItem,
  LearningReport,
  MisconceptionTag,
  SessionState,
  UnderstandingLabel,
} from '../types/index.js';

export function assignLabel(session: SessionState, requiredSolution: boolean): UnderstandingLabel {
  if (requiredSolution) return 'Getting Started';
  if (session.hintCount === 0) return 'Demonstrated Understanding';
  return 'Developing';
}

export function buildReport(params: {
  label: UnderstandingLabel;
  evidence: EvidenceItem[];
  misconceptionTag: MisconceptionTag;
  requiredSolution: boolean;
  onlyOffTopic: boolean;
}): LearningReport {
  const { label, evidence, misconceptionTag, requiredSolution, onlyOffTopic } = params;
  const demonstrated = evidence.filter((e) => e.status === 'demonstrated');
  const missing = evidence.filter((e) => e.status !== 'demonstrated');

  let explanation = '';
  if (label === 'Demonstrated Understanding') {
    explanation =
      'You produced a complete, correct Binary Search trace before receiving any hints.';
  } else if (label === 'Developing') {
    explanation =
      'You reached a complete correct explanation after receiving progressive hint support.';
  } else if (requiredSolution) {
    explanation =
      'A worked solution was required because a complete correct explanation was not demonstrated within the run limits.';
  } else {
    explanation = 'Understanding could not be fully demonstrated during this run.';
  }

  const understood = demonstrated.map((e) => humanCriterion(e.criterion));
  let gap = '';
  if (onlyOffTopic) {
    gap = 'Understanding could not be demonstrated during this run (off-topic or non-attempt responses).';
  } else if (missing.length) {
    gap = `Not yet demonstrated: ${missing.map((e) => humanCriterion(e.criterion)).join(', ')}.`;
  } else {
    gap = 'No material gap detected in the required trace components.';
  }

  let divergencePoint = '';
  if (onlyOffTopic) {
    divergencePoint = 'Insufficient on-topic reasoning to locate a divergence point.';
  } else if (!missing.length) {
    divergencePoint = "Your trace matched the reference reasoning for this practice problem.";
  } else if (missing[0].criterion === 'middle_sequence') {
    divergencePoint =
      'Divergence appears when calculating or sequencing the middle indices across iterations.';
  } else if (missing[0].criterion === 'boundary_updates') {
    divergencePoint =
      'Divergence appears when updating low/high after comparing the middle element with the target.';
  } else if (missing[0].criterion === 'initial_bounds') {
    divergencePoint = 'Divergence appears at the start: initial low/high bounds were unclear.';
  } else if (missing[0].criterion === 'final_index') {
    divergencePoint = 'Divergence appears at the conclusion: the final index was missing or incorrect.';
  } else {
    divergencePoint =
      'Divergence appears when stating how many middle elements were inspected.';
  }

  const nextStep = pickNextStep(missing.map((m) => m.criterion), onlyOffTopic, !missing.length);

  return {
    label,
    explanation,
    understood,
    gap,
    divergencePoint,
    evidence,
    nextStep,
    misconceptionTag: onlyOffTopic ? 'ambiguous_reasoning' : misconceptionTag,
  };
}

function humanCriterion(c: string): string {
  const map: Record<string, string> = {
    initial_bounds: 'Initial low/high boundaries',
    middle_sequence: 'Middle-index sequence',
    boundary_updates: 'Correct boundary updates',
    final_index: 'Final index',
    mids_inspected: 'Number of middle elements inspected',
  };
  return map[c] ?? c;
}

function pickNextStep(missing: string[], onlyOffTopic: boolean, complete: boolean): string {
  if (onlyOffTopic) {
    return 'Start a new run and explain the first middle-index calculation for this array before continuing.';
  }
  if (complete) {
    return 'Extension: trace Binary Search on the same array for a target that is absent (for example, 6) until low > high.';
  }
  if (missing.includes('middle_sequence') || missing.includes('initial_bounds')) {
    return 'Practice computing mid = floor((low + high) / 2) for the first iteration and comparing array[mid] with 31.';
  }
  if (missing.includes('boundary_updates')) {
    return 'Revisit why one half can be discarded after each comparison, then rewrite the low/high updates for every iteration.';
  }
  if (missing.includes('final_index') || missing.includes('mids_inspected')) {
    return 'Finish the trace carefully: state the final index and count how many middle elements you inspected.';
  }
  return 'Retry the full trace focusing on the component you missed, then attempt an absent-target extension.';
}
