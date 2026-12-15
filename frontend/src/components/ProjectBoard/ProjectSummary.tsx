import { deadlineDate, projectSummary, relativeDayLabel, type Task } from '@indy-kitty/shared';
import { StatGrid, StatTile } from '../ui';
import styles from './ProjectBoard.module.css';

/** Progress, workload and deadline pressure for a project, at a glance. */
export const ProjectSummary = ({ tasks }: { tasks: Task[] }) => {
  const s = projectSummary(tasks);
  const next = deadlineDate(s.next?.deadline);
  if (s.total === 0) return null;
  return (
    <div className={styles.summary}>
      <div className={styles.progress} role="progressbar" aria-valuenow={s.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Project progress">
        <div className={styles.progressFill} style={{ width: `${s.percent}%` }} />
      </div>
      <StatGrid>
        <StatTile label="Done" value={`${s.percent}%`} hint={`${s.done} of ${s.total}`} />
        <StatTile label="In progress" value={s.inProgress} />
        <StatTile label="Overdue" value={s.overdue} />
        <StatTile label="Due this week" value={s.dueThisWeek} />
        <StatTile
          label="Next deadline"
          value={next ? relativeDayLabel(next) : '—'}
          hint={s.next?.title}
        />
      </StatGrid>
    </div>
  );
};
