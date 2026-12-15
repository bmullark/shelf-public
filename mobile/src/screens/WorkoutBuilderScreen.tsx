import React, { useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useGetWorkoutDayExercisesQuery,
  useCreateWorkoutSession,
  parseWorkoutSections,
  diffWorkoutTasks,
  buildWorkoutDayPayload,
  useGetListQuery,
  type WorkoutBuilderState,
} from '@indy-kitty/shared';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { WorkoutBuilderForm } from '../components/workout/builder';
import { ConfirmDialog } from '../components/ConfirmDialog';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'WorkoutBuilder'>;

type RouteParams = {
  WorkoutBuilder: {
    taskId?: string; // Parent workout task to link created exercises to
    listId?: string; // Existing list to create for
    workoutDayId?: string; // Workout day (Task) to EDIT in place
    programmeListId?: string; // Existing programme to add this new session to
  };
};

/**
 * Dispatches between two flows over the shared `WorkoutBuilderForm`:
 *  - **create** (no `workoutDayId`) — builds a new workout list + exercises
 *  - **edit** (`workoutDayId`) — loads a day's exercises and reconciles them on save
 */
export const WorkoutBuilderScreen = () => {
  const route = useRoute<RouteProp<RouteParams, 'WorkoutBuilder'>>();
  const { workoutDayId, programmeListId } = route.params || {};

  if (workoutDayId) {
    return <EditWorkoutDay workoutDayId={workoutDayId} />;
  }
  return <CreateWorkout programmeListId={programmeListId} />;
};

const CreateWorkout: React.FC<{ programmeListId?: string }> = ({ programmeListId }) => {
  const navigation = useNavigation<NavigationProp>();
  const { createSession } = useCreateWorkoutSession();
  const { data: programme } = useGetListQuery(programmeListId ?? '', { skip: !programmeListId });
  const [createdListId, setCreatedListId] = useState<string | null>(null);
  // When launched from a programme's "Add session", the target is preset and we
  // return to that programme afterwards instead of the generic create flow.
  const addingToProgramme = !!programmeListId;

  const handleCreate = async (state: WorkoutBuilderState) => {
    try {
      // A session added to a programme goes after its existing sessions.
      const sortOrder = programme ? Math.max(-1, ...programme.tasks.map((t) => t.sortOrder ?? 0)) + 1 : undefined;
      const { listId } = await createSession(state, { sortOrder });
      setCreatedListId(listId);
    } catch (error) {
      console.error('Failed to create workout:', error);
      showDialog('Error', 'Failed to create workout. Please try again.');
    }
  };

  return (
    <>
      <WorkoutBuilderForm
        title={addingToProgramme ? 'Add Session' : 'Build Session'}
        submitLabel={addingToProgramme ? 'Add Session' : 'Create Session'}
        initial={programmeListId ? { targetProgrammeListId: programmeListId } : undefined}
        showProgrammePicker={!addingToProgramme}
        onSubmit={handleCreate}
        onBack={() => navigation.goBack()}
      />
      <ConfirmDialog
        visible={createdListId !== null}
        title="Session created"
        message="Your session was created successfully."
        confirmLabel="Continue"
        onConfirm={() => {
          const listId = createdListId;
          setCreatedListId(null);
          // Adding to an existing programme → go back to it; otherwise fall
          // through to the generic post-create step.
          if (addingToProgramme) {
            navigation.goBack();
          } else if (listId) {
            navigation.navigate('CreateTask', { newWorkoutListId: listId });
          }
        }}
      />
    </>
  );
};

const EditWorkoutDay: React.FC<{ workoutDayId: string }> = ({ workoutDayId }) => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { data, isLoading, error } = useGetWorkoutDayExercisesQuery(workoutDayId, {
    refetchOnMountOrArgChange: true,
  });
  const [createTask] = useCreateTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [showSaved, setShowSaved] = useState(false);

  if (isLoading || !data) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: theme.roles.surface },
        ]}
      >
        {error ? (
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
            Failed to load workout
          </Text>
        ) : (
          <ActivityIndicator size="large" color={theme.roles.accentText} />
        )}
      </View>
    );
  }

  const existingExercises = data.exercises.all || [];
  const initial: Partial<WorkoutBuilderState> = {
    name: data.workoutDay.title,
    description: data.workoutDay.description || '',
    sections: parseWorkoutSections(existingExercises),
  };

  const dayListId =
    typeof data.workoutDay.list === 'string' ? data.workoutDay.list : data.workoutDay.list?._id;

  const handleSave = async (state: WorkoutBuilderState) => {
    try {
      const { toCreate, toUpdate, toDeleteIds } = diffWorkoutTasks(existingExercises, state);

      await Promise.all([
        ...toCreate.map((exercise) =>
          createTask({ ...exercise, list: dayListId, parent: workoutDayId }).unwrap()
        ),
        ...toUpdate.map((u) => updateTask({ id: u.id, data: u.data }).unwrap()),
        ...toDeleteIds.map((id) => deleteTask(id).unwrap()),
      ]);

      // Keep the session's own name, description and exercise counts in sync.
      const { title, description = '', metadata } = buildWorkoutDayPayload(state);
      const saved = data.workoutDay.metadata;
      await updateTask({
        id: workoutDayId,
        data: {
          ...(title ? { title } : {}),
          description,
          metadata: { ...saved, workout: { ...saved?.workout, ...metadata.workout } },
        },
      }).unwrap();

      setShowSaved(true);
    } catch (err) {
      console.error('Failed to update workout:', err);
      showDialog('Error', 'Failed to save changes. Please try again.');
    }
  };

  return (
    <>
      <WorkoutBuilderForm
        title="Edit Session"
        submitLabel="Save Changes"
        initial={initial}
        onSubmit={handleSave}
        onBack={() => navigation.goBack()}
      />
      <ConfirmDialog
        visible={showSaved}
        title="Session updated"
        message="Your changes were saved."
        confirmLabel="Done"
        onConfirm={() => {
          setShowSaved(false);
          navigation.goBack();
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
