import {
  Home,
  ShoppingCart,
  Dumbbell,
  GraduationCap,
  Briefcase,
  Heart,
  CalendarDays,
  List as ListIcon,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { LIST_CATEGORY_ORDER, listCategory, type List, type ListType, type Task } from '@indy-kitty/shared';

export { LIST_CATEGORY_ORDER, listCategory };

/**
 * Canonical list-type taxonomy shared across the app: the "select existing task"
 * picker categories, the Lists screen sections, and the "My Tasks" grouping all
 * read from here so they never drift apart. Categories map 1:1 to `ListType` — there
 * is no synthetic "focus"/"hobby" catch-all bucket any more.
 */
export interface ListCategoryMeta {
  type: ListType;
  /** Section / category heading (e.g. "Household", "Workouts"). */
  label: string;
  /** One list of this type, as the new-list form's Type chips say it ("Workout"). */
  typeLabel: string;
  /** Empty-state CTA used by the Lists screen ("Add a …"). */
  emptyCta: string;
  icon: LucideIcon;
}

export const LIST_CATEGORY_META: Record<ListType, ListCategoryMeta> = {
  household: { type: 'household', label: 'Household', typeLabel: 'Household', emptyCta: 'Add a household list', icon: Home },
  shopping: { type: 'shopping', label: 'Shopping', typeLabel: 'Shopping', emptyCta: 'Add a shopping list', icon: ShoppingCart },
  workout: { type: 'workout', label: 'Workouts', typeLabel: 'Workout', emptyCta: 'Add a programme', icon: Dumbbell },
  learning: { type: 'learning', label: 'Learning', typeLabel: 'Learning', emptyCta: 'Add a learning list', icon: GraduationCap },
  project: { type: 'project', label: 'Projects', typeLabel: 'Project', emptyCta: 'Add a project', icon: Briefcase },
  hobby: { type: 'hobby', label: 'Hobbies', typeLabel: 'Hobby', emptyCta: 'Add a hobby list', icon: Heart },
  event: { type: 'event', label: 'Events', typeLabel: 'Event', emptyCta: 'Add an event', icon: CalendarDays },
  standard: { type: 'standard', label: 'Other', typeLabel: 'Other', emptyCta: 'Add a list', icon: ListIcon },
  // Not in the display order: a guest list is created from its event and lives under it.
  guests: { type: 'guests', label: 'Guest lists', typeLabel: 'Guest list', emptyCta: 'Add a guest list from an event', icon: Users },
};

/** Hobby lists (and legacy learning lists) offer timed practice sessions. */
export const offersPractice = (type: ListType | undefined): boolean => type === 'hobby' || type === 'learning';

/** Category metadata in canonical display order. */
export const orderedCategories = (): ListCategoryMeta[] =>
  LIST_CATEGORY_ORDER.map((type) => LIST_CATEGORY_META[type]);

/** Resolve a task's list id whether the list is populated or a bare id string. */
export const resolveListId = (list: Task['list']): string | null => {
  if (!list) return null;
  return typeof list === 'string' ? list : (list as List)._id;
};

/** A list together with the (non-template) tasks that belong to it. */
export interface ListTaskGroup {
  /** Stable key for React lists — the list id, or `__unlisted__`. */
  key: string;
  /** The owning list, or null for the unlisted bucket. */
  list: List | null;
  label: string;
  tasks: Task[];
}

const UNLISTED_KEY = '__unlisted__';

const rankOf = (type: ListType): number => {
  const i = LIST_CATEGORY_ORDER.indexOf(listCategory(type));
  return i === -1 ? LIST_CATEGORY_ORDER.length : i;
};

/**
 * Group the given tasks under the given lists. Templates are excluded. Groups are
 * ordered by category rank then list name. Empty lists are omitted. When
 * `includeUnlisted` is set, tasks with no matching list are collected into a trailing
 * "Unlisted" group (used by the full "Browse" / "My Tasks" views).
 */
export const groupTasksByList = (
  lists: List[],
  tasks: Task[],
  opts: { includeUnlisted?: boolean } = {},
): ListTaskGroup[] => {
  const listById = new Map(lists.map((l) => [l._id, l]));
  const byList = new Map<string, Task[]>();
  const unlisted: Task[] = [];

  for (const task of tasks) {
    if (task.isTemplate) continue;
    const listId = resolveListId(task.list);
    if (listId && listById.has(listId)) {
      const bucket = byList.get(listId);
      if (bucket) bucket.push(task);
      else byList.set(listId, [task]);
    } else if (opts.includeUnlisted) {
      unlisted.push(task);
    }
  }

  const groups: ListTaskGroup[] = [...byList.entries()].map(([listId, listTasks]) => {
    const list = listById.get(listId)!;
    return { key: listId, list, label: list.name, tasks: listTasks };
  });

  groups.sort((a, b) => {
    const byRank = rankOf(a.list!.type) - rankOf(b.list!.type);
    return byRank !== 0 ? byRank : a.label.localeCompare(b.label);
  });

  if (opts.includeUnlisted && unlisted.length > 0) {
    groups.push({ key: UNLISTED_KEY, list: null, label: 'Unlisted', tasks: unlisted });
  }

  return groups;
};

/** Lists of a single category (type), sorted by name — used to build the picker. */
export const listsForCategory = (lists: List[], type: ListType): List[] =>
  lists.filter((l) => listCategory(l.type) === type).sort((a, b) => a.name.localeCompare(b.name));
