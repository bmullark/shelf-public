import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, SectionHeader } from '@indy-kitty/ui-primitives';
import type { NoteCounts, Task } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { ListTaskRow } from './ListTaskRow';
import { TaskGroupCard } from './TaskGroupCard';
import { useTaskToggle } from './useTaskToggle';

interface TaskSectionProps {
  title: string;
  hint?: string;
  tasks: Task[];
  noteCounts?: NoteCounts;
}

/** "Tasks (n open)": open tasks in one card, done ones folded behind "Show n done". */
export const TaskSection: React.FC<TaskSectionProps> = ({ title, hint, tasks, noteCounts = {} }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { toggle, isBusy } = useTaskToggle();
  const [showDone, setShowDone] = useState(false);
  if (tasks.length === 0) return null;

  const open = tasks.filter((t) => t.state !== 'done');
  const done = tasks.filter((t) => t.state === 'done');
  const row = (task: Task) => (
    <ListTaskRow
      key={task._id}
      task={task}
      completed={task.state === 'done'}
      busy={isBusy(task._id)}
      noteCount={noteCounts[task._id] ?? 0}
      onToggle={() => toggle(task)}
      onOpen={() => navigation.navigate('TaskDetail', { taskId: task._id })}
    />
  );

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <SectionHeader title={`${title} (${open.length})`} />
      {hint && <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: theme.spacing.sm }}>{hint}</Text>}
      <TaskGroupCard>{[...open, ...(showDone ? done : [])].map(row)}</TaskGroupCard>
      {done.length > 0 && (
        <Button variant="ghost" size="small" onPress={() => setShowDone((v) => !v)}>
          {showDone ? 'Hide done' : `Show ${done.length} done`}
        </Button>
      )}
    </View>
  );
};
