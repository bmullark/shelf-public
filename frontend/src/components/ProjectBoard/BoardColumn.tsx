import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { subListOf, type NoteCounts, type Task, type TaskState } from '@indy-kitty/shared';
import { cx } from '../ui';
import { BoardCard } from './BoardCard';
import { BoardListCard } from './BoardListCard';
import styles from './ProjectBoard.module.css';

interface BoardColumnProps {
  state: TaskState;
  label: string;
  tasks: Task[];
  noteCounts: NoteCounts;
  onAdd?: () => void;
}

export const BoardColumn = ({ state, label, tasks, noteCounts, onAdd }: BoardColumnProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: state });
  return (
    <section ref={setNodeRef} className={cx(styles.column, isOver && styles.columnOver)} aria-label={label}>
      <header className={styles.columnHeader}>
        <h2 className={styles.columnTitle}>{label}</h2>
        <span className={styles.columnCount}>{tasks.length}</span>
        {onAdd && (
          <button type="button" className={styles.columnAdd} onClick={onAdd} aria-label={`Add to ${label}`}>
            <Plus size={14} />
          </button>
        )}
      </header>
      {tasks.length === 0 ? (
        <p className={styles.columnEmpty}>Drop tasks here</p>
      ) : (
        <ul className={styles.cards}>
          {tasks.map((t) => {
            const list = subListOf(t);
            return list ? <BoardListCard key={t._id} task={t} list={list} /> : <BoardCard key={t._id} task={t} noteCount={noteCounts[t._id]} />;
          })}
        </ul>
      )}
    </section>
  );
};
