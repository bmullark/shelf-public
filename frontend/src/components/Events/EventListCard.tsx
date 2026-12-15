import { Link } from 'react-router-dom';
import { eventTimeLabel, type List } from '@indy-kitty/shared';
import { getListColor } from '../../config/listColors';
import styles from './Events.module.css';

interface EventListCardProps {
  event: Pick<List, '_id' | 'name' | 'color' | 'allDay' | 'deadline' | 'endsAt'>;
}

/** A dated event (an event list, e.g. a dinner) on the day's schedule. Matches {@link EventOccurrenceCard}. */
export const EventListCard = ({ event }: EventListCardProps) => (
  <li>
    <div className={styles.card}>
      <div className={styles.rail} style={{ background: getListColor(event.color) }} />
      <Link to={`/lists/${event._id}`} className={styles.cardBody}>
        <span className={styles.timeRow}>
          <span className={styles.timeBadge}>🕒 {eventTimeLabel(event)}</span>
        </span>
        <span className={styles.title}>{event.name}</span>
        <span className={styles.meta}>Event</span>
      </Link>
    </div>
  </li>
);
