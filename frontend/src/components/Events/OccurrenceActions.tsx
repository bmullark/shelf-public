import { useMemo, useState } from 'react';
import {
  useSetEventOccurrenceMutation,
  addDaysKey,
  JS_DAY_SHORT,
  type EventOccurrence,
  type EventOccurrenceStatus,
} from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './Events.module.css';

interface OccurrenceActionsProps {
  occurrence: EventOccurrence;
  onDone: () => void;
}

const localDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Cancel / move (within its Mon–Sun week) / restore one occurrence. */
export const OccurrenceActions = ({ occurrence, onDone }: OccurrenceActionsProps) => {
  const [setOccurrence, { isLoading }] = useSetEventOccurrenceMutation();
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(occurrence.date);
  const [time, setTime] = useState(occurrence.startTime);

  const weekDays = useMemo(() => {
    const original = localDate(occurrence.occurrenceDate);
    const monday = new Date(original);
    monday.setDate(original.getDate() - ((original.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const key = addDaysKey(monday, i);
      const d = localDate(key);
      return { key, label: `${JS_DAY_SHORT[d.getDay()]} ${d.getDate()}` };
    });
  }, [occurrence.occurrenceDate]);

  const submit = async (status: EventOccurrenceStatus, extra: { newDate?: string; newStartTime?: string } = {}) => {
    try {
      await setOccurrence({ id: occurrence.event._id, date: occurrence.occurrenceDate, status, ...extra }).unwrap();
      onDone();
    } catch (err) {
      console.error('Failed to update occurrence:', err);
    }
  };

  if (moving) {
    return (
      <div className={styles.actionsPanel}>
        <select className={styles.select} value={date} onChange={(e) => setDate(e.target.value)} aria-label="New day">
          {weekDays.map((d) => (
            <option key={d.key} value={d.key}>{d.label}</option>
          ))}
        </select>
        <input className={styles.input} type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} aria-label="New time" />
        <button type="button" className={styles.button} disabled={isLoading} onClick={() => submit('moved', { newDate: date, newStartTime: time })}>
          Move
        </button>
        <button type="button" className={cx(buttonClass({ variant: 'ghost' }), styles.ghostButton)} onClick={() => setMoving(false)}>Back</button>
      </div>
    );
  }

  return (
    <div className={styles.actionsPanel}>
      {occurrence.status !== 'cancelled' && (
        <>
          <button type="button" className={cx(buttonClass({ variant: 'ghost' }), styles.ghostButton)} onClick={() => setMoving(true)}>Move this one</button>
          <button type="button" className={cx(buttonClass({ variant: 'danger' }), styles.dangerButton)} disabled={isLoading} onClick={() => submit('cancelled')}>
            Cancel this one
          </button>
        </>
      )}
      {occurrence.status !== 'scheduled' && (
        <button type="button" className={cx(buttonClass({ variant: 'ghost' }), styles.ghostButton)} disabled={isLoading} onClick={() => submit('scheduled')}>
          Restore original time
        </button>
      )}
      <button type="button" className={cx(buttonClass({ variant: 'ghost' }), styles.ghostButton)} onClick={onDone}>Close</button>
    </div>
  );
};
