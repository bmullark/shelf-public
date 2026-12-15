import React from 'react';
import { FormSection, TextField } from '../form';
import { DeadlineFields } from '../event-form/DeadlineFields';
import { useListForm } from './ListFormContext';

/** Optional deadline (date, then an optional time) and weekly target for non-event lists. */
export const ListTimingSection: React.FC = () => {
  const { deadline, deadlineTime, weeklyQuota, patch } = useListForm();
  return (
    <FormSection title="Timing" description="Both optional.">
      <DeadlineFields
        label="Deadline"
        value={{ deadline, time: deadlineTime }}
        onChange={(p) => patch({ ...('deadline' in p && { deadline: p.deadline }), ...('time' in p && { deadlineTime: p.time }) })}
        hint="A hand-in, a booking, a bill: lists with a date count down on Today."
      />
      <TextField
        label="Weekly target"
        value={weeklyQuota}
        onChangeText={(v) => patch({ weeklyQuota: v.replace(/[^0-9]/g, '').slice(0, 2) })}
        placeholder="0"
        keyboardType="number-pad"
        suffix="times per week"
        hint={'Shows on Today as a weekly target, e.g. "Guitar 1/3 this week".'}
      />
    </FormSection>
  );
};
