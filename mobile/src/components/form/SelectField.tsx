import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronDown } from 'lucide-react-native';
import { FormField, useFieldBoxStyle, type FormFieldProps } from './FormField';

interface SelectFieldProps extends Omit<FormFieldProps, 'children'> {
  /** Shown when set; otherwise the placeholder is shown muted. */
  value?: string | null;
  placeholder: string;
  onPress: () => void;
  leading?: React.ReactNode;
  /** Replaces the value text, e.g. avatars. */
  children?: React.ReactNode;
}

/** Labelled row that opens a picker: value (or placeholder) and a chevron. */
export const SelectField: React.FC<SelectFieldProps> = ({ label, required, hint, value, placeholder, onPress, leading, children }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  return (
    <FormField label={label} required={required} hint={hint}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        style={{ ...box, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
      >
        {leading}
        <View style={{ flex: 1 }}>
          {children ?? (
            <Text numberOfLines={1} style={{ fontSize: theme.typography.fontSize.base, color: value ? theme.roles.text : theme.roles.textMuted }}>
              {value || placeholder}
            </Text>
          )}
        </View>
        <ChevronDown size={18} color={theme.roles.textMuted} />
      </Pressable>
    </FormField>
  );
};
