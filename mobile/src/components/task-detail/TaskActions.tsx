import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';
import { CheckCircle, RotateCcw } from 'lucide-react-native';
import { useUpdateTaskMutation, subListOf, type Task } from '@indy-kitty/shared';
import { StartPracticeButton } from './StartPracticeButton';
import { SubListChip } from '../SubListChip';

/** Practice (hobby lists), the list this task opens, and Mark as Done / Reopen. */
export const TaskActions: React.FC<{ task: Task }> = ({ task }) => {
  const theme = useTheme();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
  const subList = subListOf(task);

  return (
    <View
      style={{
        padding: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        gap: theme.spacing.sm,
      }}
    >
      <StartPracticeButton task={task} />
      {subList && <SubListChip subList={subList} />}
      {task.state === 'done' ? (
        <Pressable
          onPress={async () => {
            try {
              await updateTask({ id: task._id, data: { state: 'todo' } }).unwrap();
            } catch (err) {
              console.error('Failed to update task:', err);
              showDialog('Error', 'Failed to update task');
            }
          }}
          disabled={isUpdating}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
            gap: theme.spacing.sm,
          }}
        >
          {isUpdating ? (
            <ActivityIndicator size="small" color={theme.roles.text} />
          ) : (
            <>
              <RotateCcw size={20} color={theme.roles.text} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
              >
                Reopen Task
              </Text>
            </>
          )}
        </Pressable>
      ) : (
        <Pressable
          onPress={async () => {
            try {
              await updateTask({ id: task._id, data: { state: 'done' } }).unwrap();
            } catch (err) {
              console.error('Failed to update task:', err);
              showDialog('Error', 'Failed to update task');
            }
          }}
          disabled={isUpdating}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.success,
            borderRadius: theme.borderRadius.md,
            gap: theme.spacing.sm,
          }}
        >
          {isUpdating ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <>
              <CheckCircle size={20} color={theme.roles.textOnAccent} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Mark as Done
              </Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
};
