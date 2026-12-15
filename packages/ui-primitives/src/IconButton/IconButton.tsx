import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface IconButtonProps {
  /** An icon element, e.g. <X size={20} color={...} />. */
  children: React.ReactNode;
  onPress: () => void;
  /** Required for screen readers — icon-only buttons have no visible text. */
  accessibilityLabel: string;
  /** `accent`: the theme's action colour, as on the Home "+" (pair with a `textOnAccent` icon). */
  variant?: 'plain' | 'filled' | 'accent';
  size?: number;
  disabled?: boolean;
  style?: ViewStyle;
}

export const IconButton: React.FC<IconButtonProps> = ({
  children,
  onPress,
  accessibilityLabel,
  variant = 'plain',
  size = 40,
  disabled = false,
  style,
}) => {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: theme.borderRadius.full,
          backgroundColor:
            variant === 'accent'
              ? theme.roles.accent
              : variant === 'filled'
                ? theme.roles.surface
                : theme.colors.transparent,
          opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
