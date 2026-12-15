import { Link } from 'react-router-dom';
import { getListColor } from '../../config/listColors';
import { Card, uiStyles } from '../../components/ui';
import type { ProjectProgress } from './overviewModel';
import styles from './Overview.module.css';

const dueLabel = (days: number | null) => {
  if (days === null) return 'No deadline';
  if (days < 0) return `${-days}d overdue`;
  if (days === 0) return 'Due today';
  return `${days}d left`;
};

/** Active projects with progress bars, nearest deadline first. */
export const ProjectsPanel = ({ projects }: { projects: ProjectProgress[] }) => (
  <Card title="Projects" action={<Link to="/list-templates" className={uiStyles.linkButton}>New</Link>}>
    {projects.length === 0 ? (
      <p className={uiStyles.muted}>No projects yet.</p>
    ) : (
      <ul className={styles.rows}>
        {projects.map(({ list, done, total, daysLeft }) => (
          <li key={list._id}>
            <Link to={`/lists/${list._id}`} className={styles.row}>
              <span className={styles.rowTop}>
                <span className={styles.rowName}>{list.name}</span>
                <span className={daysLeft !== null && daysLeft < 0 ? styles.overdue : styles.rowMeta}>{dueLabel(daysLeft)}</span>
              </span>
              <span className={styles.bar} aria-label={`${done} of ${total} done`}>
                <span className={styles.barFill} style={{ width: `${total ? (done / total) * 100 : 0}%`, background: getListColor(list.color) }} />
              </span>
              <span className={styles.rowMeta}>
                {done}/{total} done
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </Card>
);
