import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import {
  cheersByTarget,
  dayTargetKey,
  pendingCircleMessages,
  useGetCircleQuery,
  useGetEncouragementsQuery,
  useMarkEncouragementSeenMutation,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { CircleStrip } from './CircleStrip';
import { CircleMessageCards } from './CircleMessageCards';
import { CheerChips } from './CheerChips';
import { CircleMomentCards } from './CircleMomentCards';

/**
 * The circle on Today: people you follow, notes and nudges for you, and who
 * cheered your day. Renders nothing until you share or follow someone.
 */
export const CircleTodaySection: React.FC<{ date: string }> = ({ date }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data: circle } = useGetCircleQuery({ date });
  const { data: received } = useGetEncouragementsQuery({ day: date });
  const [markSeen] = useMarkEncouragementSeenMutation();

  const encouragements = received?.encouragements ?? [];
  const messages = pendingCircleMessages(encouragements);
  const dayCheers = cheersByTarget(encouragements).get(dayTargetKey(date));
  const following = circle?.following ?? [];
  const invitations = circle?.invitations.length ?? 0;
  const active = following.length > 0 || invitations > 0 || (circle?.shares.length ?? 0) > 0;

  if (!active && !messages.length) return null;

  return (
    <View style={{ marginBottom: theme.spacing.md }}>
      {active && (
        <CircleStrip
          following={following}
          invitationCount={invitations}
          onOpenPerson={(userId) => navigation.navigate('PersonDay', { userId, date })}
          onOpenCircle={() => navigation.navigate('Circle')}
        />
      )}
      <CircleMomentCards moments={circle?.moments ?? []} />
      <CircleMessageCards messages={messages} onDismiss={(id) => markSeen(id)} />
      {dayCheers && (
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          <CheerChips chips={dayCheers} prefix="Your day:" />
        </View>
      )}
    </View>
  );
};
