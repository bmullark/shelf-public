import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, SectionHeader, UserAvatar } from '@indy-kitty/ui-primitives';
import { invitationSubjectLabel, useSetCircleFollowStatusMutation, type CircleInvitation } from '@indy-kitty/shared';

/** People who want to share their day, week or a list with you. Nothing shows until you accept. */
export const CircleInvitationsSection: React.FC<{ invitations: CircleInvitation[] }> = ({ invitations }) => {
  const theme = useTheme();
  const [setStatus] = useSetCircleFollowStatusMutation();
  if (!invitations.length) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <SectionHeader title="Invitations" />
      {invitations.map((invite) => (
        <View key={invite._id} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.sm }}>
          <UserAvatar user={invite.owner} size="medium" />
          <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
            {invite.owner.name} wants to share {invitationSubjectLabel(invite.subject, invite.list)}
          </Text>
          <Button size="small" variant="ghost" onPress={() => setStatus({ id: invite._id, action: 'decline' })}>
            Not now
          </Button>
          <Button size="small" onPress={() => setStatus({ id: invite._id, action: 'accept' })}>
            Follow
          </Button>
        </View>
      ))}
    </View>
  );
};
