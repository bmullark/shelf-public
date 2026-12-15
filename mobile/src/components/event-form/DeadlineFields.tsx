import React from 'react';
import { Checkbox } from '@indy-kitty/ui-primitives';
import type { DeadlineDraft } from '@indy-kitty/shared';
import { DateField } from '../form';
import { TimeField } from '../events/TimeField';

export const DEFAULT_DUE_TIME = '17:00';

interface DeadlineFieldsProps {
  value: DeadlineDraft;
  onChange: (patch: Partial<DeadlineDraft>) => void;
  label?: string;
  hint?: string;
}

/** A due date, then (once there is one) an optional time it's due by. Used by the
 *  event form's Deadline tab and every non-event list's timing. */
export const DeadlineFields: React.FC<DeadlineFieldsProps> = ({ value, onChange, label = 'Due', hint }) => (
  <>
    <DateField
      label={label}
      value={value.deadline}
      onChange={(v) => onChange(v ? { deadline: v } : { deadline: null, time: '' })}
      placeholder="No deadline"
      clearable
      minimumDate={new Date()}
      hint={hint}
    />
    {value.deadline && (
      <>
        <Checkbox checked={Boolean(value.time)} onChange={(on) => onChange({ time: on ? DEFAULT_DUE_TIME : '' })} label="Due at a set time" />
        {Boolean(value.time) && <TimeField label="Time" value={value.time} onChange={(time) => onChange({ time })} />}
      </>
    )}
  </>
);
