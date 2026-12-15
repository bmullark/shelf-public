import React from 'react';
import { Switch } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ListRow, showDialog } from '@indy-kitty/ui-primitives';
import { useUpdateGroupMutation, type Group } from '@indy-kitty/shared';

/** Admin-only: tasks assigned within the group are accepted without asking. */
export const AutoAcceptCard: React.FC<{ group: Group }> = ({ group }) => {
  const theme = useTheme();
  const [updateGroup, { isLoading }] = useUpdateGroupMutation();
  const toggle = async (value: boolean) => {
    try {
      await updateGroup({ id: group._id, data: { autoAcceptAssignments: value } }).unwrap();
    } catch {
      showDialog('Error', 'Failed to update setting');
    }
  };
  return (
    <ListRow
      title="Auto-accept assignments"
      subtitle="Tasks assigned within this group are accepted without asking"
      trailing={
        <Switch
          value={!!group.autoAcceptAssignments}
          onValueChange={toggle}
          disabled={isLoading}
          trackColor={{ false: theme.roles.borderStrong, true: theme.roles.accent }}
        />
      }
      style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard }}
    />
  );
};
