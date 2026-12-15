import { Link } from 'react-router-dom';
import type { PinnedListSummary, Task } from '@indy-kitty/shared';
import { TaskListAccordion } from '../../components/TaskListAccordion';
import { TaskItem } from '../../components/TaskItem';
import { useToggleSet } from './useToggleSet';
import styles from './Home.module.css';

interface PinnedListsProps {
  lists: PinnedListSummary[];
  onChange: () => void;
}

/** Quick-access lists ("I'm in the shop, what do we need?"). */
export const PinnedLists = ({ lists, onChange }: PinnedListsProps) => {
  const expanded = useToggleSet();
  if (lists.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>
          <span className={styles.sectionIcon}>&#128204;</span> Pinned
        </h2>
      </div>
      <div className={styles.pinnedLists}>
        {lists.map((list) => (
          <TaskListAccordion
            key={list._id}
            listId={list._id}
            listName={list.name}
            listType={list.type}
            listColor={list.color}
            items={list.tasks}
            isExpanded={expanded.open.has(list._id)}
            onToggle={() => expanded.toggle(list._id)}
            countDisplay={`${list.tasks.filter((t) => t.state === 'done').length}/${list.tasks.length}`}
            renderItem={(task: Task) => <TaskItem key={task._id} task={task} onStateChange={onChange} />}
            footer={
              <Link to={`/lists/${list._id}`} className={styles.viewListLink}>
                View full list &rarr;
              </Link>
            }
          />
        ))}
      </div>
    </section>
  );
};
