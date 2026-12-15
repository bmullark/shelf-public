import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CheckSquare, X } from 'lucide-react-native';
import type { Task } from '@indy-kitty/shared';
import type { SelectedTask } from './CategoryTaskPicker';

interface PlannedTodaySummaryProps {
  /** Tasks already on the day's plan before this session (read-only). */
  existingTasks: Task[];
  /** Tasks added during this planning session (removable). */
  selectedTasks: SelectedTask[];
  onRemoveTask: (taskId: string) => void;
}

/**
 * "Added to today" running list. Lives at the TOP of the daily plan so the user
 * watches it fill as they add tasks. Pre-existing plan tasks are shown ticked and
 * read-only; tasks added this session can be removed.
 */
export const PlannedTodaySummary: React.FC<PlannedTodaySummaryProps> = ({
  existingTasks,
  selectedTasks,
  onRemoveTask,
}) => {
  const theme = useTheme();

  if (existingTasks.length === 0 && selectedTasks.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl, gap: theme.spacing.xs }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: theme.spacing.xs,
        }}
      >
        Added to today ({existingTasks.length + selectedTasks.length})
      </Text>

      {existingTasks.map((task) => (
        <View
          key={task._id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.sm,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.sm,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
          }}
        >
          <CheckSquare size={14} color={theme.roles.success} />
          <Text
            style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text, flex: 1 }}
            numberOfLines={1}
          >
            {task.title}
          </Text>
        </View>
      ))}

      {selectedTasks.map(({ task }) => (
        <View
          key={task._id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.sm,
            backgroundColor: theme.roles.success + '15',
            borderRadius: theme.borderRadius.sm,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.success + '40',
          }}
        >
          <CheckSquare size={14} color={theme.roles.success} />
          <Text
            style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text, flex: 1 }}
            numberOfLines={1}
          >
            {task.title}
          </Text>
          <Pressable onPress={() => onRemoveTask(task._id)} hitSlop={8}>
            <X size={14} color={theme.roles.textMuted} />
          </Pressable>
        </View>
      ))}
    </View>
  );
};
