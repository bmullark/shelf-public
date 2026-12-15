import React from 'react';
import { View, TextInput, Text, type TextInputProps } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { FormField, useFieldBoxStyle, type FormFieldProps } from './FormField';

interface TextFieldProps extends Omit<TextInputProps, 'style'>, Omit<FormFieldProps, 'children'> {
  /** Icon shown inside the box, before the text. */
  leading?: React.ReactNode;
  /** Unit or note shown inside the box, after the text (e.g. "min"). */
  suffix?: string;
  width?: number;
}

/** Labelled text input in the shared field box. */
export const TextField: React.FC<TextFieldProps> = ({ label, required, hint, leading, suffix, width, multiline, ...input }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  return (
    <FormField label={label} required={required} hint={hint}>
      <View style={{ ...box, flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', gap: theme.spacing.sm, width }}>
        {leading}
        <TextInput
          {...input}
          multiline={multiline}
          placeholderTextColor={theme.roles.textMuted}
          style={{
            flex: 1,
            padding: 0,
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.text,
            minHeight: multiline ? 72 : undefined,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
        />
        {suffix ? <Text style={{ color: theme.roles.textMuted }}>{suffix}</Text> : null}
      </View>
    </FormField>
  );
};
