/** Unlock rules for post-assessment learning layers (never mutate official report). */

export type JourneyStep = 'understand' | 'tutor' | 'visual' | 'confirm' | 'practice';

export const JOURNEY_STEPS: Array<{ id: JourneyStep; label: string }> = [
  { id: 'understand', label: 'Understand' },
  { id: 'tutor', label: 'Tutor' },
  { id: 'visual', label: 'Visual' },
  { id: 'confirm', label: 'Confirm' },
  { id: 'practice', label: 'Practice' },
];

export function visualTutorUnlocked(solutionRevealed: boolean, runCompleted: boolean): boolean {
  return solutionRevealed || runCompleted;
}

/** Practice Arena drills are always available (client-local; never mutate official report). */
export function practiceArenaUnlocked(_runCompleted?: boolean): boolean {
  return true;
}

/** Locked Visual Tutor must not drive ArrayViz with a reference solution. */
export function visualTutorSolutionProp(
  unlocked: boolean,
  solution: unknown,
): unknown | null {
  return unlocked ? solution : null;
}

export interface JourneyContext {
  screen: 'landing' | 'concept' | 'workspace' | 'arena';
  runCompleted: boolean;
  solutionRevealed: boolean;
  /** Client-local: learner finished Confirm phase correctly */
  confirmPassed?: boolean;
}

/** Which journey step is currently active for the rail highlight. */
export function journeyStep(ctx: JourneyContext): JourneyStep {
  if (ctx.screen === 'concept' || ctx.screen === 'landing') return 'understand';
  if (ctx.screen === 'arena') {
    return ctx.confirmPassed ? 'practice' : 'confirm';
  }
  if (ctx.screen === 'workspace') {
    if (ctx.runCompleted) {
      return ctx.confirmPassed ? 'practice' : 'confirm';
    }
    if (ctx.solutionRevealed) return 'visual';
    return 'tutor';
  }
  return 'understand';
}

/** Steps the learner may jump to. Confirm/Practice are always reachable as a shortcut. */
export function journeyStepReachable(
  step: JourneyStep,
  ctx: JourneyContext,
): boolean {
  const visualOk = visualTutorUnlocked(ctx.solutionRevealed, ctx.runCompleted);
  switch (step) {
    case 'understand':
      return true;
    case 'tutor':
      return true;
    case 'visual':
      return visualOk;
    case 'confirm':
      return true;
    case 'practice':
      return true;
    default:
      return false;
  }
}
