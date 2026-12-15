import { useEffect, useState } from 'react';
import { useUpdatePlanItemStatusMutation, type DailyPlan } from '@indy-kitty/shared';
import { planTask } from './planItems';

const withAll = (set: Set<string>, ids: string[]) => new Set([...set, ...ids]);
const without = (set: Set<string>, ids: string[]) => {
  const next = new Set(set);
  ids.forEach((id) => next.delete(id));
  return next;
};

/** Optimistic tick / untick of today's plan items (single or a whole list group). */
export const usePlanCompletion = (plan?: DailyPlan | null) => {
  const [updateItemStatus] = useUpdatePlanItemStatusMutation();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [completing, setCompleting] = useState<Set<string>>(new Set());

  useEffect(() => {
    const ids = (plan?.items ?? [])
      .filter((item) => item.status === 'completed')
      .map((item) => planTask(item)?._id)
      .filter((id): id is string => Boolean(id));
    setCompleted(new Set(ids));
  }, [plan]);

  const setMany = async (taskIds: string[], done: boolean) => {
    setCompleting((prev) => withAll(prev, taskIds));
    setCompleted((prev) => (done ? withAll(prev, taskIds) : without(prev, taskIds)));
    try {
      await Promise.all(
        taskIds.map((taskId) => updateItemStatus({ taskId, status: done ? 'completed' : 'planned' }).unwrap())
      );
    } catch (err) {
      console.error('Failed to update plan status:', err);
      setCompleted((prev) => (done ? without(prev, taskIds) : withAll(prev, taskIds)));
    } finally {
      setCompleting((prev) => without(prev, taskIds));
    }
  };

  const toggle = (taskId: string) => setMany([taskId], !completed.has(taskId));
  const toggleAll = (taskIds: string[]) => setMany(taskIds, !taskIds.every((id) => completed.has(id)));

  return { completed, completing, toggle, toggleAll };
};
