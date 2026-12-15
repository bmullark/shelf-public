import type { List } from '../types';

const idOf = (ref: unknown): string | null => {
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  return (ref as { _id?: string })._id ?? null;
};

/**
 * Whether this user may change a workout programme: rename it, describe it, and
 * add, remove, reorder or edit its sessions and exercises. Mirrors the server's
 * rule (backend/src/utils/programmeAccess.js). A client's copy of a coach's
 * programme is editable unless the coach turned `clientCanEdit` off; editing the
 * copy never changes the coach's template.
 */
export const canEditProgramme = (list: List, userId: string | null | undefined): boolean => {
  if (!userId) return false;
  if (idOf(list.owner) === userId) return true;
  if ((list.admins ?? []).some((a) => idOf(a) === userId)) return true;
  if (!(list.members ?? []).some((m) => idOf(m) === userId)) return false;
  return list.assignment?.trainerClient ? list.assignment.clientCanEdit !== false : true;
};

/** A copy of a programme this coach assigned to a client: it lives under the client, not with the coach's own lists. */
export const isCoachClientCopy = (list: Pick<List, 'owner' | 'assignment'>, userId: string | null | undefined): boolean =>
  !!userId && !!list.assignment?.trainerClient && idOf(list.owner) === userId;
