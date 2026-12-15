import type { Task, ExerciseRef } from './types';

/** The `_id` of a log's exercise reference, whether raw id or populated object. */
export function exerciseRefId(ref?: ExerciseRef | null): string | null {
  if (!ref) return null;
  return typeof ref === 'string' ? ref : ref._id ?? null;
}

/** The `title` of a populated exercise reference, or null if unpopulated. */
export function exerciseRefTitle(ref?: ExerciseRef | null): string | null {
  if (!ref || typeof ref === 'string') return null;
  return ref.title ?? null;
}

/**
 * Exercise-bank equipment is seeded into the template `description` as a trailing
 * `"… Equipment: barbell."` clause (see
 * `backend/src/scripts/seed-exercise-bank.js`), not a structured field. These
 * helpers parse it back out so a picker can filter the bank by what a gym
 * actually has.
 */
export function parseEquipment(description?: string): string | null {
  if (!description) return null;
  const match = description.match(/Equipment:\s*([^.]+)\./i);
  return match ? match[1].trim() : null;
}

/**
 * Equipment for an exercise template: the structured
 * `metadata.workout.equipment` if present, otherwise parsed from the prose
 * `description`. Newly-created exercises store it structurally; the seeded bank
 * still carries it in the description, so both remain filterable.
 */
export function exerciseEquipment(task: Pick<Task, 'metadata' | 'description'>): string | null {
  const structured = task.metadata?.workout?.equipment;
  if (typeof structured === 'string' && structured.trim()) return structured.trim();
  return parseEquipment(task.description);
}

/** Distinct equipment values present across the given templates, sorted. */
export function collectEquipment(templates: Task[]): string[] {
  const set = new Set<string>();
  for (const t of templates) {
    const eq = exerciseEquipment(t);
    if (eq) set.add(eq);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Structured muscle groups set on an exercise template's workout metadata (e.g.
 * ["chest", "triceps"]). Reads the canonical `muscleGroups` array, falling back
 * to the legacy singular `muscleGroup` for un-backfilled templates. Returns an
 * empty array when unset — unlike equipment there is no reliable prose fallback,
 * so filtering depends on the structured field being populated (seed + backfill).
 */
export function exerciseMuscleGroups(task: Pick<Task, 'metadata'>): string[] {
  const workout = task.metadata?.workout;
  const many = workout?.muscleGroups;
  if (Array.isArray(many)) {
    const cleaned = many.map((m) => String(m).trim()).filter(Boolean);
    if (cleaned.length) return cleaned;
  }
  const single = workout?.muscleGroup;
  return typeof single === 'string' && single.trim() ? [single.trim()] : [];
}

/** First muscle group for an exercise template, or null. */
export function exerciseMuscleGroup(task: Pick<Task, 'metadata'>): string | null {
  return exerciseMuscleGroups(task)[0] ?? null;
}

/** Distinct muscle groups present across the given templates, sorted. */
export function collectMuscleGroups(templates: Task[]): string[] {
  const set = new Set<string>();
  for (const t of templates) {
    for (const mg of exerciseMuscleGroups(t)) set.add(mg);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
