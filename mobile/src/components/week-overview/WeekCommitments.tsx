import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check, Circle } from 'lucide-react-native';
import { commitmentDayLabel, type Task, type WeeklyPlanItem } from '@indy-kitty/shared';

/** Read-only list of what's committed to the week, with the day it's pencilled in for. */
export const WeekCommitments: React.FC<{ items: WeeklyPlanItem[] }> = ({ items }) => {
  const theme = useTheme();
  const rows = items
    .map((item) => ({ item, task: typeof item.task === 'string' ? null : (item.task as Task) }))
    .filter((r): r is { item: WeeklyPlanItem; task: Task } => r.task !== null);

  if (rows.length === 0) {
    return (
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
        Nothing committed yet. Plan the week to pick what you want to get done.
      </Text>
    );
  }

  return (
    <View style={{ gap: theme.spacing.xs }}>
      {rows.map(({ item, task }) => {
        const done = item.status === 'completed' || task.state === 'done';
        return (
          <View key={item._id} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}>
            {done ? <Check size={16} color={theme.roles.accentText} /> : <Circle size={16} color={theme.roles.textMuted} />}
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                fontSize: theme.typography.fontSize.base,
                color: done ? theme.roles.textMuted : theme.roles.text,
                textDecorationLine: done ? 'line-through' : 'none',
              }}
            >
              {task.title}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              {commitmentDayLabel(item.estimatedDay)}
            </Text>
          </View>
        );
      })}
    </View>
  );
};
