import type { EventTimesDraft } from '@indy-kitty/shared';
import { Checkbox, Field, Input } from '../ui';
import styles from './Events.module.css';

interface EventTimesFieldsProps {
  value: EventTimesDraft;
  onChange: (patch: Partial<EventTimesDraft>) => void;
}

/** All day, Starts (date + time) and Ends (date + time) for a one-off event. Used by
 *  the event form and when editing an event, so both look and behave the same. */
export const EventTimesFields = ({ value: times, onChange: patch }: EventTimesFieldsProps) => (
  <>
    <Checkbox label="All day" checked={times.allDay} onChange={(e) => patch({ allDay: e.target.checked })} />
    <div className={styles.pair}>
      <Field label="Starts">{(c) => <Input {...c} type="date" value={times.deadline ?? ''} onChange={(e) => patch({ deadline: e.target.value || null })} />}</Field>
      {!times.allDay && (
        <Field label="Start time">{(c) => <Input {...c} type="time" value={times.startTime} disabled={!times.deadline} onChange={(e) => patch({ startTime: e.target.value })} />}</Field>
      )}
    </div>
    <div className={styles.pair}>
      <Field label="Ends" hint={times.allDay ? 'For a trip or festival over several days.' : 'Leave empty to end the same day.'}>
        {(c) => <Input {...c} type="date" value={times.endsAt ?? ''} min={times.deadline ?? undefined} disabled={!times.deadline} onChange={(e) => patch({ endsAt: e.target.value || null })} />}
      </Field>
      {!times.allDay && (
        <Field label="End time">{(c) => <Input {...c} type="time" value={times.endTime} disabled={!times.deadline} onChange={(e) => patch({ endTime: e.target.value })} />}</Field>
      )}
    </div>
  </>
);
