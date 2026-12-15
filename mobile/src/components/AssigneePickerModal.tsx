import React, { useState } from 'react';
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
import { X, Search, Check, UserPlus } from 'lucide-react-native';
import { UserAvatar } from './UserAvatar';

interface AssigneePickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedAssignees: User[];
  onAssigneesChange: (assignees: User[]) => void;
}

export const AssigneePickerModal: React.FC<AssigneePickerModalProps> = ({
  visible,
  onClose,
  selectedAssignees,
  onAssigneesChange,
}) => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const { data: contactsData, isLoading: isLoadingContacts } = useGetContactsQuery();
  const { data: searchData, isFetching: isSearchFetching } = useSearchUsersQuery(searchQuery, {
    skip: searchQuery.length < 3,
  });

  const contacts = contactsData?.contacts || [];
  const searchResults = searchData?.users || [];

  const isSelected = (userId: string): boolean => {
    return selectedAssignees.some((a) => a._id === userId);
  };

  const toggleUser = (user: User) => {
    if (isSelected(user._id)) {
      onAssigneesChange(selectedAssignees.filter((a) => a._id !== user._id));
    } else {
      onAssigneesChange([...selectedAssignees, user]);
    }
  };

  const handleDone = () => {
    setSearchQuery('');
    setIsSearching(false);
    onClose();
  };

  const renderUserItem = (user: User) => {
    const selected = isSelected(user._id);
    return (
      <Pressable
        key={user._id}
        onPress={() => toggleUser(user)}
        style={[
          styles.userItem,
          {
            backgroundColor: selected
              ? theme.roles.accentSoft
              : theme.roles.bg,
            borderBottomColor: theme.colors.neutral[200],
          },
        ]}
      >
        <UserAvatar user={user} size="medium" />
        <View style={styles.userInfo}>
          <Text
            style={[
              styles.userName,
              {
                color: theme.roles.text,
                fontFamily: theme.typography.fontFamily.medium,
              },
            ]}
          >
            {user.name}
          </Text>
          <Text
            style={[
              styles.userEmail,
              { color: theme.roles.textMuted },
            ]}
          >
            {user.email}
          </Text>
        </View>
        {selected && (
          <View
            style={[
              styles.checkmark,
              { backgroundColor: theme.roles.accent },
            ]}
          >
            <Check size={14} color={theme.roles.textOnAccent} />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleDone}
    >
      <View style={[styles.overlay, { backgroundColor: theme.roles.scrim }]}>
        <View
          style={[
            styles.content,
            { backgroundColor: theme.roles.bg },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: theme.colors.neutral[200] },
            ]}
          >
            <Text
              style={[
                styles.title,
                {
                  color: theme.roles.text,
                  fontFamily: theme.typography.fontFamily.bold,
                },
              ]}
            >
              Assign People
            </Text>
            <Pressable onPress={handleDone}>
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          </View>

          {/* Selected Chips */}
          {selectedAssignees.length > 0 && (
            <View
              style={[
                styles.chipsContainer,
                { borderBottomColor: theme.colors.neutral[200] },
              ]}
            >
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipsRow}>
                  {selectedAssignees.map((user) => (
                    <Pressable
                      key={user._id}
                      onPress={() => toggleUser(user)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: theme.roles.accentSoft,
                          borderColor: theme.roles.accent,
                        },
                      ]}
                    >
                      <UserAvatar user={user} size="small" />
                      <Text
                        style={[
                          styles.chipText,
                          { color: theme.roles.accentText },
                        ]}
                      >
                        {user.name.split(' ')[0]}
                      </Text>
                      <X size={14} color={theme.roles.accentText} />
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Search Input */}
          <View
            style={[
              styles.searchContainer,
              { backgroundColor: theme.roles.surface },
            ]}
          >
            <Search size={20} color={theme.roles.textMuted} />
            <TextInput
              style={[
                styles.searchInput,
                {
                  color: theme.roles.text,
                  fontSize: theme.typography.fontSize.base,
                },
              ]}
              placeholder="Search by email..."
              placeholderTextColor={theme.roles.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {isSearchFetching && (
              <ActivityIndicator size="small" color={theme.roles.accentText} />
            )}
          </View>

          {/* User List */}
          <ScrollView style={styles.listContainer}>
            {isLoadingContacts ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.roles.accentText} />
              </View>
            ) : (
              <>
                {/* Search Results */}
                {searchQuery.length >= 3 && searchResults.length > 0 && (
                  <View>
                    <Text
                      style={[
                        styles.sectionHeader,
                        {
                          color: theme.roles.textMuted,
                          backgroundColor: theme.roles.surface,
                        },
                      ]}
                    >
                      Search Results
                    </Text>
                    {searchResults.map(renderUserItem)}
                  </View>
                )}

                {/* Contacts */}
                {contacts.length > 0 && (
                  <View>
                    <Text
                      style={[
                        styles.sectionHeader,
                        {
                          color: theme.roles.textMuted,
                          backgroundColor: theme.roles.surface,
                        },
                      ]}
                    >
                      Your Contacts
                    </Text>
                    {contacts.map(renderUserItem)}
                  </View>
                )}

                {/* Empty State */}
                {contacts.length === 0 && searchResults.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <UserPlus size={48} color={theme.colors.neutral[300]} />
                    <Text
                      style={[
                        styles.emptyText,
                        { color: theme.roles.textMuted },
                      ]}
                    >
                      No contacts yet. Search for users by email to add them.
                    </Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>

          {/* Done Button */}
          <View style={styles.footer}>
            <Pressable
              onPress={handleDone}
              style={[
                styles.doneButton,
                { backgroundColor: theme.roles.accent },
              ]}
            >
              <Text
                style={[
                  styles.doneButtonText,
                  {
                    color: theme.roles.textOnAccent,
                    fontFamily: theme.typography.fontFamily.semibold,
                  },
                ]}
              >
                Done
              </Text>
            </Pressable>
          </View>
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
  title: {
    fontSize: 18,
  },
  chipsContainer: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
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
  listContainer: {
    flex: 1,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  userName: {
    fontSize: 16,
  },
  userEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
    gap: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    padding: 16,
    paddingBottom: 32,
  },
  doneButton: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  doneButtonText: {
    fontSize: 16,
  },
});
