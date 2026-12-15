import React from 'react';
import { Pressable, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface TimerButtonProps {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

export const TimerButton: React.FC<TimerButtonProps> = ({ label, onPress, icon, variant = 'secondary', disabled }) => {
  const theme = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.sm,
        borderRadius: theme.borderRadius.lg,
        backgroundColor: primary ? theme.roles.accent : theme.roles.surfaceHover,
        borderWidth: primary ? 0 : 1,
        borderColor: theme.roles.borderStrong,
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
      })}
    >
      {icon}
      <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: primary ? theme.roles.textOnAccent : theme.roles.text }}>
        {label}
      </Text>
    </Pressable>
  );
};
