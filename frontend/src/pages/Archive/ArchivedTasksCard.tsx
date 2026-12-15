import { useArchiveTaskMutation, useGetTasksQuery } from '@indy-kitty/shared';
import { Button, Card } from '../../components/ui';
import styles from './Archive.module.css';

const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Archived tasks and items, newest first: restore one to its list. */
export const ArchivedTasksCard = () => {
  const { data } = useGetTasksQuery({ archived: true });
  const [archiveTask] = useArchiveTaskMutation();
  const tasks = data?.tasks ?? [];
  if (!tasks.length) return null;
  return (
    <Card title="Tasks and items" flush>
      <ul className={styles.rows}>
        {tasks.map((task) => (
          <li key={task._id} className={styles.row}>
            <span className={styles.link}>
              <span className={styles.name}>{task.title}</span>
              <span className={styles.detail}>
                {task.list && typeof task.list === 'object' ? `${task.list.name} · ` : ''}Archived {when(task.archivedAt)}
              </span>
            </span>
            <Button size="sm" variant="ghost" onClick={() => archiveTask({ id: task._id, archived: false })}>
              Restore
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
};
