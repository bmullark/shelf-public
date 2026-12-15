import { Link } from 'react-router-dom';
import {
  taskListOf,
  TASK_STATE_LABELS,
  useUpdateTaskMutation,
  type Task,
  type TaskState,
} from '@indy-kitty/shared';
import { Select, cx } from '../../components/ui';
import { AssigneeCell } from './AssigneeCell';
import { DueDateCell } from './DueDateCell';
import styles from './TaskTable.module.css';

export const TaskRow = ({ task, now }: { task: Task; now: Date }) => {
  const [updateTask, { isLoading }] = useUpdateTaskMutation();
  const list = taskListOf(task);

  return (
    <tr className={cx(task.state === 'done' && styles.rowDone)}>
      <td className={styles.titleCell}>
        <Link to={`/tasks/${task._id}`} className={styles.titleLink}>
          {task.title}
        </Link>
      </td>
      <td className={styles.listCell}>{list ? <Link to={`/lists/${list._id}`}>{list.name}</Link> : '—'}</td>
      <td>
        <Select
          aria-label={`State of ${task.title}`}
          className={styles.stateSelect}
          value={task.state}
          disabled={isLoading}
          onChange={(e) => updateTask({ id: task._id, data: { state: e.target.value as TaskState } }).unwrap().catch(() => undefined)}
        >
          {(Object.keys(TASK_STATE_LABELS) as TaskState[]).map((s) => (
            <option key={s} value={s}>
              {TASK_STATE_LABELS[s]}
            </option>
          ))}
        </Select>
      </td>
      <td className={styles.peopleCell}>
        <AssigneeCell task={task} />
      </td>
      <td>
        <DueDateCell task={task} now={now} />
      </td>
    </tr>
  );
};
