import { useState } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import {
  useCreateExerciseMutation,
  useGetExercisesQuery,
  useGetOrCreateExerciseLogMutation,
  type Task,
} from '@indy-kitty/shared';
import type { ExerciseCreateMeta } from '../components/workout/builder';
import { useWorkoutPlayer } from '../components/workout/player/WorkoutPlayerContext';
import { getExerciseMetadata } from '../utils/workoutBlocks';

/** Session exercise swaps (kept in the player's draft), plus the swap / add-exercise pickers. */
export const useExerciseSubstitutions = () => {
  const { sessionId, state, dispatch, programmeBlockCount } = useWorkoutPlayer();
  const [getOrCreateLog] = useGetOrCreateExerciseLogMutation();
  const { data: templatesData, refetch: refetchTemplates } = useGetExercisesQuery();
  const [createExercise] = useCreateExerciseMutation();

  // The exercise the swap picker is targeting — the block's exercise for single
  // blocks, or a specific member for supersets.
  const [swapTarget, setSwapTarget] = useState<Task | null>(null);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);

  // Persist the swap onto this session's exercise log so it shows up in history
  // (for the athlete's "what did I do last time" and the PT's progress review).
  // Offline is fine — the queued sets carry the substitute id and attach it on drain.
  const persistSubstitution = async (exerciseId: string, substitutedExerciseId: string | null) => {
    try {
      await getOrCreateLog({ sessionId, exerciseId, substitutedExerciseId }).unwrap();
    } catch {
      // offline — substitution is replayed with the queued sets
    }
  };

  const swap = (template: Task) => {
    if (!swapTarget) return;
    const target = swapTarget;
    dispatch({ type: 'setSubstitution', exerciseId: target._id, exercise: template });
    setSwapTarget(null);
    persistSubstitution(target._id, template._id);
  };

  const revert = (target: Task) => {
    dispatch({ type: 'setSubstitution', exerciseId: target._id, exercise: null });
    persistSubstitution(target._id, null);
  };

  const addExercise = (template: Task) => {
    setShowAddExercise(false);
    dispatch({ type: 'addExercise', exercise: template, rows: getExerciseMetadata(template).sets, programmeBlockCount });
  };

  const createThen = (onCreated: (item: Task) => void) => async (name: string, meta?: ExerciseCreateMeta) => {
    setIsCreatingExercise(true);
    try {
      const result = await createExercise({
        title: name,
        muscleGroups: meta?.muscleGroups,
        equipment: meta?.equipment,
      }).unwrap();
      await refetchTemplates();
      onCreated(result.item);
    } catch {
      showDialog('Error', 'Failed to create exercise');
    } finally {
      setIsCreatingExercise(false);
    }
  };

  return {
    substitutions: state.substitutions,
    exerciseTemplates: templatesData?.items || [],
    isCreatingExercise,
    swapPicker: {
      visible: swapTarget !== null,
      open: setSwapTarget,
      close: () => setSwapTarget(null),
      select: swap,
      create: createThen(swap),
    },
    addPicker: {
      visible: showAddExercise,
      open: () => setShowAddExercise(true),
      close: () => setShowAddExercise(false),
      select: addExercise,
      create: createThen(addExercise),
    },
    revert,
  };
};
