import React, { useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetContactsQuery,
  useSearchUsersQuery,
  useRequestContactMutation,
  useInviteContactByEmailMutation,
  useRemoveContactMutation,
  useAcceptContactInvitationMutation,
  useDeclineContactInvitationMutation,
  type User,
  type ContactRequest,
} from '@indy-kitty/shared';
import {
  ChevronLeft,
  Search,
  UserPlus,
  Check,
  X,
  Mail,
  Trash2,
  Users as UsersIcon,
  Clock,
  Link2,
  Contact as ContactIcon,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { UserAvatar } from '../components/UserAvatar';
import { useShareInvite } from '../hooks/useShareInvite';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Contacts'>;
type Tab = 'contacts' | 'pending';

export const ContactsScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  const [tab, setTab] = useState<Tab>('contacts');
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch, isFetching } = useGetContactsQuery();
  const { data: searchData, isFetching: isSearching } = useSearchUsersQuery(search.trim(), {
    skip: search.trim().length < 3,
  });

  const [requestContact, { isLoading: isRequesting }] = useRequestContactMutation();
  const [inviteByEmail, { isLoading: isInviting }] = useInviteContactByEmailMutation();
  const [removeContact] = useRemoveContactMutation();
  const [acceptInvitation, { isLoading: isAccepting }] = useAcceptContactInvitationMutation();
  const [declineInvitation, { isLoading: isDeclining }] = useDeclineContactInvitationMutation();
  const { shareInvite, isSharing } = useShareInvite();

  const handleShareInvite = () =>
    shareInvite({ type: 'contact' }, 'Join me on Shelf and add me as a contact:');

  const contacts: User[] = data?.contacts || [];
  const sentRequests: ContactRequest[] = data?.sentRequests || [];
  const receivedRequests: ContactRequest[] = data?.receivedRequests || [];
  const searchResults: User[] = searchData?.users || [];

  // Filter search results: exclude already-contacts and pending-request users
  const existingIds = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => set.add(c._id));
    sentRequests.forEach((r) => set.add(r.user._id));
    receivedRequests.forEach((r) => set.add(r.user._id));
    return set;
  }, [contacts, sentRequests, receivedRequests]);

  const filteredResults = searchResults.filter((u) => !existingIds.has(u._id));

  const handleSendRequest = async (userId: string) => {
    try {
      await requestContact(userId).unwrap();
      setSearch('');
      showDialog('Request sent', 'They will see your contact request next time they open the app.');
    } catch (err) {
      const message = (err as { data?: { error?: string } })?.data?.error;
      showDialog('Could not send request', message || 'Please try again.');
    }
  };

  const handleInviteByEmail = async () => {
    const email = search.trim();
    if (!email.includes('@')) {
      showDialog('Invalid email', 'Please enter a valid email address.');
      return;
    }
    try {
      const result = await inviteByEmail(email).unwrap();
      setSearch('');
      if (result.invited) {
        // No account yet — an invite email/link was created for them.
        showDialog('Invitation sent', result.message);
      } else {
        showDialog('Request sent', result.user ? `Contact request sent to ${result.user.name}.` : 'Contact request sent.');
      }
    } catch (err) {
      const message = (err as { data?: { error?: string } })?.data?.error;
      showDialog('Could not send request', message || 'Please try again.');
    }
  };

  const handleAccept = async (notificationId: string) => {
    try {
      await acceptInvitation(notificationId).unwrap();
    } catch {
      showDialog('Error', 'Failed to accept request.');
    }
  };

  const handleDecline = (notificationId: string) => {
    showDialog('Decline request?', 'They will not be notified.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            await declineInvitation(notificationId).unwrap();
          } catch {
            showDialog('Error', 'Failed to decline request.');
          }
        },
      },
    ]);
  };

  const handleRemove = (contact: User) => {
    showDialog('Remove contact?', `Remove ${contact.name} from your contacts?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeContact(contact._id).unwrap();
          } catch {
            showDialog('Error', 'Failed to remove contact.');
          }
        },
      },
    ]);
  };

  const pendingCount = receivedRequests.length;

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.colors.neutral[200],
        }}
      >
        <Pressable onPress={() => navigation.goBack()} style={{ marginBottom: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <ChevronLeft size={20} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
              Back
            </Text>
          </View>
        </Pressable>
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Contacts
        </Text>

        {/* Search / invite row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            paddingHorizontal: theme.spacing.md,
            marginTop: theme.spacing.md,
            gap: theme.spacing.sm,
          }}
        >
          <Search size={18} color={theme.roles.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search or invite by email"
            placeholderTextColor={theme.roles.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{
              flex: 1,
              paddingVertical: theme.spacing.md,
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.text,
            }}
          />
          {isSearching && <ActivityIndicator size="small" color={theme.roles.accentText} />}
        </View>

        {/* Invite by shareable link · find phone contacts */}
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <Pressable
            onPress={handleShareInvite}
            disabled={isSharing}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              paddingVertical: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.accent,
            }}
          >
            {isSharing ? (
              <ActivityIndicator size="small" color={theme.roles.accentText} />
            ) : (
              <>
                <Link2 size={16} color={theme.roles.accentText} />
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.sm,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.accentText,
                  }}
                >
                  Invite by link
                </Text>
              </>
            )}
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('ContactSync')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              paddingVertical: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.accent,
            }}
          >
            <ContactIcon size={16} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.accentText,
              }}
            >
              Find contacts
            </Text>
          </Pressable>
        </View>

        {/* Tabs */}
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <Pressable
            onPress={() => setTab('contacts')}
            style={{
              flex: 1,
              paddingVertical: theme.spacing.sm,
              backgroundColor:
                tab === 'contacts' ? theme.roles.accent : theme.roles.surface,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
              borderWidth: theme.shape.borderWidth,
              borderColor:
                tab === 'contacts' ? theme.roles.accent : theme.roles.borderStrong,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: tab === 'contacts' ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              Contacts ({contacts.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('pending')}
            style={{
              flex: 1,
              paddingVertical: theme.spacing.sm,
              backgroundColor:
                tab === 'pending' ? theme.roles.accent : theme.roles.surface,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
              borderWidth: theme.shape.borderWidth,
              borderColor:
                tab === 'pending' ? theme.roles.accent : theme.roles.borderStrong,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: tab === 'pending' ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              Pending{pendingCount > 0 ? ` (${pendingCount})` : ''}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
      >
        {/* Search results (visible regardless of tab if user is searching) */}
        {search.trim().length >= 3 && (
          <View
            style={{
              backgroundColor: theme.roles.bg,
              borderRadius: theme.borderRadius.lg,
              padding: theme.spacing.md,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.xs,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textMuted,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                marginBottom: theme.spacing.sm,
              }}
            >
              Search results
            </Text>

            {filteredResults.length === 0 ? (
              <Pressable
                disabled={isInviting}
                onPress={handleInviteByEmail}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  padding: theme.spacing.md,
                  backgroundColor: theme.roles.surface,
                  borderRadius: theme.borderRadius.md,
                }}
              >
                <Mail size={20} color={theme.roles.accentText} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.base,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.text,
                    }}
                  >
                    No match — try inviting by email
                  </Text>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.sm,
                      color: theme.roles.textMuted,
                      marginTop: 2,
                    }}
                  >
                    Send a request to {search.trim()}
                  </Text>
                </View>
                {isInviting && <ActivityIndicator size="small" color={theme.roles.accentText} />}
              </Pressable>
            ) : (
              filteredResults.map((u) => (
                <View
                  key={u._id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                    paddingVertical: theme.spacing.sm,
                  }}
                >
                  <UserAvatar user={u} size="medium" />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.base,
                        fontFamily: theme.typography.fontFamily.semibold,
                        color: theme.roles.text,
                      }}
                    >
                      {u.name}
                    </Text>
                    <Text
                      style={{
                        fontSize: theme.typography.fontSize.sm,
                        color: theme.roles.textMuted,
                      }}
                    >
                      {u.email}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleSendRequest(u._id)}
                    disabled={isRequesting}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: theme.spacing.xs,
                      paddingVertical: theme.spacing.sm,
                      paddingHorizontal: theme.spacing.md,
                      backgroundColor: theme.roles.accent,
                      borderRadius: theme.borderRadius.md,
                    }}
                  >
                    {isRequesting ? (
                      <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
                    ) : (
                      <>
                        <UserPlus size={14} color={theme.roles.textOnAccent} />
                        <Text
                          style={{
                            fontSize: theme.typography.fontSize.sm,
                            fontFamily: theme.typography.fontFamily.semibold,
                            color: theme.roles.textOnAccent,
                          }}
                        >
                          Add
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ))
            )}
          </View>
        )}

        {isLoading ? (
          <ActivityIndicator size="large" color={theme.roles.accentText} style={{ marginTop: 40 }} />
        ) : tab === 'contacts' ? (
          <ContactsList
            contacts={contacts}
            theme={theme}
            onRemove={handleRemove}
          />
        ) : (
          <PendingLists
            received={receivedRequests}
            sent={sentRequests}
            theme={theme}
            onAccept={handleAccept}
            onDecline={handleDecline}
            disabled={isAccepting || isDeclining}
          />
        )}
      </ScrollView>
    </View>
  );
};

interface ContactsListProps {
  contacts: User[];
  theme: ReturnType<typeof useTheme>;
  onRemove: (user: User) => void;
}

const ContactsList: React.FC<ContactsListProps> = ({ contacts, theme, onRemove }) => {
  if (contacts.length === 0) {
    return (
      <View style={styles.empty}>
        <UsersIcon size={48} color={theme.colors.neutral[300]} />
        <Text
          style={{
            marginTop: theme.spacing.md,
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.textMuted,
            textAlign: 'center',
          }}
        >
          No contacts yet. Search above or invite by email to add your first contact.
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        overflow: 'hidden',
      }}
    >
      {contacts.map((c, idx) => (
        <View
          key={c._id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            padding: theme.spacing.md,
            borderBottomWidth: idx === contacts.length - 1 ? 0 : 1,
            borderBottomColor: theme.colors.neutral[200],
          }}
        >
          <UserAvatar user={c} size="medium" />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              {c.name}
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textMuted,
              }}
            >
              {c.email}
            </Text>
          </View>
          <Pressable onPress={() => onRemove(c)} hitSlop={8}>
            <Trash2 size={18} color={theme.roles.textMuted} />
          </Pressable>
        </View>
      ))}
    </View>
  );
};

interface PendingListsProps {
  received: ContactRequest[];
  sent: ContactRequest[];
  theme: ReturnType<typeof useTheme>;
  onAccept: (notificationId: string) => void;
  onDecline: (notificationId: string) => void;
  disabled: boolean;
}

const PendingLists: React.FC<PendingListsProps> = ({
  received,
  sent,
  theme,
  onAccept,
  onDecline,
  disabled,
}) => {
  if (received.length === 0 && sent.length === 0) {
    return (
      <View style={styles.empty}>
        <Clock size={48} color={theme.colors.neutral[300]} />
        <Text
          style={{
            marginTop: theme.spacing.md,
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.textMuted,
            textAlign: 'center',
          }}
        >
          No pending contact requests.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ gap: theme.spacing.md }}>
      {received.length > 0 && (
        <View
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.md,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              marginBottom: theme.spacing.sm,
            }}
          >
            Awaiting your response
          </Text>
          {received.map((r) => (
            <View
              key={r.notificationId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <UserAvatar user={r.user as User} size="medium" />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.text,
                  }}
                >
                  {r.user.name}
                </Text>
                <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                  {r.user.email}
                </Text>
              </View>
              <Pressable
                onPress={() => onAccept(r.notificationId)}
                disabled={disabled}
                style={{
                  paddingVertical: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.sm,
                  backgroundColor: theme.roles.accent,
                  borderRadius: theme.borderRadius.md,
                }}
              >
                <Check size={16} color={theme.roles.textOnAccent} />
              </Pressable>
              <Pressable
                onPress={() => onDecline(r.notificationId)}
                disabled={disabled}
                style={{
                  paddingVertical: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.sm,
                  backgroundColor: theme.roles.surface,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: theme.roles.borderStrong,
                }}
              >
                <X size={16} color={theme.roles.text} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {sent.length > 0 && (
        <View
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.md,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              marginBottom: theme.spacing.sm,
            }}
          >
            Sent — awaiting response
          </Text>
          {sent.map((r) => (
            <View
              key={r.notificationId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <UserAvatar user={r.user as User} size="medium" />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.text,
                  }}
                >
                  {r.user.name}
                </Text>
                <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                  {r.user.email}
                </Text>
              </View>
              <View
                style={{
                  paddingVertical: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.sm,
                  backgroundColor: theme.roles.surface,
                  borderRadius: theme.borderRadius.md,
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.xs,
                    color: theme.roles.textMuted,
                  }}
                >
                  Pending
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
});
