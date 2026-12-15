import { buildUpHint, type Task } from '@indy-kitty/shared';
import { Card } from '../ui';
import { TaskItem } from '../TaskItem';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

const TaskGroup = ({ title, hint, tasks }: { title: string; hint?: string; tasks: Task[] }) => {
  const { noteCounts } = useEventOverview();
  if (tasks.length === 0) return null;
  return (
    <Card title={title}>
      {hint && <p className={styles.hint}>{hint}</p>}
      <ul className={styles.rows}>
        {tasks.map((task) => (
          <li key={task._id}>
            <TaskItem task={task} showCheckbox noteCount={noteCounts[task._id] ?? 0} />
          </li>
        ))}
      </ul>
    </Card>
  );
};

/**
 * Build-up: recurring tasks that lead to the event (training runs before a
 * marathon, revision before exams), suggested in planning until it's over.
 * Then the event's one-off tasks.
 */
export const EventTasksSection = () => {
  const { sections, open } = useEventOverview();
  const empty = sections.buildUp.length + sections.tasks.length + sections.lists.length === 0;
  return (
    <>
      <TaskGroup title="Build-up" hint={buildUpHint(sections.buildUp)} tasks={sections.buildUp} />
      <TaskGroup title="Tasks" tasks={sections.tasks} />
      {empty && (
        <Card title="Nothing here yet">
          <p className={styles.hint}>Add a shopping list, a task, or a build-up task that repeats until the day.</p>
          <button type="button" className={styles.menuItem} onClick={() => open({ kind: 'add' })}>+ Add to this event</button>
        </Card>
      )}
    </>
  );
};
