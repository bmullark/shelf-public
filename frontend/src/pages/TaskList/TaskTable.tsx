import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Task, TaskSortKey } from '@indy-kitty/shared';
import { TaskRow } from './TaskRow';
import { useTaskTableParams } from './useTaskTableParams';
import styles from './TaskTable.module.css';

const COLUMNS: { key: TaskSortKey | null; label: string; className?: string }[] = [
  { key: 'title', label: 'Task' },
  { key: 'list', label: 'List', className: styles.listCell },
  { key: 'state', label: 'State' },
  { key: null, label: 'Assigned', className: styles.peopleCell },
  { key: 'deadline', label: 'Due' },
];

const SortHeader = ({ sortKey, label }: { sortKey: TaskSortKey; label: string }) => {
  const { sort, toggleSort } = useTaskTableParams();
  const active = sort.key === sortKey;
  const Arrow = sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button type="button" className={styles.sortButton} onClick={() => toggleSort(sortKey)}>
      {label}
      {active && <Arrow size={12} aria-hidden />}
    </button>
  );
};

export const TaskTable = ({ tasks }: { tasks: Task[] }) => {
  const { sort } = useTaskTableParams();
  const now = new Date();
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th
                key={c.label}
                scope="col"
                className={c.className}
                aria-sort={c.key && sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {c.key ? <SortHeader sortKey={c.key} label={c.label} /> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <TaskRow key={t._id} task={t} now={now} />
          ))}
        </tbody>
      </table>
    </div>
  );
};
