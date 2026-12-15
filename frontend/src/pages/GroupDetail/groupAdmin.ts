import { isGroupAdmin } from '@indy-kitty/shared';
import type { Group, GroupType } from '@indy-kitty/shared';

export const GROUP_TYPE_LABELS: Record<GroupType, string> = {
  household: 'Household',
  family: 'Family',
  friends: 'Friends',
  organisation: 'Organisation',
};

export const GROUP_TYPE_OPTIONS = (Object.keys(GROUP_TYPE_LABELS) as GroupType[]).map((value) => ({ value, label: GROUP_TYPE_LABELS[value] }));

const idOf = (ref: unknown): string => (typeof ref === 'string' ? ref : String((ref as { _id?: string })?._id ?? ''));

export const ownerOf = (group: Group): string => idOf(group.owner);

/** The admin ids after promoting or demoting `userId`. The owner always stays an admin. */
export function toggledAdmins(group: Group, userId: string): string[] {
  const admins = (group.admins as unknown[]).map(idOf);
  if (userId === ownerOf(group)) return admins;
  return admins.includes(userId) ? admins.filter((id) => id !== userId) : [...admins, userId];
}

/** Admins manage everyone except the owner. */
export const canManage = (group: Group, me: string, target: string): boolean =>
  isGroupAdmin(group, me) && target !== ownerOf(group);
