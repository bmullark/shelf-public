import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme } from '@indy-kitty/theme';
import { useGetListQuery, type SubListSummary } from '@indy-kitty/shared';
import { useTaskToggle } from '../list-detail/useTaskToggle';
import { NestedTaskRow } from './NestedTaskRow';
import { InlineAddTask } from './InlineAddTask';

/** An expanded list card's body: its open items (tick them off), an inline add, and its done items on request. */
export const SubListItems: React.FC<{ list: SubListSummary }> = ({ list }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading } = useGetListQuery(list._id);
  const { toggle, isBusy } = useTaskToggle();
  const [showDone, setShowDone] = useState(false);

  if (isLoading || !data) return <ActivityIndicator style={{ padding: theme.spacing.md }} color={theme.roles.accentText} />;

  const open = data.tasks.filter((t) => t.state !== 'done');
  const done = data.tasks.filter((t) => t.state === 'done');
  const link = { fontSize: theme.typography.fontSize.xs, color: theme.roles.accentText };
  const row = (task: (typeof data.tasks)[number]) => (
    <NestedTaskRow
      key={task._id}
      task={task}
      busy={isBusy(task._id)}
      onToggle={() => toggle(task)}
      onOpen={() => navigation.navigate('TaskDetail', { taskId: task._id })}
    />
  );

  return (
    <View style={{ paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.sm }}>
      {open.map(row)}
      {open.length === 0 && done.length > 0 && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, paddingVertical: theme.spacing.sm }}>All done.</Text>
      )}
      <InlineAddTask listId={list._id} listName={list.name} />
      {showDone && done.map(row)}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: theme.spacing.sm }}>
        {done.length > 0 ? (
          <Pressable onPress={() => setShowDone((v) => !v)} hitSlop={8}>
            <Text style={link}>{showDone ? 'Hide done' : `Show ${done.length} done`}</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable
          onPress={() => navigation.navigate('ListDetail', { listId: list._id })}
          hitSlop={8}
          accessibilityRole="link"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
        >
          <Text style={link}>Open list</Text>
          <ChevronRight size={12} color={theme.roles.accentText} />
        </Pressable>
      </View>
    </View>
  );
};
