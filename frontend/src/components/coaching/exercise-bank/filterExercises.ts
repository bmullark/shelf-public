import { exerciseEquipment, exerciseMuscleGroups } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';

export interface ExerciseFilter {
  query: string;
  equipment: string | null;
  muscle: string | null;
}

export const EMPTY_FILTER: ExerciseFilter = { query: '', equipment: null, muscle: null };

/** Bank templates matching a search + equipment + muscle filter, sorted by title. */
export function filterExercises(templates: Task[], filter: ExerciseFilter): Task[] {
  const q = filter.query.trim().toLowerCase();
  return templates
    .filter((t) => {
      const equipment = exerciseEquipment(t);
      const muscles = exerciseMuscleGroups(t);
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (equipment?.toLowerCase().includes(q) ?? false) ||
        muscles.some((m) => m.toLowerCase().includes(q));
      return (
        matchesQuery &&
        (!filter.equipment || equipment === filter.equipment) &&
        (!filter.muscle || muscles.includes(filter.muscle))
      );
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}
