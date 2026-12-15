import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip } from '@indy-kitty/ui-primitives';
import { FormField, type FormFieldProps } from './FormField';

export interface ChipOption<T> {
  value: T;
  label: string;
}

interface ChipGroupProps<T> extends Omit<FormFieldProps, 'children'> {
  options: ChipOption<T>[];
  selected: T | null | undefined;
  onSelect: (value: T) => void;
}

/** Labelled single-choice pills (list type, duration, priority…). */
export function ChipGroup<T extends string | number | null>({ label, required, hint, options, selected, onSelect }: ChipGroupProps<T>) {
  const theme = useTheme();
  return (
    <FormField label={label} required={required} hint={hint}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {options.map((o) => (
          <Chip key={String(o.value)} label={o.label} selected={selected === o.value} onPress={() => onSelect(o.value)} />
        ))}
      </View>
    </FormField>
  );
}
