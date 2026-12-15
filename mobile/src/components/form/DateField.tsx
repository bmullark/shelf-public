import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '@indy-kitty/theme';
import { Calendar, X } from 'lucide-react-native';
import { dayKey } from '@indy-kitty/shared';
import { FormField, useFieldBoxStyle } from './FormField';

interface DateFieldProps {
  label: string;
  /** 'YYYY-MM-DD' or null. */
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  clearable?: boolean;
  hint?: string;
  minimumDate?: Date;
  /** Overrides the default "1 Dec 2026" display (e.g. "Today"). */
  format?: (key: string) => string;
}

const toDate = (key: string | null): Date => {
  if (!key) return new Date();
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const display = (key: string) =>
  toDate(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** A tappable local date ('YYYY-MM-DD') in the shared field box that opens the native date picker. */
export const DateField: React.FC<DateFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'Pick a date',
  clearable = false,
  hint,
  minimumDate,
  format = display,
}) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const [open, setOpen] = useState(false);

  const handleChange = (_e: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (date) onChange(dayKey(date));
  };

  return (
    <FormField label={label} hint={hint}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? format(value) : placeholder}`}
        style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
      >
        <Calendar size={16} color={theme.roles.textMuted} />
        <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: value ? theme.roles.text : theme.roles.textMuted }}>
          {value ? format(value) : placeholder}
        </Text>
        {clearable && value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={8} accessibilityLabel={`Clear ${label}`}>
            <X size={16} color={theme.roles.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>
      {open && (
        <View>
          <DateTimePicker
            value={toDate(value)}
            mode="date"
            minimumDate={minimumDate}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={handleChange}
          />
        </View>
      )}
    </FormField>
  );
};
