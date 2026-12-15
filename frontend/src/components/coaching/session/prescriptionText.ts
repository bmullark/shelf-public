import type { SessionExerciseBreakdown } from '@indy-kitty/shared';

/** "3 × 8 · RPE 8 · tempo 3011 · 90s rest" — omits anything not prescribed. */
export function prescriptionText({ prescription: p }: Pick<SessionExerciseBreakdown, 'prescription'>): string {
  return [
    p.sets && p.reps ? `${p.sets} × ${p.reps}` : p.reps || (p.sets ? `${p.sets} sets` : null),
    p.rpe ? `RPE ${p.rpe}` : null,
    p.tempo ? `tempo ${p.tempo}` : null,
    p.restSeconds ? `${p.restSeconds}s rest` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export const SECTION_TITLES: Record<SessionExerciseBreakdown['section'], string> = {
  warmup: 'Warm-up',
  exercise: 'Main',
  cooldown: 'Cool-down',
};
