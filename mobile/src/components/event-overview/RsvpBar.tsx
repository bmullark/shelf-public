import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card, Chip, showDialog } from '@indy-kitty/ui-primitives';
import { useSetEventAttendanceMutation, type AttendanceStatus } from '@indy-kitty/shared';
import { useEventOverview } from './EventOverviewContext';

type Reply = Exclude<AttendanceStatus, 'invited'>;
const REPLIES: { status: Reply; label: string }[] = [
  { status: 'going', label: 'Going' },
  { status: 'maybe', label: 'Maybe' },
  { status: 'declined', label: 'Can’t go' },
];

/** Your reply to the event. Hidden for the organiser. */
export const RsvpBar: React.FC = () => {
  const theme = useTheme();
  const { event, me, navigation } = useEventOverview();
  const [setAttendance, { isLoading }] = useSetEventAttendanceMutation();
  if (!me || me.isOrganiser) return null;

  const reply = async (status: Reply) => {
    try {
      const res = await setAttendance({ listId: event._id, status }).unwrap();
      if (res.left) navigation.goBack();
    } catch {
      showDialog('Couldn’t save your reply', 'Please check your connection and try again.');
    }
  };

  const choose = (status: Reply) => {
    if (status !== 'declined') return reply(status);
    showDialog('Can’t go?', 'You’ll be taken off this event and its shared lists, and won’t get its updates.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Can’t go', style: 'destructive', onPress: () => reply('declined') },
    ]);
  };

  return (
    <Card style={{ marginBottom: theme.spacing.lg, gap: theme.spacing.sm }}>
      <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        {me.status === 'invited' ? 'You’re invited. Are you going?' : 'Your reply'}
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {REPLIES.map((r) => (
          <Chip key={r.status} label={r.label} selected={me.status === r.status} onPress={() => !isLoading && choose(r.status)} />
        ))}
      </View>
    </Card>
  );
};
