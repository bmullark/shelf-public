import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCreateTaskMutation, useGetListQuery, useUpdateTaskMutation, type SubListSummary, type Task } from '@indy-kitty/shared';
import { Spinner, alertDialog, cx } from '../ui';
import { InlineAddRow } from './InlineAddRow';
import styles from './SubLists.module.css';

/** An expanded list card's body: its open items (tick them off), an inline add, done items on request, and a link to the list. */
export const SubListItems = ({ list }: { list: SubListSummary }) => {
  const { data, isLoading } = useGetListQuery(list._id);
  const [updateTask] = useUpdateTaskMutation();
  const [createTask] = useCreateTaskMutation();
  const [showDone, setShowDone] = useState(false);

  if (isLoading || !data) return <div className={styles.body}><Spinner /></div>;

  const open = data.tasks.filter((t) => t.state !== 'done');
  const done = data.tasks.filter((t) => t.state === 'done');
  const add = (title: string) =>
    createTask({ title, list: list._id })
      .unwrap()
      .then(() => undefined)
      .catch((err) => {
        alertDialog('Couldn’t add it', 'Please try again.');
        throw err;
      });

  const row = (task: Task) => {
    const isDone = task.state === 'done';
    return (
      <li key={task._id} className={styles.item}>
        <input
          type="checkbox"
          checked={isDone}
          onChange={() => updateTask({ id: task._id, data: { state: isDone ? 'todo' : 'done' } })}
          aria-label={`Done: ${task.title}`}
        />
        <Link to={`/tasks/${task._id}`} className={cx(styles.itemTitle, isDone && styles.itemDone)}>
          {task.title}
        </Link>
      </li>
    );
  };

  return (
    <div className={styles.body}>
      <ul className={styles.items}>
        {open.map(row)}
        {showDone && done.map(row)}
      </ul>
      <InlineAddRow placeholder={`Add to ${list.name}`} onAdd={add} />
      <div className={styles.foot}>
        {done.length > 0 ? (
          <button type="button" className={styles.link} onClick={() => setShowDone((v) => !v)}>
            {showDone ? 'Hide done' : `Show ${done.length} done`}
          </button>
        ) : (
          <span />
        )}
        <Link to={`/lists/${list._id}`} className={styles.link}>Open list ›</Link>
      </div>
    </div>
  );
};
