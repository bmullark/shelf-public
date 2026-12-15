import type { DeadlineDraft } from '@indy-kitty/shared';
import { Checkbox, Field, Input } from '../ui';
import styles from './Events.module.css';

export const DEFAULT_DUE_TIME = '17:00';

interface DeadlineFieldsProps {
  value: DeadlineDraft;
  onChange: (patch: Partial<DeadlineDraft>) => void;
  label?: string;
  hint?: string;
}

/** A due date, then (once there is one) an optional time it's due by. Used by the event
 *  form's Deadline tab and the new-list form, so both look and behave the same. */
export const DeadlineFields = ({ value, onChange, label = 'Due', hint }: DeadlineFieldsProps) => (
  <>
    <div className={styles.pair}>
      <Field label={label} hint={hint}>
        {(c) => <Input {...c} type="date" value={value.deadline ?? ''} onChange={(e) => onChange(e.target.value ? { deadline: e.target.value } : { deadline: null, time: '' })} />}
      </Field>
      {value.deadline && value.time && (
        <Field label="Time">{(c) => <Input {...c} type="time" value={value.time} onChange={(e) => onChange({ time: e.target.value })} />}</Field>
      )}
    </div>
    {value.deadline && (
      <Checkbox label="Due at a set time" checked={Boolean(value.time)} onChange={(e) => onChange({ time: e.target.checked ? DEFAULT_DUE_TIME : '' })} />
    )}
  </>
);
