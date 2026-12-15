import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface WeekdayPillOption {
  key: string;
  label: string;
  sublabel?: string;
}

interface WeekdayPillsProps {
  options: WeekdayPillOption[];
  selected: string[];
  onToggle: (key: string) => void;
}

/** A row of compact day pills (multi- or single-select is up to the caller). */
export const WeekdayPills: React.FC<WeekdayPillsProps> = ({ options, selected, onToggle }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {options.map((opt) => {
        const active = selected.includes(opt.key);
        return (
          <Pressable
            key={opt.key}
            onPress={() => onToggle(opt.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: active ? theme.roles.accent : theme.colors.neutral[200],
              backgroundColor: active ? theme.roles.accent : theme.roles.bg,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.xs,
                fontFamily: theme.typography.fontFamily.semibold,
                color: active ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              {opt.label}
            </Text>
            {opt.sublabel ? (
              <Text style={{ fontSize: 10, color: active ? theme.roles.textOnAccent : theme.roles.textMuted }}>
                {opt.sublabel}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};
