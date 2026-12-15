import { useState } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useCompleteTaskMutation, useUpdateTaskMutation, type Task } from '@indy-kitty/shared';

/** Tick / untick a task on a list, tracking which rows are mid-save. */
export function useTaskToggle() {
  const [updateTask] = useUpdateTaskMutation();
  const [completeTask] = useCompleteTaskMutation();
  const [busy, setBusy] = useState<Set<string>>(new Set());

  const toggle = async (task: Task) => {
    if (busy.has(task._id)) return;
    setBusy((prev) => new Set(prev).add(task._id));
    try {
      if (task.state === 'done') await updateTask({ id: task._id, data: { state: 'todo' } }).unwrap();
      else await completeTask({ taskId: task._id, metadata: {} }).unwrap();
    } catch (err) {
      console.error('Failed to toggle task:', err);
      showDialog('Error', 'Failed to update task');
    } finally {
      setBusy((prev) => {
        const next = new Set(prev);
        next.delete(task._id);
        return next;
      });
    }
  };

  return { toggle, isBusy: (taskId: string) => busy.has(taskId) };
}
