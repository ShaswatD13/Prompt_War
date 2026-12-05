import {
  buildConceptForPractice,
  getPracticeDef,
  publicPracticeFromId,
  type PracticeId,
} from './practiceProblems.js';

/** Primary Concept Card practice (backward-compatible exports). */
export const PRACTICE_ARRAY = getPracticeDef('primary').array;
export const PRACTICE_TARGET = getPracticeDef('primary').target;

export const conceptCard = buildConceptForPractice('primary');

export const publicPractice = publicPracticeFromId('primary');

export function conceptFor(practiceId: PracticeId = 'primary') {
  return buildConceptForPractice(practiceId);
}

export function publicPracticeFor(practiceId: PracticeId = 'primary') {
  return publicPracticeFromId(practiceId);
}
