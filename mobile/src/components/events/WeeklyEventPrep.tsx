import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Lightbulb, Check, Plus } from 'lucide-react-native';
import { useAddTaskToWeeklyPlanMutation, relativeDayLabel, formatClock, type EventOccurrence } from '@indy-kitty/shared';
import { useOccurrences } from './useOccurrences';

interface WeeklyEventPrepProps {
  weekStart: Date;
  /** Monday 'YYYY-MM-DD' of the weekly plan. */
  weekStartDate: string;
  /** Task ids already committed to the week. */
  committedTaskIds: Set<string>;
}

/** "You have Piano lesson on Wed — commit some practice this week?" Linked tasks
 *  can be committed to the week (no day), then pencilled onto days in Days. */
export const WeeklyEventPrep: React.FC<WeeklyEventPrepProps> = ({ weekStart, weekStartDate, committedTaskIds }) => {
  const theme = useTheme();
  const { occurrences } = useOccurrences(weekStart, 7);
  const [addTaskToWeeklyPlan] = useAddTaskToWeeklyPlanMutation();

  const firstPerEvent = useMemo(() => {
    const seen = new Set<string>();
    return occurrences.filter((o: EventOccurrence) => {
      if (o.status === 'cancelled' || o.linkedTasks.length === 0 || seen.has(o.event._id)) return false;
      seen.add(o.event._id);
      return true;
    });
  }, [occurrences]);

  if (firstPerEvent.length === 0) return null;

  const commit = (taskId: string) =>
    addTaskToWeeklyPlan({ taskId, estimatedDay: null, date: weekStartDate }).unwrap().catch((err) => {
      console.error('Failed to commit prep task:', err);
    });

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        Prep before your events
      </Text>
      {firstPerEvent.map((occ) => (
        <Card key={occ.event._id} variant="outlined">
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
            <Lightbulb size={18} color={theme.roles.accentText} />
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
              {occ.event.title} is {relativeDayLabel(occ.start)} at {formatClock(occ.start)}. Commit some prep this week?
            </Text>
          </View>
          {occ.linkedTasks
            .filter((t) => t.state !== 'done')
            .map((t) => {
              const committed = committedTaskIds.has(t._id);
              return (
                <View key={t._id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: theme.roles.text }}>{t.title}</Text>
                  {committed ? (
                    <Check size={18} color={theme.roles.accentText} />
                  ) : (
                    <Pressable
                      onPress={() => commit(t._id)}
                      hitSlop={6}
                      accessibilityLabel={`Commit ${t.title} this week`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: theme.borderRadius.sm, backgroundColor: theme.roles.accent }}
                    >
                      <Plus size={14} color={theme.roles.textOnAccent} />
                      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textOnAccent }}>This week</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
        </Card>
      ))}
    </View>
  );
};
