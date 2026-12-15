import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Card } from '@indy-kitty/ui-primitives';
import {
  useAcceptInvitationMutation,
  useDeclineInvitationMutation,
  type InvitationPreview,
} from '@indy-kitty/shared';
import { inviteCopy } from '../../utils/inviteCopy';
import { useOnboarding } from './OnboardingContext';

/** Accept or decline a coaching invite inside the welcome wizard. Never auto-accepted. */
export const CoachInviteCard: React.FC<{ invite: InvitationPreview }> = ({ invite }) => {
  const theme = useTheme();
  const { state, dispatch } = useOnboarding();
  const [accept, { isLoading: accepting }] = useAcceptInvitationMutation();
  const [decline, { isLoading: declining }] = useDeclineInvitationMutation();
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coach = invite.invitedBy?.name ?? 'Your coach';
  const copy = inviteCopy('trainer', coach);

  const onAccept = async () => {
    setError(null);
    try {
      await accept(invite.token).unwrap();
      dispatch({ type: 'coachAccepted', coachName: coach });
    } catch {
      setError('Could not accept the invite. Try again from Notifications later.');
    }
  };

  const onDecline = async () => {
    setError(null);
    try {
      await decline(invite.token).unwrap();
      setDeclined(true);
    } catch {
      setError('Could not decline the invite.');
    }
  };

  const body = state.coachName
    ? `You're connected. ${coach}'s programmes will appear on your Today screen under "Your training".`
    : declined
      ? 'Invite declined. Your coach can send a new one if you change your mind.'
      : copy.body;

  return (
    <Card variant="outlined">
      <View style={{ gap: theme.spacing.sm }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.lg,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          {copy.title}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{body}</Text>
        {error && <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.danger }}>{error}</Text>}
        {!state.coachName && !declined && (
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Button onPress={onAccept} loading={accepting} disabled={declining} style={{ flex: 1 }}>
              {copy.accept}
            </Button>
            <Button onPress={onDecline} variant="secondary" loading={declining} disabled={accepting}>
              Decline
            </Button>
          </View>
        )}
      </View>
    </Card>
  );
};
