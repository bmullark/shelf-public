import React from 'react';
import { useGetTypesQuery, type Task } from '@indy-kitty/shared';
import { FocusTimerPanel } from '../home/FocusTimerPanel';
import { isFocusTask } from '../../utils/focusTimer';

/** A Focus task's timer, on its own time (`metadata.targetMinutes`). */
export const TaskFocusTimer: React.FC<{ task: Task }> = ({ task }) => {
  const { data } = useGetTypesQuery();
  if (!isFocusTask(task, data?.types ?? [])) return null;
  return <FocusTimerPanel key={task._id} minutes={task.metadata?.targetMinutes} />;
};
