import React, { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { MoreHorizontal } from 'lucide-react-native';
import { occurrencesByDay, addDaysKey, type EventOccurrence } from '@indy-kitty/shared';
import { EventOccurrenceCard } from './EventOccurrenceCard';
import { OccurrenceActionSheet } from './OccurrenceActionSheet';
import { useOccurrences } from './useOccurrences';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface WeekScheduleOverviewProps {
  /** Monday of the week (local midnight). */
  weekStart: Date;
  onOpenEvent?: (eventId: string) => void;
}

/** The week's recurring events, Mon → Sun. Each occurrence can be cancelled,
 *  moved or restored for this week only. */
export const WeekScheduleOverview: React.FC<WeekScheduleOverviewProps> = ({ weekStart, onOpenEvent }) => {
  const theme = useTheme();
  const { occurrences, isLoading } = useOccurrences(weekStart, 7);
  const [acting, setActing] = useState<EventOccurrence | null>(null);
  const byDay = useMemo(() => occurrencesByDay(occurrences), [occurrences]);

  if (!isLoading && occurrences.length === 0) {
    return (
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, paddingVertical: theme.spacing.md }}>
        No recurring events this week. Add one (a lesson, appointment or focus block) from the + menu.
      </Text>
    );
  }

  return (
    <View style={{ gap: theme.spacing.md }}>
      {DAY_NAMES.map((name, i) => {
        const dayOccs = byDay[addDaysKey(weekStart, i)] ?? [];
        if (dayOccs.length === 0) return null;
        return (
          <View key={name} style={{ gap: theme.spacing.xs }}>
            <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted }}>
              {name}
            </Text>
            {dayOccs.map((occ) => (
              <EventOccurrenceCard
                key={`${occ.event._id}-${occ.occurrenceDate}`}
                occurrence={occ}
                onPress={() => setActing(occ)}
                right={
                  <Pressable onPress={() => setActing(occ)} hitSlop={8} accessibilityLabel={`Change ${occ.event.title}`}>
                    <MoreHorizontal size={20} color={theme.roles.textMuted} />
                  </Pressable>
                }
              />
            ))}
          </View>
        );
      })}
      <OccurrenceActionSheet occurrence={acting} onClose={() => setActing(null)} onOpenEvent={onOpenEvent} />
    </View>
  );
};
