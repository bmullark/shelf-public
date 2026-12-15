import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Target, Plus, Check } from 'lucide-react-native';
import { type Task, type WeeklyPlanItem } from '@indy-kitty/shared';

interface CommittedThisWeekSectionProps {
  /** Weekly-plan items for the week containing the planned day. */
  items: WeeklyPlanItem[];
  /** Task ids already added to today's plan. */
  addedTaskIds: Set<string>;
  onAdd: (taskId: string) => void;
}

const resolveTask = (task: Task | string): Task | null => (typeof task === 'string' ? null : task);

/**
 * "Committed this week" — specific weekly commitments with no assigned day
 * (`estimatedDay === null`). Day-assigned commitments are handled by
 * `PlannedFromWeekSection`; these surface every day until done or added.
 */
export const CommittedThisWeekSection: React.FC<CommittedThisWeekSectionProps> = ({
  items,
  addedTaskIds,
  onAdd,
}) => {
  const theme = useTheme();

  const tasks = useMemo(
    () =>
      items
        .filter((item) => item.estimatedDay === null)
        .map((item) => resolveTask(item.task))
        .filter((t): t is Task => t !== null && t.state !== 'done'),
    [items]
  );

  if (tasks.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
        <Target size={18} color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          Committed this week ({tasks.length})
        </Text>
      </View>
      <View style={{ gap: theme.spacing.xs }}>
        {tasks.map((task) => {
          const added = addedTaskIds.has(task._id);
          return (
            <Card key={task._id} variant="outlined">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                <Text
                  style={{
                    flex: 1,
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.medium,
                    color: theme.roles.text,
                  }}
                  numberOfLines={1}
                >
                  {task.title}
                </Text>
                {added ? (
                  <Check size={18} color={theme.roles.accentText} />
                ) : (
                  <Pressable
                    onPress={() => onAdd(task._id)}
                    hitSlop={6}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingVertical: 4,
                      paddingHorizontal: 10,
                      borderRadius: theme.borderRadius.sm,
                      backgroundColor: theme.roles.accent,
                    }}
                  >
                    <Plus size={14} color={theme.roles.textOnAccent} />
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textOnAccent }}>
                      Today
                    </Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })}
      </View>
    </View>
  );
};
