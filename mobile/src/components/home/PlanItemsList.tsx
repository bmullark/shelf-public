import React from 'react';
import { cheersByTarget, taskTargetKey, useGetEncouragementsQuery, type Task, type DailyPlanItem, type List } from '@indy-kitty/shared';
import { PlanItemCard } from '../PlanItemCard';
import { isWorkoutSession } from '../../utils/trainingProgramme';
import { WorkoutPlanItemCard } from './WorkoutPlanItemCard';

interface PlanItemsListProps {
  /** The plan date (YYYY-MM-DD); cheers from your circle for it show on the items. */
  date: string;
  items: DailyPlanItem[];
  lists: List[];
  currentUserId?: string;
  completedTasks: Set<string>;
  completingTasks: Set<string>;
  onStatusChange: (taskId: string) => void;
  onTaskPress: (task: Task) => void;
  onTaskLongPress: (task: Task) => void;
}

/** The day's planned tasks, with any cheers from your circle; workout sessions get the workout card. */
export const PlanItemsList: React.FC<PlanItemsListProps> = ({
  date,
  items,
  lists,
  currentUserId,
  completedTasks,
  completingTasks,
  onStatusChange,
  onTaskPress,
  onTaskLongPress,
}) => {
  const { data } = useGetEncouragementsQuery({ day: date });
  const cheers = cheersByTarget(data?.encouragements ?? []);
  return (
  <>
    {items.map((item) => {
      const task = typeof item.task === 'string' ? null : (item.task as Task);
      if (!task) return null;
      const shared = {
        task,
        lists,
        isCompleted: completedTasks.has(task._id),
        isCompleting: completingTasks.has(task._id),
        onStatusChange,
        onPress: onTaskPress,
        onLongPress: onTaskLongPress,
      };
      return isWorkoutSession(task, lists) ? (
        <WorkoutPlanItemCard key={item._id} {...shared} />
      ) : (
        <PlanItemCard key={item._id} planItem={item} currentUserId={currentUserId} cheers={cheers.get(taskTargetKey(task._id))} {...shared} />
      );
    })}
  </>
  );
};
