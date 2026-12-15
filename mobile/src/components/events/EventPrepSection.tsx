import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card, showDialog } from '@indy-kitty/ui-primitives';
import { Lightbulb, Plus, Check } from 'lucide-react-native';
import { useAddTaskToPlanMutation, prepPromptText, type EventOccurrence } from '@indy-kitty/shared';
import { useOccurrences } from './useOccurrences';

interface EventPrepSectionProps {
  /** Start of the look-ahead window (the day being planned). */
  anchor: Date;
  /** The day plan to add prep tasks to, 'YYYY-MM-DD'. */
  planDate: string;
  /** Task ids already on that day's plan. */
  addedTaskIds?: Set<string>;
  days?: number;
}

/** "Piano lesson Wed 11:00 — nothing logged since last time. Time to prep?"
 *  One prompt per upcoming event that has linked tasks, with one-tap adds. */
export const EventPrepSection: React.FC<EventPrepSectionProps> = ({ anchor, planDate, addedTaskIds, days = 7 }) => {
  const theme = useTheme();
  const { occurrences } = useOccurrences(anchor, days);
  const [addTaskToPlan] = useAddTaskToPlanMutation();

  const prompts = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ occ: EventOccurrence; text: string }> = [];
    for (const occ of occurrences) {
      if (seen.has(occ.event._id)) continue;
      const text = prepPromptText(occ);
      if (!text) continue;
      seen.add(occ.event._id);
      out.push({ occ, text });
    }
    return out;
  }, [occurrences]);

  if (prompts.length === 0) return null;

  const add = async (taskId: string) => {
    try {
      await addTaskToPlan({ taskId, date: planDate }).unwrap();
    } catch (err) {
      console.error('Failed to add prep task:', err);
      showDialog('Error', 'Could not add that task.');
    }
  };

  return (
    <View style={{ marginBottom: theme.spacing.xl, gap: theme.spacing.xs }}>
      {prompts.map(({ occ, text }) => (
        <Card key={occ.event._id} variant="outlined">
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
            <Lightbulb size={18} color={theme.roles.accentText} />
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>{text}</Text>
          </View>
          {occ.linkedTasks
            .filter((t) => t.state !== 'done')
            .map((t) => {
              const added = addedTaskIds?.has(t._id) ?? false;
              return (
                <View key={t._id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: theme.roles.text }}>
                    {t.title}
                  </Text>
                  {added ? (
                    <Check size={18} color={theme.roles.accentText} />
                  ) : (
                    <Pressable
                      onPress={() => add(t._id)}
                      hitSlop={6}
                      accessibilityLabel={`Add ${t.title} to plan`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: theme.borderRadius.sm, backgroundColor: theme.roles.accent }}
                    >
                      <Plus size={14} color={theme.roles.textOnAccent} />
                      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textOnAccent }}>Add</Text>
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
