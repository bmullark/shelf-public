import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Plus } from 'lucide-react-native';
import { type Task } from '@indy-kitty/shared';

interface CommittedAssignListProps {
  /** Tasks committed for the week with no day yet. */
  tasks: Task[];
  /** Short label of the day they'd be assigned to (e.g. "Wed"). */
  dayShort?: string;
  pendingIds: Set<string>;
  onAssign: (taskId: string) => void;
}

/** Committed-but-unscheduled tasks, shown under "Assign tasks to {day}" so each
 *  can be dropped onto the active day. */
export const CommittedAssignList: React.FC<CommittedAssignListProps> = ({
  tasks,
  dayShort,
  pendingIds,
  onAssign,
}) => {
  const theme = useTheme();

  if (tasks.length === 0) return null;

  return (
    <View style={{ gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
      {tasks.map((task) => {
        const pending = pendingIds.has(task._id);
        return (
          <Pressable
            key={task._id}
            onPress={() => !pending && onAssign(task._id)}
            disabled={pending}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              backgroundColor: theme.roles.surface,
              opacity: pending ? 0.6 : 1,
            }}
          >
            <Text
              style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}
              numberOfLines={1}
            >
              {task.title}
            </Text>
            {pending ? (
              <ActivityIndicator size="small" color={theme.roles.accentText} />
            ) : (
              <View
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
                  {dayShort ?? 'Day'}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};
