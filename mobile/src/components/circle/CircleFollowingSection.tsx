import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ListRow, SectionHeader, UserAvatar, showDialog } from '@indy-kitty/ui-primitives';
import { circleProgressLabel, useSetCircleFollowStatusMutation, type CircleFollowing } from '@indy-kitty/shared';

interface CircleFollowingSectionProps {
  following: CircleFollowing[];
  onOpenPerson: (userId: string) => void;
}

/** People whose day you follow. Manage mutes or stops following; they aren't told. */
export const CircleFollowingSection: React.FC<CircleFollowingSectionProps> = ({ following, onOpenPerson }) => {
  const theme = useTheme();
  const [setStatus] = useSetCircleFollowStatusMutation();

  const manage = (entry: CircleFollowing) => {
    const all = (action: 'accept' | 'decline' | 'mute') => entry.follows.forEach((f) => setStatus({ id: f._id, action }));
    showDialog(entry.person.name, 'They won’t be told.', [
      entry.muted ? { text: 'Unmute', onPress: () => all('accept') } : { text: 'Mute', onPress: () => all('mute') },
      { text: 'Stop following', style: 'destructive', onPress: () => all('decline') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <SectionHeader title="Following" />
      {following.length === 0 && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
          When someone shares their day with you and you follow, they show here and on Today.
        </Text>
      )}
      {following.map((entry) => (
        <ListRow
          key={entry.person._id}
          title={entry.person.name}
          subtitle={`${circleProgressLabel(entry.day.progress)}${entry.muted ? ' · muted' : ''}`}
          leading={<UserAvatar user={entry.person} size="medium" />}
          onPress={() => onOpenPerson(entry.person._id)}
          trailing={
            <Text accessibilityRole="button" onPress={() => manage(entry)} style={{ color: theme.roles.accentText, fontSize: theme.typography.fontSize.sm }}>
              Manage
            </Text>
          }
        />
      ))}
    </View>
  );
};
