import React, { useState, useMemo } from 'react';
import { TextInput, View, Text, StyleSheet, TextInputProps, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  containerStyle,
  inputStyle,
  labelStyle,
  errorStyle,
  ...textInputProps
}) => {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const inputDynamicStyle: TextStyle = useMemo(() => ({
    backgroundColor: theme.roles.bg,
    borderWidth: theme.shape.borderWidth,
    borderColor: error
      ? theme.roles.danger
      : isFocused
      ? theme.roles.accent
      : theme.colors.neutral[300],
    borderRadius: theme.shape.radiusControl,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    fontSize: theme.typography.fontSize.base,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.roles.text,
  }), [theme, error, isFocused]);

  const labelDynamicStyle: TextStyle = useMemo(() => ({
    color: theme.roles.text,
    fontSize: theme.typography.fontSize.sm,
    fontFamily: theme.typography.fontFamily.medium,
    marginBottom: theme.spacing.xs,
  }), [theme]);

  const errorDynamicStyle: TextStyle = useMemo(() => ({
    color: theme.roles.danger,
    fontSize: theme.typography.fontSize.sm,
    marginTop: theme.spacing.xs,
  }), [theme]);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, labelDynamicStyle, labelStyle]}>
          {label}
        </Text>
      )}
      <TextInput
        {...textInputProps}
        onFocus={(e) => {
          setIsFocused(true);
          textInputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          textInputProps.onBlur?.(e);
        }}
        style={[styles.input, inputDynamicStyle, inputStyle]}
        placeholderTextColor={theme.roles.textMuted}
      />
      {error && (
        <Text style={[styles.error, errorDynamicStyle, errorStyle]}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    // Empty style for overriding
  },
  input: {
    // Empty style for overriding
  },
  error: {
    // Empty style for overriding
  },
});
