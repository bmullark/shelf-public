import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface ButtonProps {
  onPress: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'soft' | 'danger' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  onPress,
  children,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  textStyle,
}) => {
  const theme = useTheme();

  // Same variants and roles as the web kit (frontend/src/components/ui/Button).
  const palette: Record<NonNullable<ButtonProps['variant']>, { bg: string; pressed: string; fg: string; border: string }> = {
    primary: { bg: theme.roles.accent, pressed: theme.roles.accentHover, fg: theme.roles.textOnAccent, border: 'transparent' },
    secondary: { bg: 'transparent', pressed: theme.roles.surfaceHover, fg: theme.roles.text, border: theme.roles.borderStrong },
    soft: { bg: theme.roles.accentSoft, pressed: theme.roles.accentSoft, fg: theme.roles.accentText, border: 'transparent' },
    ghost: { bg: 'transparent', pressed: theme.roles.surfaceHover, fg: theme.roles.textMuted, border: 'transparent' },
    danger: { bg: theme.roles.danger, pressed: theme.roles.danger, fg: theme.roles.textOnAccent, border: 'transparent' },
  };
  const tone = palette[variant] ?? palette.primary;

  const sizing = {
    small: { minHeight: theme.shape.controlHeightSm, paddingHorizontal: theme.shape.controlPaddingX * 0.75, fontSize: theme.typography.fontSize.sm },
    medium: { minHeight: theme.shape.controlHeightMd, paddingHorizontal: theme.shape.controlPaddingX, fontSize: theme.typography.fontSize.base },
    large: { minHeight: theme.shape.controlHeightLg, paddingHorizontal: theme.shape.controlPaddingX * 1.25, fontSize: theme.typography.fontSize.lg },
  }[size] ?? { minHeight: theme.shape.controlHeightMd, paddingHorizontal: theme.shape.controlPaddingX, fontSize: theme.typography.fontSize.base };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed ? tone.pressed : tone.bg,
          borderColor: tone.border,
          borderWidth: theme.shape.borderWidth,
          borderRadius: theme.shape.radiusControl,
          minHeight: sizing.minHeight,
          paddingHorizontal: sizing.paddingHorizontal,
          ...(fullWidth && { width: '100%' }),
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={tone.fg} />
      ) : (
        <Text
          style={[
            styles.text,
            {
              color: tone.fg,
              fontSize: sizing.fontSize,
              fontFamily: theme.typography.fontFamily.semibold,
            },
            textStyle,
          ]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  text: {
    textAlign: 'center',
  },
});
