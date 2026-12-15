import { useGetThisWeekPlanQuery, useAddTaskToPlanMutation, type Task } from '@indy-kitty/shared';
import styles from './Home.module.css';

interface PlannedFromWeekProps {
  /** Task ids already on today's plan; those rows are hidden. */
  onPlanIds: Set<string>;
}

/** Tasks pencilled into today on the week plan but not yet on today's list. */
export const PlannedFromWeek = ({ onPlanIds }: PlannedFromWeekProps) => {
  const { data } = useGetThisWeekPlanQuery();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const weekday = new Date().getDay();

  const tasks = (data?.plan?.items ?? [])
    .filter((item) => item.estimatedDay === weekday && item.status !== 'completed')
    .map((item) => (typeof item.task === 'string' ? null : (item.task as Task)))
    .filter((task): task is Task => Boolean(task) && task!.state !== 'done' && !onPlanIds.has(task!._id));

  if (tasks.length === 0) return null;

  return (
    <div className={styles.fromWeek}>
      <p className={styles.fromWeekLabel}>Pencilled in for today</p>
      {tasks.map((task) => (
        <div key={task._id} className={styles.fromWeekRow}>
          <span>{task.title}</span>
          <button
            type="button"
            className={styles.viewAllLink}
            onClick={() => addTaskToPlan({ taskId: task._id }).unwrap().catch((err) => console.error('Failed to add task:', err))}
          >
            + Add
          </button>
        </div>
      ))}
    </div>
  );
};
