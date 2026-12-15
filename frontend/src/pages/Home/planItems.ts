import type { DailyPlanItem, List, Task, User } from '@indy-kitty/shared';

export interface PlanGroup {
  listId: string;
  listName: string;
  listType?: string;
  items: DailyPlanItem[];
}

export interface OtherUser {
  _id: string;
  name: string;
  image_url?: string;
}

export const planTask = (item: DailyPlanItem): Task | null =>
  typeof item.task === 'string' ? null : (item.task as Task);

const listInfo = (task: Task): { id: string; name: string; type?: string } | null => {
  if (!task.list) return null;
  if (typeof task.list === 'string') return { id: task.list, name: 'List' };
  const list = task.list as List;
  return { id: list._id, name: list.name, type: list.type };
};

/** Items on the plan that are still showing (planned, in progress, or ticked off today). */
export const visiblePlanItems = (items: DailyPlanItem[]): DailyPlanItem[] =>
  items.filter((i) => i.status === 'planned' || i.status === 'in_progress' || i.status === 'completed');

/** Several items from the same list collapse into one group; the rest stay single rows. */
export const groupPlanItems = (items: DailyPlanItem[]): { groups: PlanGroup[]; singles: DailyPlanItem[] } => {
  const byList = new Map<string, PlanGroup>();
  const singles: DailyPlanItem[] = [];
  for (const item of items) {
    const task = planTask(item);
    if (!task) continue;
    const info = listInfo(task);
    if (!info) {
      singles.push(item);
      continue;
    }
    const group = byList.get(info.id) ?? { listId: info.id, listName: info.name, listType: info.type, items: [] };
    group.items.push(item);
    byList.set(info.id, group);
  }
  const groups: PlanGroup[] = [];
  byList.forEach((group) => (group.items.length > 1 ? groups.push(group) : singles.push(...group.items)));
  return { groups, singles };
};

/** The owner and assignees other than me, deduplicated. */
export const otherUsersOn = (task: Task, meId?: string): OtherUser[] => {
  if (!meId) return [];
  const out = new Map<string, OtherUser>();
  for (const u of [task.owner, ...task.assignees]) {
    if (typeof u === 'string' || !u || u._id === meId || out.has(u._id)) continue;
    const user = u as User;
    out.set(user._id, { _id: user._id, name: user.name, image_url: user.image_url });
  }
  return Array.from(out.values());
};
