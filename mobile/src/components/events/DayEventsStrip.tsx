import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Clock } from 'lucide-react-native';
import { formatTimeRange, isActiveOccurrence } from '@indy-kitty/shared';
import { useOccurrences } from './useOccurrences';

interface DayEventsStripProps {
  /** Local midnight of the day. */
  date: Date;
}

/** Compact "fixed slots" line-up for a day, so tasks get planned around them. */
export const DayEventsStrip: React.FC<DayEventsStripProps> = ({ date }) => {
  const theme = useTheme();
  const { occurrences } = useOccurrences(date, 1);
  const active = useMemo(() => occurrences.filter(isActiveOccurrence), [occurrences]);
  if (active.length === 0) return null;

  return (
    <View style={{ gap: 4, marginBottom: theme.spacing.lg }}>
      {active.map((occ) => (
        <View
          key={`${occ.event._id}-${occ.occurrenceDate}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingVertical: 6,
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <Clock size={14} color={theme.roles.accentText} />
          <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.accentText }}>
            {formatTimeRange(occ)}
          </Text>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
            {occ.event.title}
          </Text>
        </View>
      ))}
    </View>
  );
};
