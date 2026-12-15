import type { WeeklyIntent, WeeklyPlanItem } from '@indy-kitty/shared';

export interface IntentionProgress {
  /** How many of this intention's tasks are on the weekly plan. */
  assigned: number;
  /** The week's target for this intention. */
  target: number;
  /** target − assigned, floored at 0. */
  remaining: number;
}

const listIdOf = (list: WeeklyIntent['list']): string | undefined =>
  !list ? undefined : typeof list === 'string' ? list : list._id;

const intentTaskId = (task: WeeklyIntent['task']): string | undefined =>
  !task ? undefined : typeof task === 'string' ? task : task._id;

const itemListId = (item: WeeklyPlanItem): string | undefined => {
  const task = typeof item.task === 'string' ? null : item.task;
  if (!task || !task.list) return undefined;
  return typeof task.list === 'string' ? task.list : task.list._id;
};

const itemTaskId = (item: WeeklyPlanItem): string | undefined =>
  typeof item.task === 'string' ? item.task : item.task?._id;

/**
 * Progress of a weekly priority (intention) against the plan's items. A
 * list-linked intention ("gym ×3") counts every planned task from that list; a
 * free-text intention counts its own created task. Pure — safe to unit-test.
 */
export function intentionProgress(intention: WeeklyIntent, items: WeeklyPlanItem[]): IntentionProgress {
  const target = intention.targetCount ?? 1;
  const listId = listIdOf(intention.list);
  const taskId = intentTaskId(intention.task);

  let assigned = 0;
  for (const item of items) {
    if (listId) {
      if (itemListId(item) === listId) assigned += 1;
    } else if (taskId) {
      if (itemTaskId(item) === taskId) assigned += 1;
    }
  }

  return { assigned, target, remaining: Math.max(0, target - assigned) };
}
