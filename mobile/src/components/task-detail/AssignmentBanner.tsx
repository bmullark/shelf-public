import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { useAcceptTaskAssignmentMutation, useDeclineTaskAssignmentMutation, type Task } from '@indy-kitty/shared';

/** "You've been assigned this task" with Accept / Decline, for a pending assignee. */
export const AssignmentBanner: React.FC<{ task: Task }> = ({ task }) => {
  const theme = useTheme();
  const navigation = useNavigation();
  const [acceptAssignment, { isLoading: isAcceptingAssignment }] = useAcceptTaskAssignmentMutation();
  const [declineAssignment, { isLoading: isDecliningAssignment }] = useDeclineTaskAssignmentMutation();

  const handleAcceptAssignment = async () => {
    try {
      await acceptAssignment(task._id).unwrap();
    } catch {
      showDialog('Error', 'Failed to accept assignment');
    }
  };

  const handleDeclineAssignment = () => {
    showDialog('Decline Assignment', 'Decline this task assignment?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            await declineAssignment(task._id).unwrap();
            navigation.goBack();
          } catch {
            showDialog('Error', 'Failed to decline assignment');
          }
        },
      },
    ]);
  };

  return (
    <View
      style={{
        padding: theme.spacing.md,
        backgroundColor: theme.roles.warning + '18',
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.warning,
        marginBottom: theme.spacing.lg,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.sm,
        }}
      >
        You&apos;ve been assigned this task
      </Text>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          color: theme.roles.textMuted,
          marginBottom: theme.spacing.md,
        }}
      >
        Accept to add it to your plans, or decline to remove yourself.
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Pressable
          onPress={handleAcceptAssignment}
          disabled={isAcceptingAssignment || isDecliningAssignment}
          style={{
            flex: 1,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
          }}
        >
          {isAcceptingAssignment ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textOnAccent }}>
              Accept
            </Text>
          )}
        </Pressable>
        <Pressable
          onPress={handleDeclineAssignment}
          disabled={isAcceptingAssignment || isDecliningAssignment}
          style={{
            flex: 1,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
          }}
        >
          {isDecliningAssignment ? (
            <ActivityIndicator size="small" color={theme.roles.text} />
          ) : (
            <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
              Decline
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
};
