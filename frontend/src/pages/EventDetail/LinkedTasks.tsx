import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useCreateEventLinkedTaskMutation,
  useSetEventLinkedTaskMutation,
  useGetTasksQuery,
  type Task,
} from '@indy-kitty/shared';
import { buttonClass, cx } from '../../components/ui';
import eventStyles from '../../components/Events/Events.module.css';
import styles from '../EventForm/EventForm.module.css';

interface LinkedTasksProps {
  eventId: string;
  eventListId?: string;
  linkedTasks: Task[];
}

const listIdOf = (task: Task) => (typeof task.list === 'string' ? task.list : task.list?._id);

/** Tasks that belong to / prep for the event: quick add, link existing, unlink. */
export const LinkedTasks = ({ eventId, eventListId, linkedTasks }: LinkedTasksProps) => {
  const [title, setTitle] = useState('');
  const [picking, setPicking] = useState('');
  const [createLinked, { isLoading: isCreating }] = useCreateEventLinkedTaskMutation();
  const [setLinked] = useSetEventLinkedTaskMutation();
  const { data } = useGetTasksQuery();

  const linkedIds = useMemo(() => new Set(linkedTasks.map((t) => t._id)), [linkedTasks]);
  const candidates = useMemo(
    () =>
      (data?.tasks ?? [])
        .filter((t) => !t.eventSchedule && !t.isTemplate && t.state !== 'done' && !linkedIds.has(t._id))
        .sort((a, b) => Number(listIdOf(b) === eventListId) - Number(listIdOf(a) === eventListId)),
    [data, linkedIds, eventListId]
  );

  const add = async () => {
    if (!title.trim()) return;
    try {
      await createLinked({ id: eventId, title: title.trim() }).unwrap();
      setTitle('');
    } catch (err) {
      console.error('Failed to add linked task:', err);
    }
  };

  const link = async (taskId: string, linked: boolean) => {
    try {
      await setLinked({ id: eventId, taskId, linked }).unwrap();
      setPicking('');
    } catch (err) {
      console.error('Failed to update linked task:', err);
    }
  };

  return (
    <section className={eventStyles.section}>
      <h2 className={eventStyles.sectionTitle}>Linked tasks ({linkedTasks.length})</h2>
      <p className={styles.hint}>
        Prep or follow-up for this event (e.g. practice before a lesson). They&apos;re suggested in your daily and weekly plans as the event approaches.
      </p>
      <ul className={eventStyles.list} style={{ margin: '0.5rem 0' }}>
        {linkedTasks.map((task) => (
          <li key={task._id} className={eventStyles.promptRow}>
            <Link to={`/tasks/${task._id}`}>{task.state === 'done' ? '✓ ' : ''}{task.title}</Link>
            <button type="button" className={cx(buttonClass({ variant: 'ghost' }), eventStyles.ghostButton)} onClick={() => link(task._id, false)} aria-label={`Unlink ${task.title}`}>
              Unlink
            </button>
          </li>
        ))}
      </ul>
      <form
        className={styles.row}
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input className={styles.input} style={{ flex: 1 }} placeholder="Add a linked task, e.g. Practice scales" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit" className={styles.primary} disabled={isCreating || !title.trim()}>Add</button>
      </form>
      <div className={styles.row} style={{ marginTop: '0.5rem' }}>
        <select className={styles.select} style={{ flex: 1 }} value={picking} onChange={(e) => setPicking(e.target.value)} aria-label="Link an existing task">
          <option value="">Link an existing task…</option>
          {candidates.map((t) => (
            <option key={t._id} value={t._id}>{t.title}</option>
          ))}
        </select>
        <button type="button" className={styles.secondary} disabled={!picking} onClick={() => link(picking, true)}>Link</button>
      </div>
    </section>
  );
};
