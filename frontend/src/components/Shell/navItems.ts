import type { List } from '@indy-kitty/shared';

export interface NavItem {
  to: string;
  label: string;
  /** Second key of the `g` jump chord (`g o` → Overview). */
  jump?: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { to: '/overview', label: 'Overview', jump: 'o' },
  { to: '/home', label: 'Today', jump: 't' },
  { to: '/week', label: 'Your week', jump: 'w' },
  { to: '/calendar', label: 'Calendar', jump: 'c' },
  { to: '/tasks', label: 'All tasks', jump: 'a' },
  { to: '/circle', label: 'Circle', jump: 'i' },
];

export const LISTS_NAV: NavItem = { to: '/lists', label: 'All lists', jump: 'l' };

export const GROUPS_NAV: NavItem = { to: '/groups', label: 'All groups', jump: 'p' };

export const COACHING_NAV: NavItem[] = [
  { to: '/clients', label: 'Clients', jump: 'k' },
  { to: '/programmes', label: 'Programmes' },
  { to: '/exercises', label: 'Exercises' },
];

export const USER_MENU_NAV: NavItem[] = [
  { to: '/workouts', label: 'Workouts' },
  { to: '/template-bank', label: 'Templates' },
  { to: '/archive', label: 'Archive' },
  { to: '/settings', label: 'Settings', jump: 's' },
];

/** `g` + key → path, for every item that has a jump key. */
export const jumpTargets = (items: NavItem[]): Record<string, string> =>
  Object.fromEntries(items.filter((i) => i.jump).map((i) => [i.jump as string, i.to]));

const groupIdOf = (list: List): string | null =>
  !list.group ? null : typeof list.group === 'string' ? list.group : list.group._id;

/** Lists shared with a group, by group id. */
export function listsByGroup(lists: List[]): Map<string, List[]> {
  const out = new Map<string, List[]>();
  for (const list of lists) {
    const id = groupIdOf(list);
    if (id && !list.parentList) out.set(id, [...(out.get(id) ?? []), list]);
  }
  return out;
}
