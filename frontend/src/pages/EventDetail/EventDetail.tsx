import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useGetEventQuery, useArchiveTaskMutation, describeEventSchedule } from '@indy-kitty/shared';
import { OccurrenceList } from '../../components/Events';
import { buttonClass, cx, BackLink } from '../../components/ui';
import eventStyles from '../../components/Events/Events.module.css';
import styles from '../EventForm/EventForm.module.css';
import { LinkedTasks } from './LinkedTasks';

const INITIAL_VISIBLE = 4;

/** A recurring event: schedule, next occurrences (cancel / move one) and linked tasks. */
export const EventDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const { data, isLoading, error } = useGetEventQuery(id!);
  const [archiveTask, { isLoading: isArchiving }] = useArchiveTaskMutation();
  const [showAll, setShowAll] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (isLoading) return <div className={styles.container}>Loading event…</div>;
  if (error || !data) return <div className={styles.container}>Event not found or access denied</div>;

  const { event, upcoming, linkedTasks } = data;
  const list = event.list && typeof event.list !== 'string' ? event.list : null;
  const visible = showAll ? upcoming : upcoming.slice(0, INITIAL_VISIBLE);

  const handleDelete = async () => {
    try {
      await archiveTask({ id: event._id }).unwrap();
      navigate(list ? `/lists/${list._id}` : '/calendar');
    } catch (err) {
      console.error('Failed to delete event:', err);
    }
  };

  return (
    <div className={styles.container}>
      <BackLink fallback={list ? `/lists/${list._id}` : '/calendar'} fallbackLabel={list ? list.name : 'Calendar'} className={styles.backLink} />
      <div className={eventStyles.promptRow}>
        <h1 className={styles.heading}>{event.title}</h1>
        <Link to={`/events/${event._id}/edit`} state={routeState} className={styles.secondary}>Edit</Link>
      </div>
      <div>
        <p className={styles.subtitle}>🔁 {describeEventSchedule(event.eventSchedule)}</p>
        {event.eventSchedule.location && <p className={styles.subtitle}>📍 {event.eventSchedule.location}</p>}
        {event.description && <p className={styles.subtitle}>{event.description}</p>}
      </div>

      <section className={eventStyles.section}>
        <h2 className={eventStyles.sectionTitle}>Coming up</h2>
        {upcoming.length === 0 ? (
          <p className={eventStyles.empty}>No occurrences in the next 8 weeks.</p>
        ) : (
          <OccurrenceList occurrences={visible} showDay />
        )}
        {upcoming.length > INITIAL_VISIBLE && (
          <button type="button" className={cx(buttonClass({ variant: 'ghost' }), eventStyles.ghostButton)} style={{ marginTop: '0.5rem' }} onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Show fewer' : `Show all ${upcoming.length}`}
          </button>
        )}
      </section>

      <LinkedTasks eventId={event._id} eventListId={list?._id} linkedTasks={linkedTasks} />

      <div className={styles.actions}>
        {confirmingDelete ? (
          <>
            <span className={styles.hint}>Removes all future occurrences. Linked tasks are kept.</span>
            <button type="button" className={styles.secondary} onClick={() => setConfirmingDelete(false)}>Keep</button>
            <button type="button" className={styles.danger} disabled={isArchiving} onClick={handleDelete}>Delete event</button>
          </>
        ) : (
          <button type="button" className={styles.danger} onClick={() => setConfirmingDelete(true)}>Delete event</button>
        )}
      </div>
    </div>
  );
};
