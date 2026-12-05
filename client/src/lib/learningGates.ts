/** Unlock rules for post-assessment learning layers (never mutate official report). */

export type JourneyStep = 'understand' | 'tutor' | 'visual' | 'confirm' | 'practice';

export const JOURNEY_STEPS: Array<{ id: JourneyStep; label: string }> = [
  { id: 'understand', label: 'Understand' },
  { id: 'tutor', label: 'Tutor' },
  { id: 'visual', label: 'Visual' },
  { id: 'confirm', label: 'Confirm' },
  { id: 'practice', label: 'Practice' },
];

/** Official/attested server solution for Visual (after reveal or completed run). */
export function visualTutorUnlocked(solutionRevealed: boolean, runCompleted: boolean): boolean {
  return solutionRevealed || runCompleted;
}

/** Practice Arena drills are always available (client-local; never mutate official report). */
export function practiceArenaUnlocked(_runCompleted?: boolean): boolean {
  return true;
}

/**
 * Prefer attested server solution when unlocked; otherwise Visual Tutor uses a
 * client-side walkthrough so the animation is always interactive.
 */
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
  /** Active center tab in the tutor workspace */
  workspaceTab?: 'canvas' | 'visual' | 'code';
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
    if (ctx.workspaceTab === 'visual' || ctx.solutionRevealed) return 'visual';
    return 'tutor';
  }
  return 'understand';
}

/** Steps the learner may jump to. Visual/Confirm/Practice are always reachable as shortcuts. */
export function journeyStepReachable(
  step: JourneyStep,
  _ctx: JourneyContext,
): boolean {
  switch (step) {
    case 'understand':
    case 'tutor':
    case 'visual':
    case 'confirm':
    case 'practice':
      return true;
    default:
      return false;
  }
}
