import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { useGetPendingInvitationsQuery } from '@indy-kitty/shared';
import { StepHeading } from './StepHeading';
import { CoachInviteCard } from './CoachInviteCard';

const POINTS = [
  { title: 'Today', body: "One plan for the day: tasks, chores, events and your next workout." },
  { title: 'Lists', body: 'Shopping, household, projects and training programmes. Share any of them.' },
  { title: 'People', body: 'Your partner, housemates or coach, and the lists you share with them.' },
];

/** Step 1: what Shelf is, plus any coaching invite waiting for this user. */
export const WelcomeStep: React.FC = () => {
  const theme = useTheme();
  const { data } = useGetPendingInvitationsQuery();
  const coachInvite = data?.invitations?.find((i) => i.type === 'trainer');

  return (
    <View style={{ gap: theme.spacing.md }}>
      <StepHeading title="Welcome to Shelf" subtitle="Your day, your lists and your training in one place." />
      {coachInvite && <CoachInviteCard invite={coachInvite} />}
      {POINTS.map((p) => (
        <View key={p.title} style={{ gap: 2 }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            {p.title}
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{p.body}</Text>
        </View>
      ))}
    </View>
  );
};
