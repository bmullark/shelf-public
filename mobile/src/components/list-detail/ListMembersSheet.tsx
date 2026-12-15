import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Modal, TextInput } from 'react-native';
import { showDialog, DialogHost } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';
import { UserPlus, Trash2, X } from 'lucide-react-native';
import {
  useGetContactsQuery,
  useAddListMemberMutation,
  useRemoveListMemberMutation,
  type List,
  type User,
} from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';
import { useAppSelector } from '../../store/hooks';

interface ListMembersSheetProps {
  visible: boolean;
  list: List;
  onClose: () => void;
}

const idOf = (u: User | string) => (typeof u === 'string' ? u : u._id);

/** Current list members (owners/admins can remove) and add-from-contacts. */
export const ListMembersSheet: React.FC<ListMembersSheetProps> = ({ visible, list, onClose }) => {
  const theme = useTheme();
  const currentUser = useAppSelector((state) => state.auth.user);
  const { data: contactsData } = useGetContactsQuery();
  const [addMember, { isLoading: isAddingMember }] = useAddListMemberMutation();
  const [removeMember] = useRemoveListMemberMutation();
  const [search, setSearch] = useState('');

  const members = (list.members as User[]) || [];
  const memberIds = new Set(members.map((m) => m._id));
  const ownerId = idOf(list.owner as User | string);
  const isOwnerOrAdmin =
    currentUser?._id === ownerId || ((list.admins as Array<User | string>) ?? []).some((a) => idOf(a) === currentUser?._id);
  const allContacts = contactsData?.contacts || [];
  const contacts = allContacts.filter(
    (c) => !memberIds.has(c._id) && c._id !== ownerId && (search.length === 0 || c.name.toLowerCase().includes(search.toLowerCase()))
  );

  const close = () => {
    setSearch('');
    onClose();
  };

  const add = async (userId: string) => {
    try {
      await addMember({ listId: list._id, userId }).unwrap();
    } catch {
      showDialog('Error', 'Failed to add member');
    }
  };

  const remove = (member: User) =>
    showDialog('Remove Member', `Remove ${member.name} from this list?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeMember({ listId: list._id, memberId: member._id }).unwrap();
          } catch {
            showDialog('Error', 'Failed to remove member');
          }
        },
      },
    ]);

  const heading = { fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted, marginBottom: theme.spacing.sm };
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: theme.spacing.md, paddingVertical: theme.spacing.sm };
  const name = { flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: theme.roles.scrim, justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: theme.roles.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: theme.spacing.lg, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.colors.neutral[200] }}>
            <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>Members</Text>
            <Pressable onPress={close}>
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          </View>

          <ScrollView style={{ padding: theme.spacing.lg }}>
            {members.length > 0 && (
              <View style={{ marginBottom: theme.spacing.lg }}>
                <Text style={heading}>CURRENT MEMBERS</Text>
                {members.map((member) => (
                  <View key={member._id} style={row}>
                    <UserAvatar user={member} size="medium" />
                    <Text style={name}>{member.name}</Text>
                    {isOwnerOrAdmin && member._id !== currentUser?._id && (
                      <Pressable onPress={() => remove(member)}>
                        <Trash2 size={18} color={theme.roles.danger} />
                      </Pressable>
                    )}
                  </View>
                ))}
              </View>
            )}

            {isOwnerOrAdmin && (
              <View>
                <Text style={heading}>ADD FROM CONTACTS</Text>
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search contacts..."
                  placeholderTextColor={theme.roles.textMuted}
                  style={{ padding: theme.spacing.sm, backgroundColor: theme.roles.surface, borderRadius: theme.borderRadius.sm, borderWidth: theme.shape.borderWidth, borderColor: theme.roles.borderStrong, fontSize: theme.typography.fontSize.base, color: theme.roles.text, marginBottom: theme.spacing.sm }}
                />
                {contacts.length === 0 ? (
                  <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, paddingVertical: theme.spacing.sm }}>
                    {allContacts.length === 0 ? 'No contacts yet' : 'All contacts are already members'}
                  </Text>
                ) : (
                  contacts.map((contact) => (
                    <View key={contact._id} style={row}>
                      <UserAvatar user={contact} size="medium" />
                      <Text style={name}>{contact.name}</Text>
                      <Pressable
                        onPress={() => add(contact._id)}
                        disabled={isAddingMember}
                        style={{ padding: theme.spacing.xs, backgroundColor: theme.roles.accentSoft, borderRadius: theme.borderRadius.sm }}
                      >
                        {isAddingMember ? <ActivityIndicator size="small" color={theme.roles.accentText} /> : <UserPlus size={18} color={theme.roles.accentText} />}
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
      {/* Dialogs raised while this is open draw inside it (iOS can't show them over it otherwise). */}
      {visible && <DialogHost />}
    </Modal>
  );
};
