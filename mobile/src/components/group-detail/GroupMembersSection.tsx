import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Crown, Link2, UserMinus, Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Badge, Button, EmptyState, IconButton, ListRow, SectionHeader, showDialog } from '@indy-kitty/ui-primitives';
import { isGroupAdmin, membersOf, useAddGroupMemberMutation, useRemoveGroupMemberMutation, type Group, type LedgerPerson } from '@indy-kitty/shared';
import { GroupMemberPickerModal } from '../GroupMemberPickerModal';
import { useShareInvite } from '../../hooks/useShareInvite';

const ownerId = (group: Group) => (typeof group.owner === 'string' ? group.owner : group.owner._id);

/** Members with owner/admin badges, invite by contact or link, and remove. */
export const GroupMembersSection: React.FC<{ group: Group }> = ({ group }) => {
  const theme = useTheme();
  const [picking, setPicking] = useState(false);
  const [addGroupMember, { isLoading: isAdding }] = useAddGroupMemberMutation();
  const [removeGroupMember] = useRemoveGroupMemberMutation();
  const { shareInvite, isSharing } = useShareInvite();
  const members = membersOf(group);
  const owner = ownerId(group);

  const add = async (userId: string) => {
    try {
      await addGroupMember({ groupId: group._id, userId }).unwrap();
    } catch {
      showDialog('Error', 'Failed to add member. Please try again.');
    }
  };

  const remove = (member: LedgerPerson) =>
    showDialog('Remove member', `Remove ${member.name} from this group?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeGroupMember({ groupId: group._id, userId: member._id }).unwrap();
          } catch {
            showDialog('Error', 'Failed to remove member.');
          }
        },
      },
    ]);

  return (
    <View>
      <SectionHeader
        title={`Members (${members.length})`}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            {isSharing ? (
              <ActivityIndicator size="small" color={theme.roles.accentText} />
            ) : (
              <IconButton
                accessibilityLabel="Share invite link"
                onPress={() => shareInvite({ type: 'group', groupId: group._id }, `Join "${group.name}" on Shelf:`)}
              >
                <Link2 size={18} color={theme.roles.accentText} />
              </IconButton>
            )}
            <Button size="small" onPress={() => setPicking(true)}>
              Invite
            </Button>
          </View>
        }
      />
      {members.length === 0 ? (
        <EmptyState icon={<Users size={32} color={theme.roles.textMuted} />} title="No members yet" />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {members.map((m) => (
            <ListRow
              key={m._id}
              title={m.name}
              subtitle={m.email}
              leading={m._id === owner ? <Crown size={18} color={theme.roles.accentText} /> : <Users size={18} color={theme.roles.textMuted} />}
              trailing={
                m._id === owner ? (
                  <Badge label="Owner" variant="primary" tone="soft" size="small" />
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                    {isGroupAdmin(group, m._id) && <Badge label="Admin" tone="soft" size="small" />}
                    <IconButton accessibilityLabel={`Remove ${m.name}`} onPress={() => remove(m)}>
                      <UserMinus size={18} color={theme.roles.danger} />
                    </IconButton>
                  </View>
                )
              }
              style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard }}
            />
          ))}
        </View>
      )}
      <GroupMemberPickerModal
        visible={picking}
        onClose={() => setPicking(false)}
        existingMemberIds={members.map((m) => m._id)}
        onAdd={add}
        isAdding={isAdding}
      />
    </View>
  );
};
