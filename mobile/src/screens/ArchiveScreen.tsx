import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { SectionHeader } from '@indy-kitty/ui-primitives';
import { topLevelLists, useGetListsQuery, type List } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { FormHeader } from '../components/form';
import { ArchivedListRow } from '../components/archive/ArchivedListRow';
import { ListActionsSheet } from '../components/lists/ListActionsSheet';
import { ArchivedTasksSection } from '../components/archive/ArchivedTasksSection';

/** Archived lists, past events and archived tasks. Open one, restore it, or delete a list for good. */
export const ArchiveScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading } = useGetListsQuery({ archived: true });
  const [acting, setActing] = useState<List | null>(null);

  const lists = useMemo(() => topLevelLists(data?.lists ?? []), [data]);
  const events = lists.filter((l) => l.type === 'event');
  const others = lists.filter((l) => l.type !== 'event');

  const open = (list: List) =>
    list.type === 'workout' ? navigation.navigate('WorkoutPhase', { phaseId: list._id }) : navigation.navigate('ListDetail', { listId: list._id });

  const section = (title: string, rows: List[]) =>
    rows.length > 0 && (
      <View style={{ marginBottom: theme.spacing.lg }}>
        <SectionHeader title={title} />
        <View style={{ gap: theme.spacing.sm }}>
          {rows.map((list) => (
            <ArchivedListRow key={list._id} list={list} onPress={() => open(list)} onMore={() => setActing(list)} />
          ))}
        </View>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <FormHeader title="Archive" subtitle="Past events, and lists and tasks you’ve archived" backLabel="Back" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}>
        {isLoading ? (
          <ActivityIndicator color={theme.roles.accentText} />
        ) : lists.length === 0 ? (
          <Text style={{ color: theme.roles.textMuted, textAlign: 'center', marginTop: theme.spacing['3xl'] }}>
            No archived lists. Events move here once they’re over.
          </Text>
        ) : (
          <>
            {section('Past events', events)}
            {section('Lists', others)}
          </>
        )}
        <ArchivedTasksSection />
      </ScrollView>
      <ListActionsSheet list={acting} onClose={() => setActing(null)} />
    </View>
  );
};
