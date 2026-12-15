import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox } from '@indy-kitty/ui-primitives';
import type { ListDraftItem, User } from '@indy-kitty/shared';
import { Chip } from '@indy-kitty/ui-primitives';
import { useFieldBoxStyle } from '../form';

interface ItemAssignmentCardProps {
  item: ListDraftItem;
  members: User[];
  onToggleMandatory: () => void;
  onToggleMember: (userId: string) => void;
}

/** One list item in the Share step: "everyone does it" or pick who. */
export const ItemAssignmentCard: React.FC<ItemAssignmentCardProps> = ({ item, members, onToggleMandatory, onToggleMember }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  return (
    <View style={{ ...box, gap: theme.spacing.sm }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        {item.title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Checkbox checked={item.mandatory} onChange={onToggleMandatory} />
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>Everyone does this</Text>
      </View>
      {!item.mandatory && members.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
          {members.map((m) => (
            <Chip key={m._id} label={m.name.split(' ')[0]} selected={item.assignedTo.includes(m._id)} onPress={() => onToggleMember(m._id)} />
          ))}
        </View>
      )}
    </View>
  );
};
