import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Minus, Plus } from 'lucide-react-native';

interface StepperProps {
  label: string;
  value: string;
  onDecrement: () => void;
  onIncrement: () => void;
  decrementDisabled?: boolean;
  incrementDisabled?: boolean;
  accessory?: React.ReactNode;
}

const StepButton: React.FC<{ onPress: () => void; disabled?: boolean; label: string; children: React.ReactNode }> = ({ onPress, disabled, label, children }) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.roles.surfaceHover,
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      {children}
    </Pressable>
  );
};

/** Label on the left, − value + on the right. */
export const Stepper: React.FC<StepperProps> = ({ label, value, onDecrement, onIncrement, decrementDisabled, incrementDisabled, accessory }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.sm, gap: theme.spacing.md }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
        {accessory}
      </View>
      <StepButton onPress={onDecrement} disabled={decrementDisabled} label={`Decrease ${label}`}>
        <Minus size={20} color={theme.roles.text} />
      </StepButton>
      <Text style={{ minWidth: 64, textAlign: 'center', fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text, fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <StepButton onPress={onIncrement} disabled={incrementDisabled} label={`Increase ${label}`}>
        <Plus size={20} color={theme.roles.text} />
      </StepButton>
    </View>
  );
};
