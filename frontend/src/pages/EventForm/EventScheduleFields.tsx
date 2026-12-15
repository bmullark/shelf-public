import { JS_DAY_SHORT, MONDAY_FIRST_DAYS, DURATION_OPTIONS, INTERVAL_OPTIONS, formatDuration } from '@indy-kitty/shared';
import { useEventForm } from './EventFormContext';
import styles from './EventForm.module.css';

/** When it repeats: weekdays, start time, duration, interval and date range. */
export const EventScheduleFields = () => {
  const { daysOfWeek, startTime, durationMinutes, intervalWeeks, startDate, endDate, toggleDay, patch } = useEventForm();

  return (
    <fieldset className={styles.fieldset}>
      <div className={styles.field}>
        Repeats on
        <div className={styles.chips} role="group" aria-label="Repeats on">
          {MONDAY_FIRST_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={daysOfWeek.includes(d)}
              className={daysOfWeek.includes(d) ? styles.chipActive : styles.chip}
              onClick={() => toggleDay(d)}
            >
              {JS_DAY_SHORT[d]}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          Starts at
          <input className={styles.input} type="time" step={300} value={startTime} onChange={(e) => patch({ startTime: e.target.value })} />
        </label>
        <label className={styles.field}>
          Duration
          <select className={styles.select} value={durationMinutes} onChange={(e) => patch({ durationMinutes: Number(e.target.value) })}>
            {DURATION_OPTIONS.map((m) => (
              <option key={m} value={m}>{formatDuration(m)}</option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          How often
          <select className={styles.select} value={intervalWeeks} onChange={(e) => patch({ intervalWeeks: Number(e.target.value) })}>
            {INTERVAL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.row}>
        <label className={styles.field}>
          From
          <input className={styles.input} type="date" value={startDate} onChange={(e) => e.target.value && patch({ startDate: e.target.value })} />
        </label>
        <label className={styles.field}>
          Until (optional)
          <input className={styles.input} type="date" value={endDate ?? ''} onChange={(e) => patch({ endDate: e.target.value || null })} />
        </label>
      </div>
    </fieldset>
  );
};
