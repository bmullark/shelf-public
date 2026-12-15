import { useCallback } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useAddTaskToPlanMutation, useRemoveTaskFromPlanMutation, useUpdateTaskMutation, type Task } from '@indy-kitty/shared';
import { addDaysToPlanDate } from '../utils/planDate';

/** Remove a task from a day's plan, move it to the next day's plan, or hide it from your circle. */
export function useShelfItemActions(date: string, onChanged?: () => void) {
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [removeTaskFromPlan] = useRemoveTaskFromPlanMutation();
  const [updateTask] = useUpdateTaskMutation();

  const clearFromDay = useCallback(
    async (taskId: string) => {
      try {
        await removeTaskFromPlan({ taskId, date }).unwrap();
      } catch (err) {
        console.error('Failed to clear task from plan:', err);
        showDialog('Error', 'Could not remove this item from the plan.');
      }
    },
    [removeTaskFromPlan, date]
  );

  const pushToTomorrow = useCallback(
    async (taskId: string) => {
      try {
        // Add first so a failure never loses the item.
        await addTaskToPlan({ taskId, date: addDaysToPlanDate(date, 1) }).unwrap();
        await removeTaskFromPlan({ taskId, date }).unwrap();
      } catch (err) {
        console.error('Failed to push task to tomorrow:', err);
        showDialog('Error', 'Could not move this item to tomorrow.');
      }
    },
    [addTaskToPlan, removeTaskFromPlan, date]
  );

  const toggleHiddenFromCircle = useCallback(
    async (task: Task) => {
      try {
        await updateTask({ id: task._id, data: { hiddenFromCircle: !task.hiddenFromCircle } }).unwrap();
        onChanged?.();
      } catch (err) {
        console.error('Failed to change circle visibility:', err);
        showDialog('Error', 'Could not change who sees this item.');
      }
    },
    [updateTask, onChanged]
  );

  return { clearFromDay, pushToTomorrow, toggleHiddenFromCircle };
}
