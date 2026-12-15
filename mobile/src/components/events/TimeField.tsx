import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '@indy-kitty/theme';
import { Clock } from 'lucide-react-native';
import { FormField, useFieldBoxStyle } from '../form/FormField';

interface TimeFieldProps {
  /** 'HH:mm' */
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

const toDate = (hhmm: string): Date => {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

/** A tappable 'HH:mm' value that opens the native time picker. */
export const TimeField: React.FC<TimeFieldProps> = ({ value, onChange, label }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const [open, setOpen] = useState(false);

  const handleChange = (_event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (date) onChange(`${pad(date.getHours())}:${pad(date.getMinutes())}`);
  };

  const control = (
    <>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Time'} ${value}`}
        style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
      >
        <Clock size={18} color={theme.roles.textMuted} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{value}</Text>
      </Pressable>
      {open && (
        <DateTimePicker
          value={toDate(value)}
          mode="time"
          is24Hour
          minuteInterval={5}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
        />
      )}
    </>
  );

  return label ? <FormField label={label}>{control}</FormField> : <View>{control}</View>;
};
