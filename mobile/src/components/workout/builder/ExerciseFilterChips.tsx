import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface ExerciseFilterChipsProps {
  label: string;
  options: string[];
  value: string | null;
  onChange: (value: string | null) => void;
}

/** A horizontal row of single-select filter pills ("All" + the given options), led by a label. */
export const ExerciseFilterChips: React.FC<ExerciseFilterChipsProps> = ({ label, options, value, onChange }) => {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.xs, gap: theme.spacing.sm }}
    >
      <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted, marginRight: theme.spacing.xs }}>
        {label}
      </Text>
      {[null, ...options].map((option) => {
        const active = value === option;
        return (
          <Pressable
            key={option ?? 'all'}
            onPress={() => onChange(option)}
            style={{
              height: 32,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.borderRadius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? theme.roles.accent : theme.roles.surface,
              borderWidth: theme.shape.borderWidth,
              borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                lineHeight: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.medium,
                color: active ? theme.roles.textOnAccent : theme.roles.textMuted,
                textTransform: 'capitalize',
              }}
            >
              {option ?? 'All'}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};
