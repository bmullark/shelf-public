import { useMemo } from 'react';
import { eventListsOn, isActiveOccurrence, localDayRange, useGetCalendarQuery } from '@indy-kitty/shared';
import { EventListCard } from './EventListCard';
import { OccurrenceList } from './OccurrenceList';
import { useOccurrences } from './useOccurrences';
import styles from './Events.module.css';

interface DayScheduleProps {
  date: Date;
  /** `null` renders just the cards, e.g. as rows inside Today's plan. */
  title?: string | null;
}

/** The day's events: dated events (a dinner) first, then recurring ones in time order. */
export const DaySchedule = ({ date, title = 'Schedule' }: DayScheduleProps) => {
  const { occurrences } = useOccurrences(date, 1);
  const range = useMemo(() => localDayRange(date), [date.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const { data: calendar } = useGetCalendarQuery(range);
  const active = occurrences.filter(isActiveOccurrence);
  const events = eventListsOn(calendar?.lists ?? [], date);
  if (active.length === 0 && events.length === 0) return null;

  const cards = (
    <>
      {events.length > 0 && (
        <ul className={styles.list}>
          {events.map((event) => (
            <EventListCard key={event._id} event={event} />
          ))}
        </ul>
      )}
      {active.length > 0 && <OccurrenceList occurrences={active} />}
    </>
  );
  if (title === null) return cards;

  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>
        {title} ({events.length + active.length})
      </h3>
      {cards}
    </section>
  );
};
