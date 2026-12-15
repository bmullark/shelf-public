import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox } from '@indy-kitty/ui-primitives';
import type { EventTimesDraft } from '@indy-kitty/shared';
import { DateField } from '../form';
import { TimeField } from '../events/TimeField';

interface EventTimesFieldsProps {
  value: EventTimesDraft;
  onChange: (patch: Partial<EventTimesDraft>) => void;
}

/** All day, Starts (date + time) and Ends (date + time) for a one-off event. Used by
 *  the event form and when editing an event, so both look and behave the same. */
export const EventTimesFields: React.FC<EventTimesFieldsProps> = ({ value, onChange }) => {
  const theme = useTheme();
  const { deadline, endsAt, startTime, endTime, allDay } = value;
  const row = { flexDirection: 'row' as const, gap: theme.spacing.sm, alignItems: 'flex-end' as const };

  return (
    <>
      <Checkbox checked={allDay} onChange={(v) => onChange({ allDay: v })} label="All day" />
      <View style={row}>
        <View style={{ flex: 2 }}>
          <DateField label="Starts" value={deadline} onChange={(v) => onChange({ deadline: v })} placeholder="Pick a date" />
        </View>
        {!allDay && (
          <View style={{ flex: 1 }}>
            <TimeField label="Time" value={startTime} onChange={(v) => onChange({ startTime: v })} />
          </View>
        )}
      </View>
      {deadline && (
        <View style={row}>
          <View style={{ flex: 2 }}>
            <DateField
              label="Ends"
              value={endsAt}
              onChange={(v) => onChange({ endsAt: v && v < deadline ? deadline : v })}
              placeholder="Same day"
              clearable
              minimumDate={new Date(`${deadline}T00:00:00`)}
            />
          </View>
          {!allDay && (
            <View style={{ flex: 1 }}>
              <TimeField label="Time" value={endTime || startTime} onChange={(v) => onChange({ endTime: v })} />
            </View>
          )}
        </View>
      )}
    </>
  );
};
