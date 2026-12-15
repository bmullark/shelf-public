import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check, Plus } from 'lucide-react-native';
import { type Task } from '@indy-kitty/shared';

interface RunUpTaskPickerProps {
  tasks: Task[];
  committedTaskIds: Set<string>;
  pendingTaskIds: Set<string>;
  onToggle: (task: Task) => void;
}

/** Presentational list of a run-up list's incomplete tasks with commit toggles. */
export const RunUpTaskPicker: React.FC<RunUpTaskPickerProps> = ({
  tasks,
  committedTaskIds,
  pendingTaskIds,
  onToggle,
}) => {
  const theme = useTheme();

  if (tasks.length === 0) {
    return (
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, fontStyle: 'italic' }}>
        Nothing left to do on this list.
      </Text>
    );
  }

  return (
    <View style={{ gap: theme.spacing.xs }}>
      {tasks.map((task) => {
        const committed = committedTaskIds.has(task._id);
        const pending = pendingTaskIds.has(task._id);
        return (
          <Pressable
            key={task._id}
            onPress={() => !pending && onToggle(task)}
            disabled={pending}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              backgroundColor: committed ? theme.roles.accent + '18' : theme.roles.surface,
              opacity: pending ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.text,
              }}
              numberOfLines={1}
            >
              {task.title}
            </Text>
            {pending ? (
              <ActivityIndicator size="small" color={theme.roles.accentText} />
            ) : committed ? (
              <Check size={18} color={theme.roles.accentText} />
            ) : (
              <Plus size={18} color={theme.roles.textMuted} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
};
