import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatTimeRange, relativeDayLabel, type EventOccurrence, type OccurrenceRef } from '@indy-kitty/shared';
import { getListColor } from '../../config/listColors';
import styles from './Events.module.css';

interface EventOccurrenceCardProps {
  occurrence: EventOccurrence;
  showDay?: boolean;
  /** Trailing actions slot. */
  actions?: ReactNode;
  /** Expanded panel under the card (e.g. cancel / move controls). */
  footer?: ReactNode;
}

const occurrenceRef = ({ occurrenceDate, date, startTime }: EventOccurrence): OccurrenceRef => ({ occurrenceDate, date, startTime });

/** A time-slotted event: coloured rail, time badge, title, list / location and prep progress. */
export const EventOccurrenceCard = ({ occurrence, showDay = false, actions, footer }: EventOccurrenceCardProps) => {
  const cancelled = occurrence.status === 'cancelled';
  const list = occurrence.event.list && typeof occurrence.event.list !== 'string' ? occurrence.event.list : null;
  const location = occurrence.event.eventSchedule.location;
  const time = formatTimeRange(occurrence);
  const meta = [
    list?.name,
    location,
    occurrence.linkedTasks.length > 0 && !cancelled
      ? `Prep ${occurrence.prepCompletions}× · ${occurrence.linkedTasks.length} linked`
      : null,
  ].filter(Boolean);

  return (
    <li>
      <div className={`${styles.card} ${cancelled ? styles.cardCancelled : ''}`}>
        <div className={styles.rail} style={{ background: getListColor(list?.color) }} />
        <Link
          to={`/events/${occurrence.event._id}`}
          state={{ occurrence: occurrenceRef(occurrence) }}
          className={styles.cardBody}
        >
          <span className={styles.timeRow}>
            <span className={styles.timeBadge}>🕒 {showDay ? `${relativeDayLabel(occurrence.start)} · ${time}` : time}</span>
            {occurrence.status === 'moved' && <span className={styles.status}>Moved</span>}
            {cancelled && <span className={styles.status}>Cancelled</span>}
          </span>
          <span className={`${styles.title} ${cancelled ? styles.titleStruck : ''}`}>{occurrence.event.title}</span>
          {meta.length > 0 && <span className={styles.meta}>{meta.join(' · ')}</span>}
        </Link>
        {actions && <div className={styles.cardActions}>{actions}</div>}
      </div>
      {footer}
    </li>
  );
};
