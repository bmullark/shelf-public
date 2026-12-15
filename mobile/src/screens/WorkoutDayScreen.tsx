import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  useGetWorkoutDayExercisesQuery,
  useUpdateTaskMutation,
  useGetExercisesQuery,
  useCreateExerciseMutation,
  useGetListQuery,
  canEditProgramme,
  buildSwappedExercisePayload,
  type Task,
} from '@indy-kitty/shared';
import { useTheme } from '@indy-kitty/theme';
import { DaySection } from '../components/workout/day/DaySection';
import { WorkoutDayHeader, StartWorkoutBar } from '../components/workout/day/WorkoutDayChrome';
import { ExercisePicker, type ExerciseCreateMeta } from '../components/workout/builder';
import { useStartWorkout } from '../hooks/useStartWorkout';
import { useOpenWorkoutSession } from '../hooks/useOpenWorkoutSession';
import { idOf } from '../utils/trainingProgramme';
import { useAppSelector } from '../store/hooks';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'WorkoutDay'>;

type RouteParams = {
  WorkoutDay: {
    workoutDayId: string;
  };
};

export const WorkoutDayScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RouteParams, 'WorkoutDay'>>();
  const { workoutDayId } = route.params;

  const { data, isLoading, error, refetch } = useGetWorkoutDayExercisesQuery(workoutDayId, {
    refetchOnMountOrArgChange: true,
  });
  const { start, isStarting, startError } = useStartWorkout();
  const isResuming = useOpenWorkoutSession(workoutDayId);
  const [updateTask] = useUpdateTaskMutation();
  const [createExercise] = useCreateExerciseMutation();
  const { data: templatesData, refetch: refetchTemplates } = useGetExercisesQuery();
  const exerciseTemplates = templatesData?.items || [];
  const userId = useAppSelector((state) => state.auth?.user?._id);
  const programmeId = idOf(data?.workoutDay.list);
  const { data: programme } = useGetListQuery(programmeId ?? '', { skip: !programmeId });
  const canEdit = programme ? canEditProgramme(programme.list, userId) : false;

  const [showPicker, setShowPicker] = useState(false);
  const [swapTarget, setSwapTarget] = useState<Task | null>(null);
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);

  const handleViewHistory = (exercise: Task) =>
    navigation.navigate('ExerciseHistory', { exerciseId: exercise._id, exerciseName: exercise.title });

  const handleRequestSwap = (exercise: Task) => {
    setSwapTarget(exercise);
    setShowPicker(true);
  };

  const closePicker = () => {
    setShowPicker(false);
    setSwapTarget(null);
  };

  useEffect(() => {
    if (startError) showDialog('Workout', startError);
  }, [startError]);

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading workout...
        </Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[styles.error, { backgroundColor: theme.roles.surface }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
          Failed to load workout details
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.xl,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textOnAccent }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const { workoutDay, exercises } = data;

  const allExercises = exercises.all || [...(exercises.warmup || []), ...(exercises.main || [])];
  const bySort = (list: Task[]) => [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const warmupExercises = bySort(allExercises.filter((e) => e.metadata?.workout?.type === 'warmup'));
  const cooldownExercises = bySort(allExercises.filter((e) => e.metadata?.workout?.type === 'cooldown'));
  const mainExercises = bySort(
    allExercises.filter(
      (e) =>
        !e.metadata?.workout?.type ||
        e.metadata?.workout?.type === 'main' ||
        e.metadata?.workout?.type === 'exercise'
    )
  );

  const totalExercises = allExercises.length;

  const handleSelectExercise = async (template: Task) => {
    setShowPicker(false);

    // Swap: replace the movement in place, preserving its prescription + slot.
    const target = swapTarget;
    if (!target) return;
    setSwapTarget(null);
    try {
      await updateTask({ id: target._id, data: buildSwappedExercisePayload(target, template) }).unwrap();
      refetch();
    } catch {
      showDialog('Error', 'Failed to swap exercise');
    }
  };

  const handleCreateExercise = async (name: string, meta?: ExerciseCreateMeta) => {
    setIsCreatingExercise(true);
    try {
      const result = await createExercise({
        title: name,
        muscleGroups: meta?.muscleGroups,
        equipment: meta?.equipment,
      }).unwrap();
      await refetchTemplates();
      await handleSelectExercise(result.item);
    } catch {
      showDialog('Error', 'Failed to create exercise');
    } finally {
      setIsCreatingExercise(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      <WorkoutDayHeader
        title={workoutDay.title}
        exerciseCount={totalExercises}
        onBack={() => navigation.goBack()}
        onEdit={canEdit ? () => navigation.navigate('WorkoutBuilder', { workoutDayId }) : undefined}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: 100 }}
      >
        {Boolean(workoutDay.description) && (
          <View
            style={{
              backgroundColor: theme.roles.bg,
              borderLeftWidth: 3,
              borderLeftColor: theme.roles.accent,
              padding: theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              marginBottom: theme.spacing.lg,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, lineHeight: 20 }}>
              {workoutDay.description}
            </Text>
          </View>
        )}

        {totalExercises === 0 && (
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, textAlign: 'center' }}>
            {canEdit ? 'No exercises yet. Tap Edit to build this session.' : 'No exercises yet.'}
          </Text>
        )}

        <DaySection
          title="Warmup"
          exercises={warmupExercises}
          onSwap={canEdit ? handleRequestSwap : undefined}
          onViewHistory={handleViewHistory}
        />

        <DaySection
          title="Main Workout"
          exercises={mainExercises}
          showTempo
          showRest
          showRPE
          onSwap={canEdit ? handleRequestSwap : undefined}
          onViewHistory={handleViewHistory}
        />

        <DaySection
          title="Cooldown"
          exercises={cooldownExercises}
          onSwap={canEdit ? handleRequestSwap : undefined}
          onViewHistory={handleViewHistory}
        />
      </ScrollView>

      <StartWorkoutBar onPress={() => start(workoutDayId, idOf(workoutDay.list) ?? undefined)} isStarting={isStarting} isResuming={isResuming} />

      <ExercisePicker
        visible={showPicker}
        exercises={exerciseTemplates}
        isCreating={isCreatingExercise}
        onSelect={handleSelectExercise}
        onCreateExercise={handleCreateExercise}
        onClose={closePicker}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    padding: 24,
  },
});
