import React from 'react';
import { Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check } from 'lucide-react-native';
import { useFieldBoxStyle } from './FormField';

interface OptionRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  leading?: React.ReactNode;
}

/** A full-width choice in the shared field box; highlighted with a tick when selected. */
export const OptionRow: React.FC<OptionRowProps> = ({ label, selected, onPress, leading }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{
        ...box,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        borderColor: selected ? theme.roles.accent : box.borderColor,
      }}
    >
      {leading}
      <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
      {selected && <Check size={18} color={theme.roles.accentText} />}
    </Pressable>
  );
};
