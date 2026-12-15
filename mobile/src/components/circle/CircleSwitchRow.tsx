import React from 'react';
import { View, Text, Switch } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface CircleSwitchRowProps {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

/** A labelled switch for circle settings. */
export const CircleSwitchRow: React.FC<CircleSwitchRowProps> = ({ label, hint, value, onChange }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: theme.spacing.md }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
        {hint ? <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{hint}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={(next) => {
          onChange(next);
        }}
        trackColor={{ false: theme.roles.border, true: theme.roles.accent }}
      />
    </View>
  );
};
