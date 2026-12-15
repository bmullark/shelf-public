import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar, showDialog } from '@indy-kitty/ui-primitives';
import { momentLabel, useSendEncouragementMutation, type CircleMoment } from '@indy-kitty/shared';
import { CheerPicker } from './CheerPicker';

/** Celebrations from people you follow ("Leo finished their day"), each cheerable once (tap again to change). */
export const CircleMomentCards: React.FC<{ moments: CircleMoment[] }> = ({ moments }) => {
  const theme = useTheme();
  const [send] = useSendEncouragementMutation();
  if (!moments.length) return null;

  const cheer = (moment: CircleMoment, emoji: CircleMoment['myCheer']) => {
    if (!emoji) return;
    send({ to: moment.person._id, kind: 'cheer', day: moment.day, moment: moment._id, emoji })
      .unwrap()
      .catch(() => showDialog('Couldn’t send', 'Please try again.'));
  };

  return (
    <View style={{ paddingHorizontal: theme.spacing.lg, gap: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
      {moments.map((moment) => (
        <View
          key={moment._id}
          style={{
            padding: theme.spacing.md,
            borderRadius: theme.shape.radiusCard,
            backgroundColor: theme.roles.successSoft,
            gap: theme.spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <UserAvatar user={moment.person} size="small" />
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
              🎉 {moment.person.name.split(' ')[0]} {momentLabel(moment)}
            </Text>
          </View>
          <CheerPicker label={`Cheer ${moment.person.name}`} selected={moment.myCheer ?? undefined} onCheer={(emoji) => cheer(moment, emoji)} />
        </View>
      ))}
    </View>
  );
};
