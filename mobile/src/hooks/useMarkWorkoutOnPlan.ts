import { useCallback } from 'react';
import {
  useAddTaskToPlanMutation,
  useGetTodayPlanQuery,
  useUpdatePlanItemStatusMutation,
} from '@indy-kitty/shared';

/** Ticks the workout off today's plan, adding it first if it wasn't planned. */
export function useMarkWorkoutOnPlan() {
  const { data: todayPlanData } = useGetTodayPlanQuery();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [updatePlanItemStatus] = useUpdatePlanItemStatusMutation();

  return useCallback(
    async (workoutDayId: string) => {
      if (!workoutDayId || !todayPlanData?.plan) return;
      const isOnPlan = todayPlanData.plan.items.some((item) => {
        const itemTaskId = typeof item.task === 'string' ? item.task : item.task._id;
        return itemTaskId === workoutDayId;
      });
      if (!isOnPlan) await addTaskToPlan({ taskId: workoutDayId }).unwrap();
      await updatePlanItemStatus({ taskId: workoutDayId, status: 'completed' }).unwrap();
    },
    [todayPlanData, addTaskToPlan, updatePlanItemStatus],
  );
}
