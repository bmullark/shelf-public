import React from 'react';
import { View } from 'react-native';
import { Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { EmptyState, ListRow } from '@indy-kitty/ui-primitives';
import type { Group } from '@indy-kitty/shared';

const memberCount = (group: Group): number => (Array.isArray(group.users) ? group.users.length : 0);

interface Props {
  groups: Group[];
  onOpen: (groupId: string) => void;
}

/** The user's groups (household, friends, organisation) as tappable rows. */
export const GroupsSection: React.FC<Props> = ({ groups, onOpen }) => {
  const theme = useTheme();
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Users size={48} color={theme.roles.accentText} />}
        title="No groups yet"
        message="Group people you live, train, or work with."
      />
    );
  }
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {groups.map((group) => {
        const n = memberCount(group);
        return (
          <ListRow
            key={group._id}
            title={group.name}
            subtitle={`${n} ${n === 1 ? 'member' : 'members'}`}
            leading={<Users size={20} color={theme.roles.accentText} />}
            showChevron
            onPress={() => onOpen(group._id)}
            style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard }}
          />
        );
      })}
    </View>
  );
};
