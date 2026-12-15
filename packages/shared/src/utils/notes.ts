import type { List, Note, NoteVisibility, User } from '../types';

type NoteList = Pick<List, 'name' | 'owner' | 'members'> & Partial<Pick<List, 'admins' | 'assignment'>>;

const idOf = (ref: User | string | null | undefined): string | null =>
  ref == null ? null : typeof ref === 'string' ? ref : ref._id;

const isCoachCopy = (list?: Partial<Pick<List, 'assignment'>> | null) => Boolean(list?.assignment?.trainerClient);

/** Notes start private, except on a coach's programme copy where the coach is meant to see them. */
export const defaultNoteVisibility = (list?: Partial<Pick<List, 'assignment'>> | null): NoteVisibility =>
  isCoachCopy(list) ? 'shared' : 'private';

/** How many people are on a list, its owner included. */
export const listPeopleCount = (list: Pick<List, 'owner' | 'members'>): number =>
  new Set([idOf(list.owner), ...(list.members as (User | string)[]).map(idOf)].filter(Boolean)).size;

/** "Only me" vs everyone only means something on a list other people are on (or a coach's copy). */
export const noteVisibilityApplies = (list?: Pick<List, 'owner' | 'members'> & Partial<Pick<List, 'assignment'>> | null): boolean =>
  Boolean(list && (isCoachCopy(list) || listPeopleCount(list) > 1));

/** Who a shared note on `list` reaches, for the visibility switch. */
export const sharedNoteAudience = (list?: NoteList | null): string => {
  if (!list) return 'Everyone on the list';
  if (isCoachCopy(list)) return 'You and your coach';
  return `Everyone on ${list.name} (${listPeopleCount(list)})`;
};

export const isNoteAuthor = (note: Pick<Note, 'author'>, userId?: string | null): boolean =>
  !!userId && note.author._id === userId;

/** Mirrors the server: authors, or the list's owner/admins for a shared note. */
export const canDeleteNote = (
  note: Pick<Note, 'author' | 'visibility'>,
  list: Pick<List, 'owner'> & Partial<Pick<List, 'admins'>> | null | undefined,
  userId?: string | null
): boolean => {
  if (!userId) return false;
  if (isNoteAuthor(note, userId)) return true;
  if (note.visibility !== 'shared' || !list) return false;
  return idOf(list.owner) === userId || ((list.admins ?? []) as (User | string)[]).some((a) => idOf(a) === userId);
};

/** A list's own notes, leaving out those on its items. */
export const listLevelNotes = (notes: Note[]): Note[] => notes.filter((n) => !n.task);

/** Where a note goes when none is picked: the user's own "To Do" list. */
export const defaultNoteList = <T extends Pick<List, 'isDefault' | 'type'>>(lists: T[]): T | null =>
  lists.find((l) => l.isDefault && l.type === 'standard') ?? null;

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "14:05" today, "Yesterday", else "3 Dec" (with the year when it isn't this year). */
export const noteDateLabel = (iso: string, now: Date = new Date()): string => {
  const d = new Date(iso);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((day(now) - day(d)) / 86_400_000);
  if (diffDays === 0) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (diffDays === 1) return 'Yesterday';
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
};
