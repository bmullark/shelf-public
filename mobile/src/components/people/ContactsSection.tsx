import React from 'react';
import { View } from 'react-native';
import { Clock, Mail, UserPlus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, EmptyState, ListRow } from '@indy-kitty/ui-primitives';
import type { User } from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';

interface Props {
  contacts: User[];
  pendingCount: number;
  onManage: () => void;
}

/** Contacts, with a banner for waiting contact requests. */
export const ContactsSection: React.FC<Props> = ({ contacts, pendingCount, onManage }) => {
  const theme = useTheme();
  const row = { backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard };
  return (
    <View style={{ gap: theme.spacing.sm }}>
      {pendingCount > 0 && (
        <ListRow
          title={`${pendingCount} contact ${pendingCount === 1 ? 'request' : 'requests'} waiting`}
          leading={<Clock size={18} color={theme.roles.accentText} />}
          showChevron
          onPress={onManage}
          style={{ ...row, backgroundColor: theme.roles.accentSoft }}
        />
      )}
      {contacts.length === 0 ? (
        <EmptyState
          icon={<UserPlus size={48} color={theme.roles.accentText} />}
          title="No contacts yet"
          message="Tap “Add” to find someone by name or invite by email."
        />
      ) : (
        <>
          {contacts.map((c) => (
            <ListRow
              key={c._id}
              title={c.name}
              subtitle={c.email}
              leading={<UserAvatar user={c} size="medium" />}
              trailing={<Mail size={16} color={theme.roles.textSubtle} />}
              style={row}
            />
          ))}
          <Button variant="ghost" onPress={onManage}>
            Manage contacts & invitations
          </Button>
        </>
      )}
    </View>
  );
};
