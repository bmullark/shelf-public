import { useState } from 'react';
import type {
  ExerciseDraft,
  SectionType,
  WorkoutBuilderState,
  WorkoutSectionDraft,
  WorkoutType,
} from '@indy-kitty/shared';

const emptySections = (): WorkoutSectionDraft[] => [
  { type: 'warmup', exercises: [] },
  { type: 'main', exercises: [] },
  { type: 'cooldown', exercises: [] },
];

interface ExerciseTemplateLike {
  _id: string;
  title: string;
}

/**
 * Holds all workout-builder draft state and the exercise-manipulation handlers,
 * so both the create screen and (Phase 2) the edit flows can drive the same UI.
 * Pass `initial` to seed an existing workout for editing.
 */
export function useWorkoutBuilder(initial?: Partial<WorkoutBuilderState>) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [workoutType, setWorkoutType] = useState<WorkoutType>(initial?.workoutType ?? 'standard');
  const [circuitRounds, setCircuitRounds] = useState(initial?.circuitRounds ?? 3);
  const [restBetweenRounds, setRestBetweenRounds] = useState(initial?.restBetweenRounds ?? 60);
  const [sections, setSections] = useState<WorkoutSectionDraft[]>(initial?.sections ?? emptySections());
  // null = save as a new workout List (individual plan); a List id appends the
  // plan as another day of that existing programme.
  const [targetProgrammeListId, setTargetProgrammeListId] = useState<string | null>(
    initial?.targetProgrammeListId ?? null
  );

  const addExercise = (sectionType: SectionType, template: ExerciseTemplateLike): ExerciseDraft => {
    const newExercise: ExerciseDraft = {
      id: `${Date.now()}-${Math.random()}`,
      exerciseTemplateId: template._id,
      exerciseName: template.title,
      sets: 3,
      reps: '10',
      rest: sectionType === 'warmup' ? 30 : 90,
      rpe: 7,
      isSuperset: false,
      duration: workoutType === 'circuit' ? 45 : undefined,
    };
    setSections((prev) =>
      prev.map((section) =>
        section.type === sectionType
          ? { ...section, exercises: [...section.exercises, newExercise] }
          : section
      )
    );
    return newExercise;
  };

  const removeExercise = (sectionType: SectionType, exerciseId: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section.type === sectionType
          ? { ...section, exercises: section.exercises.filter((e) => e.id !== exerciseId) }
          : section
      )
    );
  };

  /** Replaces a section's exercises with a reordered copy (drag-to-reorder in the builder). */
  const reorderExercises = (sectionType: SectionType, newExercises: ExerciseDraft[]) => {
    setSections((prev) =>
      prev.map((section) =>
        section.type === sectionType ? { ...section, exercises: newExercises } : section
      )
    );
  };

  const updateExercise = (updated: ExerciseDraft) => {
    setSections((prev) =>
      prev.map((section) => ({
        ...section,
        exercises: section.exercises.map((e) => (e.id === updated.id ? updated : e)),
      }))
    );
  };

  /**
   * Toggles an exercise's superset membership by chaining it with the row
   * directly above: linking joins that exercise into the previous one's
   * superset (creating a real 2+-member group), and toggling a member off
   * removes it — dissolving the group if only one member would remain. This is
   * what lets a user actually *build* a superset from consecutive exercises.
   */
  const toggleSuperset = (sectionType: SectionType, exerciseId: string) => {
    setSections((prev) =>
      prev.map((section) => {
        if (section.type !== sectionType) return section;
        const exercises = [...section.exercises];
        const idx = exercises.findIndex((e) => e.id === exerciseId);
        if (idx === -1) return section;
        const target = exercises[idx];

        if (target.isSuperset) {
          const group = target.supersetGroup;
          exercises[idx] = { ...target, isSuperset: false, supersetGroup: undefined };
          // If the group is left with a single member, dissolve it too.
          const remaining = exercises.filter((e) => e.supersetGroup === group);
          if (remaining.length === 1) {
            const j = exercises.findIndex((e) => e.supersetGroup === group);
            exercises[j] = { ...exercises[j], isSuperset: false, supersetGroup: undefined };
          }
          return { ...section, exercises };
        }

        // Link into the exercise directly above (nothing to link for the first row).
        if (idx === 0) return section;
        const prev = exercises[idx - 1];
        if (prev.isSuperset && prev.supersetGroup !== undefined) {
          exercises[idx] = { ...target, isSuperset: true, supersetGroup: prev.supersetGroup };
        } else {
          const maxGroup = Math.max(
            0,
            ...exercises.filter((e) => e.supersetGroup !== undefined).map((e) => e.supersetGroup!)
          );
          const group = maxGroup + 1;
          exercises[idx - 1] = { ...prev, isSuperset: true, supersetGroup: group };
          exercises[idx] = { ...target, isSuperset: true, supersetGroup: group };
        }
        return { ...section, exercises };
      })
    );
  };

  const totalExercises = sections.reduce((sum, section) => sum + section.exercises.length, 0);

  const getState = (): WorkoutBuilderState => ({
    name,
    description,
    workoutType,
    circuitRounds,
    restBetweenRounds,
    sections,
    targetProgrammeListId,
  });

  return {
    // state
    name,
    description,
    workoutType,
    circuitRounds,
    restBetweenRounds,
    sections,
    totalExercises,
    targetProgrammeListId,
    // setters
    setName,
    setDescription,
    setWorkoutType,
    setCircuitRounds,
    setRestBetweenRounds,
    setTargetProgrammeListId,
    // exercise handlers
    addExercise,
    removeExercise,
    reorderExercises,
    updateExercise,
    toggleSuperset,
    // derived
    getState,
  };
}
