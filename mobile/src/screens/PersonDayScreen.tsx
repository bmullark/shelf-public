import React, { useState } from 'react';
import { View, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { EmptyState, IconButton, ScreenHeader, showDialog } from '@indy-kitty/ui-primitives';
import { Plus } from 'lucide-react-native';
import {
  dayTargetKey,
  taskTargetKey,
  useGetPersonDayQuery,
  useSendEncouragementMutation,
  type CheerEmoji,
  type NudgeTemplate,
  type SendEncouragementRequest,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { PersonDaySummary } from '../components/circle/PersonDaySummary';
import { PersonDayItemRow } from '../components/circle/PersonDayItemRow';
import { PersonDayAddMenu } from '../components/circle/PersonDayAddMenu';
import { PlanNoteSheet } from '../components/circle/PlanNoteSheet';
import { NudgeSheet } from '../components/circle/NudgeSheet';
import { PersonWeekSection } from '../components/circle/PersonWeekSection';
import { PersonListCard } from '../components/circle/PersonListCard';

type Sheet = 'menu' | 'note' | 'nudge' | null;

const errorMessage = (err: unknown) => (err as { data?: { error?: string } })?.data?.error ?? 'Please try again.';

/** What a friend shares, read-only: their day (cheer it and done items), their week, shared lists; leave a note or nudge. */
export const PersonDayScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { userId, date } = useRoute<RouteProp<RootStackParamList, 'PersonDay'>>().params;
  const { data: day, isLoading, isError } = useGetPersonDayQuery({ userId, date });
  const [send, { isLoading: sending }] = useSendEncouragementMutation();
  const [sheet, setSheet] = useState<Sheet>(null);

  const cheerOf = (key: string) => day?.myCheers.find((c) => c.targetKey === key)?.emoji;
  const firstName = day?.person.name.split(' ')[0] ?? '';

  const sendAndClose = async (request: Omit<SendEncouragementRequest, 'to'>, sent?: string) => {
    try {
      await send({ to: userId, ...request }).unwrap();
      setSheet(null);
      if (sent) showDialog(sent);
    } catch (err) {
      showDialog('Couldn’t send', errorMessage(err));
    }
  };
  const cheer = (emoji: CheerEmoji, task?: string) => sendAndClose({ kind: 'cheer', day: date, emoji, ...(task ? { task } : {}) });

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader
        title={day ? (day.sharesDay ? `${firstName}'s day` : day.person.name) : 'Their day'}
        subtitle={new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}
        onBack={() => navigation.goBack()}
        topInset={insets.top}
        right={
          day ? (
            <IconButton accessibilityLabel="Note or nudge" variant="accent" onPress={() => setSheet('menu')}>
              <Plus size={20} color={theme.roles.textOnAccent} />
            </IconButton>
          ) : undefined
        }
      />
      {isError && <EmptyState title="Nothing shared" message="They aren’t sharing their day with you right now." />}
      {isLoading && <Text style={{ padding: theme.spacing.lg, color: theme.roles.textMuted }}>Loading…</Text>}
      {day && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}>
          {day.sharesDay && <PersonDaySummary day={day} myDayCheer={cheerOf(dayTargetKey(date))} onCheerDay={(emoji) => cheer(emoji)} />}
          {day.items.map((item) => (
            <PersonDayItemRow key={item.task} item={item} myCheer={cheerOf(taskTargetKey(item.task))} onCheer={(task, emoji) => cheer(emoji, task)} />
          ))}
          {day.week && <PersonWeekSection week={day.week} />}
          {day.lists.map((list) => (
            <PersonListCard key={list._id} list={list} />
          ))}
        </ScrollView>
      )}
      <PersonDayAddMenu
        visible={sheet === 'menu'}
        nudgedToday={Boolean(day?.nudgedToday)}
        onNote={() => setSheet('note')}
        onNudge={() => setSheet('nudge')}
        onClose={() => setSheet(null)}
      />
      <PlanNoteSheet
        visible={sheet === 'note'}
        name={firstName}
        sending={sending}
        onSend={(text) => sendAndClose({ kind: 'plan_note', day: date, text }, 'Note left')}
        onClose={() => setSheet(null)}
      />
      <NudgeSheet
        visible={sheet === 'nudge'}
        name={firstName}
        sending={sending}
        onSend={(template: NudgeTemplate, text) => sendAndClose({ kind: 'nudge', template, text }, 'Nudge sent')}
        onClose={() => setSheet(null)}
      />
    </View>
  );
};
