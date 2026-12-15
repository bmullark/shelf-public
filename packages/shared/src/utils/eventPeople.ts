import type { AttendanceStatus, SubListType, List, SubListSummary, Task, User } from '../types';
import { subListOf } from './subLists';
import { recurrenceLabel } from './recurrence';

const idOf = (v: User | string | null | undefined): string => (!v ? '' : typeof v === 'string' ? v : v._id);
const userOf = (v: User | string): User | null => (typeof v === 'string' ? null : v);

/** One person on an event, as the event overview shows them. */
export interface EventPerson {
  id: string;
  user: User | null;
  status: AttendanceStatus;
  isOrganiser: boolean;
  isAdmin: boolean;
}

const STATUS_ORDER: Record<AttendanceStatus, number> = { going: 0, maybe: 1, invited: 2, declined: 3 };

/**
 * Everyone on an event: the organiser, every member (with their reply; members
 * added before attendance existed count as going) and people who declined (no
 * longer members, but kept so organisers see the answer). Organiser first, then
 * going → maybe → invited → declined.
 */
export const eventPeople = (list: Pick<List, 'owner' | 'members' | 'admins' | 'attendance'>): EventPerson[] => {
  const replies = new Map((list.attendance ?? []).map((a) => [idOf(a.user), a]));
  const admins = new Set((list.admins as (User | string)[]).map(idOf));
  const ownerId = idOf(list.owner);
  const people = new Map<string, EventPerson>();
  const add = (ref: User | string, status: AttendanceStatus) => {
    const id = idOf(ref);
    if (!id || people.has(id)) return;
    const reply = replies.get(id);
    people.set(id, {
      id,
      user: userOf(ref) ?? (reply ? userOf(reply.user) : null),
      status: id === ownerId ? 'going' : status,
      isOrganiser: id === ownerId,
      isAdmin: id === ownerId || admins.has(id),
    });
  };
  add(list.owner, 'going');
  for (const m of list.members as (User | string)[]) add(m, replies.get(idOf(m))?.status ?? 'going');
  for (const a of list.attendance ?? []) if (a.status === 'declined') add(a.user, 'declined');
  return [...people.values()].sort(
    (a, b) => Number(b.isOrganiser) - Number(a.isOrganiser) || STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  );
};

/** Can this person run the event (organiser or admin): edit it, add people and shared lists? */
export const isEventAdmin = (list: Pick<List, 'owner' | 'members' | 'admins' | 'attendance'>, userId: string | undefined): boolean =>
  Boolean(userId) && eventPeople(list).some((p) => p.id === userId && p.isAdmin);

/** Counts for the people summary ("4 going · 1 maybe · 2 invited"). */
export const attendanceCounts = (people: EventPerson[]): Record<AttendanceStatus, number> => {
  const counts: Record<AttendanceStatus, number> = { going: 0, maybe: 0, invited: 0, declined: 0 };
  for (const p of people) counts[p.status] += 1;
  return counts;
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  going: 'Going',
  maybe: 'Maybe',
  invited: 'Invited',
  declined: 'Can’t go',
};

/** "4 going · 1 maybe · 2 invited": the replies, skipping any with nobody. */
export const attendanceSummary = (people: EventPerson[]): string => {
  const counts = attendanceCounts(people);
  return (['going', 'maybe', 'invited', 'declined'] as const)
    .filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${ATTENDANCE_LABELS[s].toLowerCase()}`)
    .join(' · ');
};

/** The event overview's sections: lists it opens, build-up (recurring) tasks, one-off tasks. */
export const partitionEventTasks = <T extends Pick<Task, 'subList' | 'recurrence'>>(
  tasks: T[]
): { lists: { task: T; list: SubListSummary }[]; buildUp: T[]; tasks: T[] } => {
  const out = { lists: [] as { task: T; list: SubListSummary }[], buildUp: [] as T[], tasks: [] as T[] };
  for (const task of tasks) {
    const list = subListOf(task);
    if (list) out.lists.push({ task, list });
    else if (task.recurrence) out.buildUp.push(task);
    else out.tasks.push(task);
  }
  return out;
};

/**
 * "Sat 13 Dec, 19:00 – 23:00", "Sat 13 Dec – Mon 15 Dec", "Sat 13 Dec (all day)".
 * Null for an undated event.
 */
export const eventWhenLabel = (list: Pick<List, 'deadline' | 'endsAt' | 'allDay'>, locale?: string): string | null => {
  if (!list.deadline) return null;
  const start = new Date(list.deadline);
  const end = list.endsAt ? new Date(list.endsAt) : null;
  const day = (d: Date) => d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const time = (d: Date) => d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  const sameDay = end && start.toDateString() === end.toDateString();
  if (list.allDay) return end && !sameDay ? `${day(start)} – ${day(end)}` : `${day(start)} (all day)`;
  if (!end) return `${day(start)}, ${time(start)}`;
  if (sameDay) return `${day(start)}, ${time(start)} – ${time(end)}`;
  return `${day(start)}, ${time(start)} – ${day(end)}, ${time(end)}`;
};

/** Suggested name for a new list on an event, e.g. "Declan's dinner shopping". */
export const suggestedListName = (eventName: string, listType: SubListType, isPrivate: boolean): string => {
  if (isPrivate) return 'My to-do';
  if (listType === 'shopping') return `${eventName} shopping`;
  return `${eventName} to-do`;
};

/** "Repeats weekly, daily until the event", for the build-up section. */
export const buildUpHint = (tasks: Pick<Task, 'recurrence'>[]): string => {
  const cadence = [...new Set(tasks.map((t) => recurrenceLabel(t.recurrence)).filter(Boolean))];
  return `Repeats ${cadence.join(', ').toLowerCase()} until the event`;
};

/** Events you've been invited to and haven't answered yet. */
export const pendingInvitations = <T extends Pick<List, 'type' | 'attendance'>>(lists: T[], userId: string | undefined): T[] =>
  !userId
    ? []
    : lists.filter((l) => l.type === 'event' && (l.attendance ?? []).some((a) => idOf(a.user) === userId && a.status === 'invited'));
