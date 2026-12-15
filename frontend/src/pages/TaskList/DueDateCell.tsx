import { dayKey, dayKeyForValue, taskDeadlineOnDay, useUpdateTaskMutation, type Task } from '@indy-kitty/shared';
import { Input, cx } from '../../components/ui';
import styles from './TaskTable.module.css';

/** The due date, editable in place; clearing the field removes it. */
export const DueDateCell = ({ task, now }: { task: Task; now: Date }) => {
  const [updateTask, { isLoading }] = useUpdateTaskMutation();
  const value = dayKeyForValue(task.deadline) ?? '';
  const overdue = !!value && task.state !== 'done' && value < dayKey(now);

  return (
    <Input
      type="date"
      aria-label={`Due date of ${task.title}${overdue ? ' (overdue)' : ''}`}
      className={cx(styles.dateInput, overdue && styles.overdue)}
      value={value}
      disabled={isLoading}
      onChange={(e) => updateTask({ id: task._id, data: { deadline: taskDeadlineOnDay(task.deadline, e.target.value) } }).unwrap().catch(() => undefined)}
    />
  );
};
