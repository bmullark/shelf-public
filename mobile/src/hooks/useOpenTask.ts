import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { List, Task, TaskType } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';

const isWorkoutTask = (task: Task, types: TaskType[], lists: List[]): boolean => {
  if (task.type && types.find((t) => t._id === task.type)?.format === 'workout-list') return true;
  if (!task.list) return false;
  const listId = typeof task.list === 'string' ? task.list : task.list._id;
  return lists.find((l) => l._id === listId)?.type === 'workout';
};

/** Open the right screen for a task: recurring events → EventDetail, workouts →
 *  WorkoutDay, everything else → TaskDetail. */
export function useOpenTask(types: TaskType[], lists: List[]) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return useCallback(
    (task: Task) => {
      if (task.eventSchedule) navigation.navigate('EventDetail', { eventId: task._id });
      else if (isWorkoutTask(task, types, lists)) navigation.navigate('WorkoutDay', { workoutDayId: task._id });
      else navigation.navigate('TaskDetail', { taskId: task._id });
    },
    [navigation, types, lists]
  );
}
