import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface FormFieldProps {
  label: string;
  required?: boolean;
  /** Help text under the control. */
  hint?: string;
  children?: React.ReactNode;
}

/** Label above, control, optional hint below. Every form field goes through this. */
export const FormField: React.FC<FormFieldProps> = ({ label, required, hint, children }) => {
  const theme = useTheme();
  return (
    <View>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.sm,
        }}
      >
        {label}
        {required ? <Text style={{ color: theme.roles.accentText }}> *</Text> : null}
      </Text>
      {children}
      {hint ? (
        <Text style={{ marginTop: theme.spacing.xs, fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{hint}</Text>
      ) : null}
    </View>
  );
};

/** Shared box style for inputs and picker rows so every control lines up. */
export const useFieldBoxStyle = () => {
  const theme = useTheme();
  return {
    backgroundColor: theme.roles.surface,
    borderWidth: theme.shape.borderWidth,
    borderColor: theme.roles.borderStrong,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  } as const;
};
