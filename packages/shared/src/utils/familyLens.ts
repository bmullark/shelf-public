/** Pure helpers for the family lens: who's doing what across a group (docs/features/family-lens.md). */
import type { CheckStatus, CheckTarget, GroupScheduleResponse, LedgerPerson, PersonSchedule, Task, TaskRotation } from '../types';
import { bucketByDay, dayKey, dayKeyForValue, type CalendarDayItems } from './calendar';

const idOf = (ref: unknown): string => (typeof ref === 'string' ? ref : String((ref as { _id?: string })?._id ?? ''));

/** Every member's week: dated tasks and (non-cancelled) event occurrences by day, plus routines. */
export function scheduleByPerson(schedule: GroupScheduleResponse): PersonSchedule[] {
  const rows = new Map<string, PersonSchedule>(schedule.members.map((person) => [person._id, { person, days: {}, routines: [] }]));
  const day = (personId: string, key: string) => {
    const row = rows.get(personId);
    if (!row) return null;
    return (row.days[key] ??= { tasks: [], occurrences: [] });
  };

  for (const task of schedule.tasks) {
    const key = dayKeyForValue(task.deadline) ?? dayKeyForValue(task.startTime);
    if (!key) continue;
    for (const a of task.assignees ?? []) day(idOf(a), key)?.tasks.push(task);
  }
  for (const occ of schedule.occurrences) {
    if (occ.status === 'cancelled') continue;
    const key = dayKey(new Date(occ.start));
    for (const a of occ.event.assignees ?? []) day(idOf(a), key)?.occurrences.push(occ);
  }
  for (const task of schedule.routines) {
    for (const a of task.assignees ?? []) rows.get(idOf(a))?.routines.push(task);
  }
  return [...rows.values()];
}

/** Rotas among the routines, for the rota panel. */
export const rotasOf = (routines: Task[]): (Task & { rotation: TaskRotation })[] =>
  routines.filter((t): t is Task & { rotation: TaskRotation } => !!t.rotation && t.rotation.members.length >= 2);

/** The rota's people in turn order, starting with whoever's turn it is. */
export function rotaOrder(rotation: TaskRotation): LedgerPerson[] {
  const people = rotation.members.filter((m): m is LedgerPerson => typeof m === 'object');
  const n = people.length;
  if (!n) return [];
  const start = ((rotation.turn % n) + n) % n;
  return people.map((_, i) => people[(start + i) % n]);
}

/** The rotation with the turn passed on (what "skip to next" saves). */
export const nextTurn = (rotation: TaskRotation): { members: string[]; turn: number } => ({
  members: rotation.members.map(idOf),
  turn: (rotation.turn + 1) % rotation.members.length,
});

export const checkTarget = (task: Task): CheckTarget | null =>
  task.checkOf && typeof task.checkOf === 'object' ? task.checkOf : null;

/** Where a check stands, or null for an ordinary task. */
export function checkStatus(task: Task): CheckStatus | null {
  const target = checkTarget(task);
  if (!target) return null;
  if (task.state === 'done') return 'checked';
  return target.state === 'done' ? 'ready' : 'waiting';
}

/** A ready-made check task for a parent: same list and due date, pointing at the child's task. */
export function newCheckTask(target: Task, checker: string): Partial<Task> {
  const who = (target.assignees as unknown[]).filter((a): a is LedgerPerson => typeof a === 'object' && a !== null).map((a) => a.name.split(' ')[0]);
  return {
    title: `Check ${who.length ? `${who.join(' & ')}’s ` : ''}${target.title}`,
    list: idOf(target.list),
    deadline: target.deadline,
    assignees: [checker],
    checkOf: target._id,
  };
}

/**
 * The group's dated things as calendar day buckets (for a month grid), each titled
 * with who does it after the title (narrow cells cut the end off): "Piano lesson · Mia & Claire".
 */
export function scheduleDayBuckets(schedule: GroupScheduleResponse): Record<string, CalendarDayItems> {
  const first = new Map(schedule.members.map((m) => [m._id, m.name.split(' ')[0]]));
  const who = (refs: unknown[] | undefined) => {
    const names = (refs ?? []).map((r) => first.get(idOf(r))).filter((n): n is string => !!n);
    return names.length ? ` · ${names.join(' & ')}` : '';
  };
  const tasks = schedule.tasks.map((t) => ({ ...t, title: `${t.title}${who(t.assignees)}` }));
  const occurrences = schedule.occurrences.map((o) => ({ ...o, event: { ...o.event, title: `${o.event.title}${who(o.event.assignees)}` } }));
  return bucketByDay([], tasks, occurrences);
}
