import type { List, ListType } from '@indy-kitty/shared';
import { LIST_CATEGORY_ORDER, listCategory } from './listCategories';
import { isAssignedToMe } from './trainingProgramme';

export type ListFilter = 'all' | 'shared' | 'mine' | ListType;

export const isShared = (list: List): boolean => {
  if (list.group) return true;
  const members = Array.isArray(list.members) ? list.members : [];
  return members.length > 1;
};

export const filterLists = (lists: List[], filter: ListFilter): List[] => {
  if (filter === 'all') return lists;
  if (filter === 'shared') return lists.filter(isShared);
  if (filter === 'mine') return lists.filter((l) => !isShared(l));
  return lists.filter((l) => listCategory(l.type) === filter);
};

/** Category order for the Lists tab: Workouts first for someone training with a coach. */
export const sectionOrder = (lists: List[], userId: string | undefined): ListType[] => {
  const coached = lists.some((l) => l.type === 'workout' && isAssignedToMe(l, userId));
  if (!coached) return LIST_CATEGORY_ORDER;
  return ['workout', ...LIST_CATEGORY_ORDER.filter((t) => t !== 'workout')];
};
