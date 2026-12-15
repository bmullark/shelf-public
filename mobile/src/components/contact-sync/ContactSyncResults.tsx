import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { ContactSyncResult } from '../../hooks/useContactSync';
import { DiscoveredContactRow } from './DiscoveredContactRow';
import { InviteContactRow } from './InviteContactRow';

interface ContactSyncResultsProps {
  result: ContactSyncResult;
  addingUserId: string | null;
  requestedUserIds: Set<string>;
  invitingContactId: string | null;
  onAdd: (userId: string) => void;
  onInvite: (contactId: string) => void;
}

const SectionHeader: React.FC<{ label: string }> = ({ label }) => {
  const theme = useTheme();
  return (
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
      {label}
    </Text>
  );
};

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.md,
      }}
    >
      {children}
    </View>
  );
};

export const ContactSyncResults: React.FC<ContactSyncResultsProps> = ({
  result,
  addingUserId,
  requestedUserIds,
  invitingContactId,
  onAdd,
  onInvite,
}) => {
  const theme = useTheme();
  const { onShelf, notOnShelf } = result;

  if (onShelf.length === 0 && notOnShelf.length === 0) {
    return (
      <Card>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, textAlign: 'center' }}>
          None of your contacts have an email or phone number we could match. Invite them by link instead.
        </Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: theme.spacing.md }}>
      {onShelf.length > 0 && (
        <Card>
          <SectionHeader label={`On Shelf (${onShelf.length})`} />
          {onShelf.map(({ contact, user, alreadyContact }) => (
            <DiscoveredContactRow
              key={user._id}
              user={user}
              localName={contact.name}
              relation={
                alreadyContact ? 'contact' : requestedUserIds.has(user._id) ? 'requested' : 'none'
              }
              isAdding={addingUserId === user._id}
              onAdd={() => onAdd(user._id)}
            />
          ))}
        </Card>
      )}

      {notOnShelf.length > 0 && (
        <Card>
          <SectionHeader label={`Invite to Shelf (${notOnShelf.length})`} />
          {notOnShelf.map((contact) => (
            <InviteContactRow
              key={contact.id}
              contact={contact}
              isInviting={invitingContactId === contact.id}
              onInvite={() => onInvite(contact.id)}
            />
          ))}
        </Card>
      )}
    </View>
  );
};
