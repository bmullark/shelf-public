import { useState } from 'react';
import { subListOf, type NoteCounts, type Task } from '@indy-kitty/shared';
import { Button } from '../../components/ui';
import { SubListCard } from '../../components/SubLists';
import { ListTaskRow } from './ListTaskRow';
import styles from './ListDetail.module.css';

interface TaskGroupProps {
  title: string;
  tasks: Task[];
  noteCounts?: NoteCounts;
}

/** A heading, then the items in one card. Rows that open a list show as list cards below it. */
export const TaskGroup = ({ title, tasks, noteCounts = {} }: TaskGroupProps) => {
  if (tasks.length === 0) return null;
  const rows = tasks.filter((t) => !subListOf(t));
  const lists = tasks.filter((t) => subListOf(t));
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {rows.length > 0 && (
        <ul className={styles.group}>
          {rows.map((t) => (
            <ListTaskRow key={t._id} task={t} noteCount={noteCounts[t._id] ?? 0} />
          ))}
        </ul>
      )}
      {lists.length > 0 && (
        <ul className={styles.cards}>
          {lists.map((t) => (
            <SubListCard key={t._id} list={subListOf(t)!} isPrivate={t.isPrivate} />
          ))}
        </ul>
      )}
    </section>
  );
};

interface ListTaskSectionsProps {
  todo: Task[];
  done: Task[];
  noteCounts?: NoteCounts;
  /** Open items, grouped (household rooms); defaults to one "To do" group. */
  groups?: { key: string; title: string; tasks: Task[] }[];
}

/** Open items (one card, or a card per group), then done ones folded behind "Show n done". */
export const ListTaskSections = ({ todo, done, noteCounts = {}, groups }: ListTaskSectionsProps) => {
  const [showDone, setShowDone] = useState(false);
  if (todo.length + done.length === 0) return <p className={styles.empty}>Nothing here yet. Use + to add an item, a note or a list.</p>;
  return (
    <>
      {(groups ?? [{ key: 'todo', title: `To do (${todo.length})`, tasks: todo }]).map((g) => (
        <TaskGroup key={g.key} title={g.title} tasks={g.tasks} noteCounts={noteCounts} />
      ))}
      {done.length > 0 && (
        <>
          <div>
            <Button variant="ghost" size="sm" onClick={() => setShowDone((v) => !v)}>
              {showDone ? 'Hide done' : `Show ${done.length} done`}
            </Button>
          </div>
          {showDone && <TaskGroup title={`Done (${done.length})`} tasks={done} noteCounts={noteCounts} />}
        </>
      )}
    </>
  );
};
