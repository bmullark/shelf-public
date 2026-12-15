import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';
import { JS_DAY_SHORT, addDaysKey, type EventOccurrence } from '@indy-kitty/shared';
import { WeekdayPills } from './WeekdayPills';
import { TimeField } from './TimeField';

interface MoveOccurrencePickerProps {
  occurrence: EventOccurrence;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: (newDate: string, newStartTime: string) => void;
}

const localDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Pick a new day (within the occurrence's Mon–Sun week) and time. */
export const MoveOccurrencePicker: React.FC<MoveOccurrencePickerProps> = ({ occurrence, isSaving, onCancel, onConfirm }) => {
  const theme = useTheme();
  const [date, setDate] = useState(occurrence.date);
  const [time, setTime] = useState(occurrence.startTime);

  const options = useMemo(() => {
    const original = localDate(occurrence.occurrenceDate);
    const monday = new Date(original);
    monday.setDate(original.getDate() - ((original.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const key = addDaysKey(monday, i);
      const d = localDate(key);
      return { key, label: JS_DAY_SHORT[d.getDay()], sublabel: String(d.getDate()) };
    });
  }, [occurrence.occurrenceDate]);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <WeekdayPills options={options} selected={[date]} onToggle={setDate} />
      <TimeField label="New time" value={time} onChange={setTime} />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Button variant="ghost" onPress={onCancel} style={{ flex: 1 }}>
          Back
        </Button>
        <Button loading={isSaving} onPress={() => onConfirm(date, time)} style={{ flex: 1 }}>
          Move
        </Button>
      </View>
    </View>
  );
};
