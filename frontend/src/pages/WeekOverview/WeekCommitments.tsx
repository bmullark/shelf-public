import { commitmentDayLabel, type Task, type WeeklyPlanItem } from '@indy-kitty/shared';
import styles from './WeekOverview.module.css';

/** Read-only list of what's committed to the week, with the day it's pencilled in for. */
export const WeekCommitments = ({ items }: { items: WeeklyPlanItem[] }) => {
  const rows = items
    .map((item) => ({ item, task: typeof item.task === 'string' ? null : (item.task as Task) }))
    .filter((r): r is { item: WeeklyPlanItem; task: Task } => r.task !== null);

  if (rows.length === 0) {
    return <p className={styles.hint}>Nothing committed yet. Plan the week to pick what you want to get done.</p>;
  }

  return (
    <ul className={styles.rows}>
      {rows.map(({ item, task }) => {
        const done = item.status === 'completed' || task.state === 'done';
        return (
          <li key={item._id} className={styles.commitment}>
            <span aria-hidden>{done ? '✓' : '○'}</span>
            <span className={done ? styles.commitmentDone : styles.commitmentTitle}>{task.title}</span>
            <span className={styles.commitmentDay}>{commitmentDayLabel(item.estimatedDay)}</span>
          </li>
        );
      })}
    </ul>
  );
};
