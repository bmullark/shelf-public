/**
 * Pure helpers behind {@link MuscleGroupSelect}. Kept free of React Native imports
 * so the selection/dedup rules can be unit-tested directly. All matching is
 * case-insensitive so "Chest" and "chest" are treated as the same group — the
 * whole point of the picker is to stop typo duplicates entering the bank.
 */

const norm = (s: string) => s.trim().toLowerCase();

/** Suggestions to offer: bank options not already selected, filtered by query. */
export function filterMuscleSuggestions(
  options: string[],
  selected: string[],
  query: string,
  limit = 8,
): string[] {
  const q = norm(query);
  const selectedSet = new Set(selected.map(norm));
  return options
    .filter((o) => !selectedSet.has(norm(o)))
    .filter((o) => !q || norm(o).includes(q))
    .slice(0, limit);
}

/**
 * Whether the typed text should be offered as a brand-new group: non-empty and
 * not already an existing option or an existing selection (case-insensitive).
 */
export function canAddMuscleGroup(options: string[], selected: string[], query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return false;
  const q = norm(trimmed);
  if (selected.some((s) => norm(s) === q)) return false;
  if (options.some((o) => norm(o) === q)) return false;
  return true;
}

/** Add a group to the selection, ignoring blanks and case-insensitive duplicates. */
export function addMuscleGroup(selected: string[], group: string): string[] {
  const clean = group.trim();
  if (!clean) return selected;
  if (selected.some((s) => norm(s) === norm(clean))) return selected;
  return [...selected, clean];
}
