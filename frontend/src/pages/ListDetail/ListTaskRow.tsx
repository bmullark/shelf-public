import { useState } from 'react';
import { Link } from 'react-router-dom';
import { deadlineDate, relativeDayLabel, useUpdateTaskMutation, type Task, type User } from '@indy-kitty/shared';
import { Badge, cx } from '../../components/ui';
import { NoteMarker } from '../../components/notes/NoteMarker';
import styles from './ListTaskRow.module.css';

const isOverdue = (due: Date, now: Date) => due < new Date(now.getFullYear(), now.getMonth(), now.getDate());

/** One item inside a list's card: checkbox, title, then due date, who, in progress and notes. */
export const ListTaskRow = ({ task, noteCount = 0 }: { task: Task; noteCount?: number }) => {
  const [updateTask] = useUpdateTaskMutation();
  const [busy, setBusy] = useState(false);
  const done = task.state === 'done';
  const now = new Date();
  const due = deadlineDate(task.deadline);
  const people = (task.assignees as (User | string)[] | undefined)?.filter((a): a is User => typeof a === 'object') ?? [];

  const toggle = async () => {
    setBusy(true);
    try {
      await updateTask({ id: task._id, data: { state: done ? 'todo' : 'done' } }).unwrap();
    } finally {
      setBusy(false);
    }
  };

  const hasMeta = (due && !done) || people.length > 0 || task.state === 'in_progress' || noteCount > 0;
  return (
    <li className={cx(styles.row, done && styles.done)}>
      <input type="checkbox" className={styles.check} checked={done} onChange={toggle} disabled={busy} aria-label={`Done: ${task.title}`} />
      <Link to={`/tasks/${task._id}`} className={styles.body}>
        <span className={styles.title}>{task.title}</span>
        {hasMeta && (
          <span className={styles.meta}>
            {task.state === 'in_progress' && <Badge tone="accent">In progress</Badge>}
            {due && !done && (
              <Badge tone={isOverdue(due, now) ? 'danger' : 'neutral'}>{relativeDayLabel(due, now)}</Badge>
            )}
            {people.length > 0 && <span>{people.map((p) => p.name).join(', ')}</span>}
            <NoteMarker count={noteCount} />
          </span>
        )}
      </Link>
    </li>
  );
};
