import { idOf, type List, type Task, type User, type WorkoutSession } from '@indy-kitty/shared';

export { idOf };

/** True when the list is a trainer's per-client copy that this user does not own. */
export const isAssignedToMe = (list: List, userId: string | undefined): boolean =>
  Boolean(list.assignment?.trainerClient) && idOf(list.owner) !== userId;

/** The coach's name on an assigned programme, from the populated list owner. */
export const coachNameOf = (list: List): string | null => {
  const owner = list.owner as User | string;
  return typeof owner === 'object' && owner?.name ? owner.name : null;
};

/**
 * The programme to show on Today: the newest current programme a coach assigned
 * to this user, else the programme of the user's most recent workout.
 */
export const pickTrainingProgramme = (
  lists: List[],
  userId: string | undefined,
  lastWorkoutPhaseId: string | null,
): List | null => {
  const assigned = lists
    .filter((l) => l.type === 'workout' && isAssignedToMe(l, userId) && l.assignment?.status !== 'past')
    .sort((a, b) => (b.assignment?.assignedAt ?? '').localeCompare(a.assignment?.assignedAt ?? ''));
  if (assigned.length > 0) return assigned[0];
  if (!lastWorkoutPhaseId) return null;
  return lists.find((l) => l._id === lastWorkoutPhaseId && l.type === 'workout') ?? null;
};

/**
 * The session to do next: the one after the most recently completed session in
 * programme order (wrapping round), or the first session if none were done yet.
 */
export const pickNextSession = (sessions: Task[], lastCompleted: WorkoutSession | null): Task | null => {
  if (sessions.length === 0) return null;
  const lastDayId = idOf(lastCompleted?.workoutDay);
  const index = sessions.findIndex((s) => s._id === lastDayId);
  if (index === -1) return sessions[0];
  return sessions[(index + 1) % sessions.length];
};

/**
 * The next session in rotation that isn't already planned (wrapping round), so
 * the planners can offer A, then B, then C. Null once every session is planned.
 */
export const pickNextUnplanned = (
  sessions: Task[],
  lastCompleted: WorkoutSession | null,
  plannedIds: Set<string>,
): Task | null => {
  const first = pickNextSession(sessions, lastCompleted);
  if (!first) return null;
  const start = sessions.indexOf(first);
  for (let i = 0; i < sessions.length; i += 1) {
    const candidate = sessions[(start + i) % sessions.length];
    if (!plannedIds.has(candidate._id)) return candidate;
  }
  return null;
};

/** A programme session: a top-level task on a workout list (not an exercise). */
export const isWorkoutSession = (task: Task, lists: List[]): boolean => {
  if (task.parent) return false;
  const listId = idOf(task.list);
  return Boolean(listId) && lists.some((l) => l._id === listId && l.type === 'workout');
};

/** "today" / "yesterday" / "N days ago" for the last-trained line. */
export const daysAgoLabel = (iso: string | Date | undefined, now: Date = new Date()): string | null => {
  if (!iso) return null;
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
};

/**
 * Today only shows the training card when a coach has handed over a programme
 * the client hasn't started: no completed or in-progress session, and not
 * already on today's plan. Regular training lives on the plan, not a banner.
 */
export const shouldShowTrainingCard = (opts: {
  coachName: string | null;
  hasTrained: boolean;
  isResuming: boolean;
  isPlannedToday: boolean;
}): boolean => Boolean(opts.coachName) && !opts.hasTrained && !opts.isResuming && !opts.isPlannedToday;
