import { Link } from 'react-router-dom';
import { describeEventSchedule, type Task } from '@indy-kitty/shared';
import styles from './Events.module.css';

interface ListEventsProps {
  events: Task[];
  /** Linked-task counts keyed by event id. */
  linkedCounts: Record<string, number>;
}

/**
 * A list's recurring events (lessons, appointments, focus blocks). Hidden when
 * there are none; hobby and project lists add them from the page header.
 */
export const ListEvents = ({ events, linkedCounts }: ListEventsProps) => {
  if (events.length === 0) return null;
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Recurring events</h2>
      <ul className={styles.list}>
        {events.map((event) => (
          <li key={event._id}>
            <Link to={`/events/${event._id}`} className={`${styles.card} ${styles.cardBody}`}>
              <span className={styles.title}>{event.title}</span>
              {event.eventSchedule && (
                <span className={styles.meta}>
                  {describeEventSchedule(event.eventSchedule)}
                  {linkedCounts[event._id] ? ` · ${linkedCounts[event._id]} linked` : ''}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
