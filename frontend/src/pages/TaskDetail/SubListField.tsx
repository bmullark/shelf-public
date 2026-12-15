import { useState } from 'react';
import { useGetListsQuery, useUpdateTaskMutation, subListOf, type Task } from '@indy-kitty/shared';
import { SubListLink } from '../../components/SubListLink';
import styles from './Tasks.module.css';

const idOf = (v: Task['list']) => (v ? (typeof v === 'string' ? v : v._id) : '');

/** "Opens a list": pick the list this task opens (e.g. "Wedding website" → the website project). */
export const SubListField = ({ task }: { task: Task }) => {
  const { data } = useGetListsQuery();
  const [updateTask, { isLoading }] = useUpdateTaskMutation();
  const [error, setError] = useState<string | null>(null);
  const current = subListOf(task);
  const ownListId = idOf(task.list);
  const options = (data?.lists ?? []).filter((l) => !l.archivedAt && l._id !== ownListId);

  const change = async (subList: string) => {
    setError(null);
    try {
      await updateTask({ id: task._id, data: { subList: subList || null } }).unwrap();
    } catch {
      setError('Could not change the list this opens.');
    }
  };

  return (
    <div className={styles.section}>
      <h3>Opens a list</h3>
      {current && <SubListLink subList={current} />}
      <div className={styles.stateUpdate}>
        <select
          className={styles.stateSelect}
          value={current?._id ?? ''}
          disabled={isLoading}
          onChange={(e) => change(e.target.value)}
          aria-label="List this task opens"
        >
          <option value="">None</option>
          {options.map((l) => (
            <option key={l._id} value={l._id}>{l.name}</option>
          ))}
        </select>
      </div>
      {error && <div className={styles.formError}>{error}</div>}
    </div>
  );
};
