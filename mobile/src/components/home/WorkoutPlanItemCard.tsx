import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Card, Checkbox } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useGetWorkoutSessionsQuery, type List, type Task } from '@indy-kitty/shared';
import { useAppSelector } from '../../store/hooks';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { useOpenWorkoutSession } from '../../hooks/useOpenWorkoutSession';
import { coachNameOf, idOf, isAssignedToMe } from '../../utils/trainingProgramme';
import { TrainingHeader } from '../training/TrainingHeader';

interface WorkoutPlanItemCardProps {
  task: Task;
  lists: List[];
  isCompleted: boolean;
  isCompleting: boolean;
  onStatusChange: (taskId: string) => void;
  onPress: (task: Task) => void;
  onLongPress?: (task: Task) => void;
}

/** A programme session on today's plan, presented like the training card with Start inline. */
export const WorkoutPlanItemCard: React.FC<WorkoutPlanItemCardProps> = ({
  task,
  lists,
  isCompleted,
  isCompleting,
  onStatusChange,
  onPress,
  onLongPress,
}) => {
  const theme = useTheme();
  const userId = useAppSelector((state) => state.auth?.user?._id);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { start, isStarting, startError } = useStartWorkout();
  // A finished session opens its read-only overview instead of the start screen.
  const { data: doneData } = useGetWorkoutSessionsQuery(
    { workoutDayId: task._id, status: 'completed', limit: 1 },
    { skip: !isCompleted },
  );
  const isResuming = useOpenWorkoutSession(task._id, isCompleted);
  const doneSession = isCompleted ? doneData?.sessions?.[0] : undefined;
  const open = () => (doneSession ? navigation.navigate('WorkoutSessionDetail', { sessionId: doneSession._id }) : onPress(task));
  const listId = idOf(task.list) ?? '';
  const programme = lists.find((l) => l._id === listId);
  const exerciseCount: number | undefined = task.metadata?.workout?.totalExercises;
  const muted = { fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.regular, color: theme.roles.textMuted };

  return (
    <Pressable onLongPress={onLongPress ? () => onLongPress(task) : undefined} delayLongPress={350}>
      <Card variant="outlined">
        <View style={{ opacity: isCompleted ? 0.6 : 1 }}>
          <TrainingHeader
            eyebrow={programme?.name ?? 'Workout'}
            title={task.title}
            coachName={programme && isAssignedToMe(programme, userId) ? coachNameOf(programme) : null}
            onPress={open}
            accessibilityLabel={`Open ${task.title}`}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <Checkbox checked={isCompleted} onChange={() => onStatusChange(task._id)} disabled={isCompleting} />
          <Text style={{ ...muted, flex: 1 }}>
            {isCompleted ? 'Done' : isResuming ? 'In progress' : exerciseCount ? `${exerciseCount} exercises` : 'Mark done'}
          </Text>
          {!isCompleted ? (
            <Button size="small" onPress={() => start(task._id, listId)} loading={isStarting}>
              {isResuming ? 'Resume session' : 'Start session'}
            </Button>
          ) : doneSession ? (
            <Button size="small" variant="secondary" onPress={open}>
              View summary
            </Button>
          ) : null}
        </View>
        {startError && <Text style={{ ...muted, color: theme.roles.danger, marginTop: theme.spacing.xs }}>{startError}</Text>}
      </Card>
    </Pressable>
  );
};
