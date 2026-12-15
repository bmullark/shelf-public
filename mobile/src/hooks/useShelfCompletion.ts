import { useEffect, useState } from 'react';
import { useUpdatePlanItemStatusMutation, type DailyPlanItem, type Task } from '@indy-kitty/shared';

const without = (set: Set<string>, id: string) => {
  const next = new Set(set);
  next.delete(id);
  return next;
};

/** Optimistic complete / un-complete for shelf items on a given plan date. */
export function useShelfCompletion(items: DailyPlanItem[] | undefined, date: string) {
  const [updateItemStatus] = useUpdatePlanItemStatusMutation();
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());
  const [completingTasks, setCompletingTasks] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!items) return;
    const completed = new Set<string>();
    items.forEach((item) => {
      if (item.status === 'completed' && typeof item.task !== 'string') completed.add((item.task as Task)._id);
    });
    setCompletedTasks(completed);
  }, [items]);

  const handleStatusChange = async (taskId: string) => {
    const wasCompleted = completedTasks.has(taskId);
    setCompletingTasks((prev) => new Set(prev).add(taskId));
    setCompletedTasks((prev) => (wasCompleted ? without(prev, taskId) : new Set(prev).add(taskId)));

    try {
      await updateItemStatus({ taskId, status: wasCompleted ? 'planned' : 'completed', date }).unwrap();
    } catch (err) {
      console.error('Failed to update status:', err);
      setCompletedTasks((prev) => (wasCompleted ? new Set(prev).add(taskId) : without(prev, taskId)));
    } finally {
      setCompletingTasks((prev) => without(prev, taskId));
    }
  };

  return { completedTasks, completingTasks, handleStatusChange };
}
