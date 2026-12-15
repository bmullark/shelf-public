import type { GuestFilter, GuestSummary, RsvpStatus, SubListSummary, Task } from '../types';
import { subListOf } from './subLists';

/** A guest's reply. Rows added by hand (no RSVP yet) count as unanswered. */
export const guestStatus = (task: Pick<Task, 'rsvp'>): RsvpStatus => task.rsvp?.status ?? 'pending';

export const GUEST_STATUS_LABEL: Record<RsvpStatus, string> = {
  yes: 'Yes',
  no: 'No',
  pending: 'Unanswered',
};

/** Attending guests with a dietary requirement (decliners' notes don't matter). */
export const hasDietaryNeed = (task: Pick<Task, 'rsvp'>): boolean =>
  guestStatus(task) === 'yes' && Boolean(task.rsvp?.dietary?.trim());

export const summariseGuests = (guests: Pick<Task, 'rsvp'>[]): GuestSummary => {
  const summary: GuestSummary = { total: guests.length, yes: 0, no: 0, pending: 0, dayAfter: 0, dietary: 0 };
  for (const guest of guests) {
    const status = guestStatus(guest);
    summary[status] += 1;
    if (status === 'yes' && guest.rsvp?.dayAfter) summary.dayAfter += 1;
    if (hasDietaryNeed(guest)) summary.dietary += 1;
  }
  return summary;
};

export const filterGuests = <T extends Pick<Task, 'rsvp'>>(guests: T[], filter: GuestFilter): T[] => {
  if (filter === 'all') return guests;
  if (filter === 'dietary') return guests.filter(hasDietaryNeed);
  return guests.filter((g) => guestStatus(g) === filter);
};

/** Party by party (so families stay together), then by name. Guests with no party go last. */
export const sortGuests = <T extends Pick<Task, 'rsvp' | 'title'>>(guests: T[]): T[] =>
  [...guests].sort((a, b) => {
    const pa = a.rsvp?.party || '';
    const pb = b.rsvp?.party || '';
    if (pa !== pb) {
      if (!pa) return 1;
      if (!pb) return -1;
      return pa.localeCompare(pb);
    }
    return a.title.localeCompare(b.title);
  });

/** The filter chips, with counts, in display order. */
export const guestFilterOptions = (summary: GuestSummary): { value: GuestFilter; label: string; count: number }[] => [
  { value: 'all', label: 'All', count: summary.total },
  { value: 'yes', label: GUEST_STATUS_LABEL.yes, count: summary.yes },
  { value: 'no', label: GUEST_STATUS_LABEL.no, count: summary.no },
  { value: 'pending', label: GUEST_STATUS_LABEL.pending, count: summary.pending },
  { value: 'dietary', label: 'Dietary', count: summary.dietary },
];

/** "24 yes · 3 no · 13 unanswered" */
export const guestSummaryLine = (s: GuestSummary): string =>
  s.total === 0 ? 'No guests yet' : `${s.yes} yes · ${s.no} no · ${s.pending} unanswered`;

/** Each party's message, once per party, newest reply first. */
export const partyNotes = (guests: Pick<Task, 'rsvp'>[]): { party: string; note: string }[] => {
  const seen = new Map<string, { party: string; note: string; at: string }>();
  for (const g of guests) {
    const note = g.rsvp?.note?.trim();
    if (!note) continue;
    const party = g.rsvp?.party || '';
    if (!seen.has(party)) seen.set(party, { party, note, at: g.rsvp?.respondedAt ?? '' });
  }
  return [...seen.values()].sort((a, b) => b.at.localeCompare(a.at)).map(({ party, note }) => ({ party, note }));
};

/**
 * Separates the rows that open a guest list (shown as guest list panels) from
 * the rest of an event's tasks.
 */
export const splitGuestListLinks = <T extends Pick<Task, 'subList'>>(tasks: T[]): { guestLists: SubListSummary[]; rest: T[] } => {
  const guestLists: SubListSummary[] = [];
  const rest: T[] = [];
  for (const task of tasks) {
    const sub = subListOf(task);
    if (sub?.type === 'guests') guestLists.push(sub);
    else rest.push(task);
  }
  return { guestLists, rest };
};

/** "Never used", "Used just now", "Used 5 min ago", "Used 3 h ago", "Used 2 Dec". */
export const tokenLastUsedLabel = (lastUsedAt: string | null, now: Date = new Date()): string => {
  if (!lastUsedAt) return 'Never used';
  const used = new Date(lastUsedAt);
  const minutes = Math.floor((now.getTime() - used.getTime()) / 60000);
  if (minutes < 1) return 'Used just now';
  if (minutes < 60) return `Used ${minutes} min ago`;
  if (minutes < 24 * 60) return `Used ${Math.floor(minutes / 60)} h ago`;
  return `Used ${used.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
};
