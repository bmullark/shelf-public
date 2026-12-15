import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { CalendarRange, Plus, Check } from 'lucide-react-native';
import { useGetWeeklyPlanByDateQuery, type Task } from '@indy-kitty/shared';

interface PlannedFromWeekSectionProps {
  /** Day being planned/reviewed, YYYY-MM-DD. */
  date: string;
  /** Task ids already in that day's daily plan. Used to mark/skip them. */
  addedTaskIds?: Set<string>;
  /** When provided, each row shows an add affordance (daily-wizard mode). */
  onAdd?: (taskId: string) => void;
  /** Drop rows already on the day's plan instead of ticking them (Today). */
  hideAdded?: boolean;
}

const resolveTask = (task: Task | string): Task | null => (typeof task === 'string' ? null : task);

const dayOfWeekFor = (date: string): number => new Date(`${date}T00:00:00.000Z`).getUTCDay();

export const PlannedFromWeekSection: React.FC<PlannedFromWeekSectionProps> = ({
  date,
  addedTaskIds,
  onAdd,
  hideAdded = false,
}) => {
  const theme = useTheme();
  const { data } = useGetWeeklyPlanByDateQuery({ date });

  const dayOfWeek = dayOfWeekFor(date);
  const tasks = useMemo(() => {
    const items = data?.plan.items ?? [];
    return items
      .filter((item) => item.estimatedDay === dayOfWeek)
      .map((item) => resolveTask(item.task))
      .filter((t): t is Task => t !== null)
      .filter((t) => !(hideAdded && addedTaskIds?.has(t._id)));
  }, [data, dayOfWeek, hideAdded, addedTaskIds]);

  if (tasks.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
        <CalendarRange size={18} color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          From your weekly plan ({tasks.length})
        </Text>
      </View>
      <View style={{ gap: theme.spacing.xs }}>
        {tasks.map((task) => {
          const added = addedTaskIds?.has(task._id) ?? false;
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
                {onAdd &&
                  (added ? (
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
                        Add
                      </Text>
                    </Pressable>
                  ))}
              </View>
            </Card>
          );
        })}
      </View>
    </View>
  );
};
