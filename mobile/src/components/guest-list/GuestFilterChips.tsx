import React from 'react';
import { ScrollView } from 'react-native';
import { Chip } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';
import { guestFilterOptions, type GuestFilter, type GuestSummary } from '@indy-kitty/shared';

interface GuestFilterChipsProps {
  summary: GuestSummary;
  value: GuestFilter;
  onChange: (filter: GuestFilter) => void;
}

export const GuestFilterChips: React.FC<GuestFilterChipsProps> = ({ summary, value, onChange }) => {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.spacing.xs }}>
      {guestFilterOptions(summary).map((option) => {
        const active = option.value === value;
        return (
          <Chip
            key={option.value}
            label={option.label}
            trailing={option.count}
            selected={active}
            onPress={() => onChange(option.value)}
          />
        );
      })}
    </ScrollView>
  );
};
