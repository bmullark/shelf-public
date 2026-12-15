import type { List } from '@indy-kitty/shared';

/**
 * A brand-new user: nothing planned and no lists beyond the two created at
 * signup (To Do + Messages), whether their own or shared with them. Today shows
 * the welcome hero instead of empty plan sections.
 */
export const isFirstRun = (lists: List[], plannedCount: number): boolean =>
  plannedCount === 0 && lists.every((l) => l.isDefault);
