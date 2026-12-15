import type { ExerciseDraft } from '@indy-kitty/shared';

/** "3 × 12/10/8 · 60s rest · RPE 8/9/10 · tempo 4011" */
export function prescriptionSummary(ex: ExerciseDraft): string {
  const rpe = ex.carried?.rpe && parseInt(ex.carried.rpe, 10) === ex.rpe ? ex.carried.rpe : String(ex.rpe);
  return [
    `${ex.sets} × ${ex.reps}`,
    ex.rest ? `${ex.rest}s rest` : null,
    `RPE ${rpe}`,
    ex.tempo ? `tempo ${ex.tempo}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
