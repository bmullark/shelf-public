import type { List, ListType } from '../types';

/** Display order for list categories everywhere they are listed. */
export const LIST_CATEGORY_ORDER: ListType[] = ['household', 'shopping', 'workout', 'project', 'hobby', 'event', 'standard'];

/** Category headings, in the plural ("Workouts"). */
export const LIST_CATEGORY_LABELS: Record<ListType, string> = {
  household: 'Household',
  shopping: 'Shopping',
  workout: 'Workouts',
  learning: 'Learning',
  project: 'Projects',
  hobby: 'Hobbies',
  event: 'Events',
  standard: 'Other',
  guests: 'Guest lists',
};

/** The category a list shows under. `learning` is folded into `hobby` (legacy lists keep their stored type). */
export const listCategory = (type: ListType): ListType => (type === 'learning' ? 'hobby' : type);

export interface ListCategoryGroup<T> {
  type: ListType;
  label: string;
  lists: T[];
}

/** Lists under their category headings, in {@link LIST_CATEGORY_ORDER}; empty categories, archived
 *  lists and guest lists (they live under their event) are left out. */
export const groupListsByCategory = <T extends Pick<List, 'type'> & Partial<Pick<List, 'archivedAt'>>>(lists: T[]): ListCategoryGroup<T>[] =>
  LIST_CATEGORY_ORDER.map((type) => ({
    type,
    label: LIST_CATEGORY_LABELS[type],
    lists: lists.filter((l) => !l.archivedAt && listCategory(l.type ?? 'standard') === type),
  })).filter((g) => g.lists.length > 0);
