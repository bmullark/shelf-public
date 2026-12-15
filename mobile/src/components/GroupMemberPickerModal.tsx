import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetContactsQuery,
  useSearchUsersQuery,
  type User,
} from '@indy-kitty/shared';
import { X, Search, UserPlus, Users as UsersIcon } from 'lucide-react-native';
import { UserAvatar } from './UserAvatar';

interface GroupMemberPickerModalProps {
  visible: boolean;
  onClose: () => void;
  /** Ids of users already in the group — hidden from the pick list. */
  existingMemberIds: string[];
  /** Add the chosen user to the group. */
  onAdd: (userId: string) => Promise<void> | void;
  isAdding: boolean;
}

/**
 * Add a group member by picking from existing contacts (or searching users by
 * email) rather than pasting a raw user id. Contacts stay open after each add so
 * several people can be invited in one pass; added users drop off the list once
 * the group query refetches.
 */
export const GroupMemberPickerModal: React.FC<GroupMemberPickerModalProps> = ({
  visible,
  onClose,
  existingMemberIds,
  onAdd,
  isAdding,
}) => {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);

  const { data: contactsData, isLoading: isLoadingContacts } = useGetContactsQuery();
  const { data: searchData, isFetching: isSearching } = useSearchUsersQuery(search.trim(), {
    skip: search.trim().length < 3,
  });

  const memberSet = useMemo(() => new Set(existingMemberIds), [existingMemberIds]);
  const contacts = (contactsData?.contacts || []).filter((c) => !memberSet.has(c._id));
  const searchResults = (searchData?.users || []).filter(
    (u) => !memberSet.has(u._id) && !contacts.some((c) => c._id === u._id),
  );

  const handleClose = () => {
    setSearch('');
    setPendingId(null);
    onClose();
  };

  const handleAdd = async (user: User) => {
    setPendingId(user._id);
    try {
      await onAdd(user._id);
    } finally {
      setPendingId(null);
    }
  };

  const renderUserItem = (user: User) => {
    const busy = pendingId === user._id && isAdding;
    return (
      <Pressable
        key={user._id}
        onPress={() => handleAdd(user)}
        disabled={isAdding}
        style={[styles.userItem, { borderBottomColor: theme.colors.neutral[200] }]}
      >
        <UserAvatar user={user} size="medium" />
        <View style={styles.userInfo}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.medium,
              color: theme.roles.text,
            }}
          >
            {user.name}
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            {user.email}
          </Text>
        </View>
        {busy ? (
          <ActivityIndicator size="small" color={theme.roles.accentText} />
        ) : (
          <View style={[styles.addBadge, { backgroundColor: theme.roles.accent }]}>
            <UserPlus size={16} color={theme.roles.textOnAccent} />
          </View>
        )}
      </Pressable>
    );
  };

  const sectionHeader = (label: string) => (
    <Text
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.sm,
        fontSize: theme.typography.fontSize.xs,
        fontFamily: theme.typography.fontFamily.semibold,
        color: theme.roles.textMuted,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        backgroundColor: theme.roles.surface,
      }}
    >
      {label}
    </Text>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={[styles.overlay, { backgroundColor: theme.roles.scrim }]}>
        <View style={[styles.content, { backgroundColor: theme.roles.bg }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.neutral[200] }]}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
              }}
            >
              Add Member
            </Text>
            <Pressable onPress={handleClose} hitSlop={8}>
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          </View>

          {/* Search */}
          <View style={[styles.searchContainer, { backgroundColor: theme.roles.surface }]}>
            <Search size={20} color={theme.roles.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.roles.text, fontSize: theme.typography.fontSize.base }]}
              placeholder="Search contacts or by email"
              placeholderTextColor={theme.roles.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {isSearching && <ActivityIndicator size="small" color={theme.roles.accentText} />}
          </View>

          {/* List */}
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {isLoadingContacts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.roles.accentText} />
              </View>
            ) : (
              <>
                {search.trim().length >= 3 && searchResults.length > 0 && (
                  <View>
                    {sectionHeader('Search results')}
                    {searchResults.map(renderUserItem)}
                  </View>
                )}

                {contacts.length > 0 && (
                  <View>
                    {sectionHeader('Your contacts')}
                    {contacts.map(renderUserItem)}
                  </View>
                )}

                {contacts.length === 0 && searchResults.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <UsersIcon size={48} color={theme.colors.neutral[300]} />
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.sm,
                        color: theme.roles.textMuted,
                        textAlign: 'center',
                        lineHeight: 20,
                      }}
                    >
                      {search.trim().length >= 3
                        ? 'No matching users found.'
                        : 'No contacts to add yet. Search by email to find people.'}
                    </Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    minHeight: '50%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  userInfo: {
    flex: 1,
  },
  addBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
    gap: 16,
  },
});
