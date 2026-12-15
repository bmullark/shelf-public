import { useMemo } from 'react';
import {
  occurrencesByDay,
  addDaysKey,
  relativeDayLabel,
  formatClock,
  useAddTaskToWeeklyPlanMutation,
  type EventOccurrence,
} from '@indy-kitty/shared';
import { OccurrenceList } from './OccurrenceList';
import { useOccurrences } from './useOccurrences';
import styles from './Events.module.css';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface WeekScheduleProps {
  /** Monday of the week (local midnight). */
  weekStart: Date;
  /** Task ids already committed to the week. */
  committedTaskIds: Set<string>;
}

/** The week's recurring events Mon → Sun (cancel / move / restore each one),
 *  plus "commit some prep this week?" for events with linked tasks. */
export const WeekSchedule = ({ weekStart, committedTaskIds }: WeekScheduleProps) => {
  const { occurrences, isLoading } = useOccurrences(weekStart, 7);
  const [addTaskToWeeklyPlan] = useAddTaskToWeeklyPlanMutation();
  const byDay = useMemo(() => occurrencesByDay(occurrences), [occurrences]);
  const prepEvents = useMemo(() => {
    const seen = new Set<string>();
    return occurrences.filter((o: EventOccurrence) => {
      if (o.status === 'cancelled' || o.linkedTasks.length === 0 || seen.has(o.event._id)) return false;
      seen.add(o.event._id);
      return true;
    });
  }, [occurrences]);

  const commit = (taskId: string) =>
    addTaskToWeeklyPlan({ taskId, estimatedDay: null }).unwrap().catch((err) => console.error('Failed to commit prep task:', err));

  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>This week&apos;s schedule</h3>
      {!isLoading && occurrences.length === 0 && (
        <p className={styles.empty}>No recurring events this week.</p>
      )}
      {DAY_NAMES.map((name, i) => {
        const dayOccs = byDay[addDaysKey(weekStart, i)] ?? [];
        if (dayOccs.length === 0) return null;
        return (
          <div key={name}>
            <p className={styles.dayLabel}>{name}</p>
            <OccurrenceList occurrences={dayOccs} />
          </div>
        );
      })}

      {prepEvents.map((occ) => (
        <div key={occ.event._id} className={styles.prompt} style={{ marginTop: '0.75rem' }}>
          <p className={styles.promptText}>
            💡 {occ.event.title} is {relativeDayLabel(occ.start)} at {formatClock(occ.start)}. Commit some prep this week?
          </p>
          {occ.linkedTasks
            .filter((t) => t.state !== 'done')
            .map((t) => (
              <div key={t._id} className={styles.promptRow}>
                <span>{t.title}</span>
                {committedTaskIds.has(t._id) ? (
                  <span className={styles.check} aria-label="Committed">✓</span>
                ) : (
                  <button type="button" className={styles.button} onClick={() => commit(t._id)}>
                    + This week
                  </button>
                )}
              </div>
            ))}
        </div>
      ))}
    </section>
  );
};
