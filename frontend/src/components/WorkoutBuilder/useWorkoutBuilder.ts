import { useCallback, useState } from 'react';
import type {
  ExerciseDraft,
  SectionType,
  WorkoutSectionDraft,
  WorkoutType,
} from './types';

const emptySections = (): WorkoutSectionDraft[] => [
  { type: 'warmup', exercises: [] },
  { type: 'main', exercises: [] },
  { type: 'cooldown', exercises: [] },
];

const makeId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Owns the workout builder's form state and the exercise mutation helpers,
 * keeping the page component thin. Superset semantics: toggling links an
 * exercise with the one immediately before it in the section (they share a
 * `supersetGroup`); toggling off detaches it.
 */
export function useWorkoutBuilder() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workoutType, setWorkoutType] = useState<WorkoutType>('standard');
  const [circuitRounds, setCircuitRounds] = useState(3);
  const [restBetweenRounds, setRestBetweenRounds] = useState(60);
  const [sections, setSections] = useState<WorkoutSectionDraft[]>(emptySections);

  const mapSection = useCallback(
    (type: SectionType, fn: (exs: ExerciseDraft[]) => ExerciseDraft[]) => {
      setSections((prev) =>
        prev.map((s) => (s.type === type ? { ...s, exercises: fn(s.exercises) } : s))
      );
    },
    []
  );

  const addExercise = useCallback(
    (type: SectionType, template: { _id: string; title: string }): ExerciseDraft => {
      const exercise: ExerciseDraft = {
        id: makeId(),
        exerciseTemplateId: template._id,
        exerciseName: template.title,
        sets: 3,
        reps: '10',
        rest: type === 'warmup' ? 30 : 90,
        rpe: 7,
        isSuperset: false,
        duration: workoutType === 'circuit' ? 45 : undefined,
      };
      mapSection(type, (exs) => [...exs, exercise]);
      return exercise;
    },
    [mapSection, workoutType]
  );

  const removeExercise = useCallback(
    (type: SectionType, id: string) =>
      mapSection(type, (exs) => exs.filter((e) => e.id !== id)),
    [mapSection]
  );

  const updateExercise = useCallback(
    (updated: ExerciseDraft) => {
      setSections((prev) =>
        prev.map((s) => ({
          ...s,
          exercises: s.exercises.map((e) => (e.id === updated.id ? updated : e)),
        }))
      );
    },
    []
  );

  const toggleSuperset = useCallback(
    (type: SectionType, id: string) => {
      mapSection(type, (exs) => {
        const index = exs.findIndex((e) => e.id === id);
        if (index <= 0) return exs; // first exercise can't link to a previous one
        const exercise = exs[index];
        if (exercise.isSuperset) {
          return exs.map((e) =>
            e.id === id ? { ...e, isSuperset: false, supersetGroup: undefined } : e
          );
        }
        const previous = exs[index - 1];
        const group =
          previous.supersetGroup ??
          Math.max(0, ...exs.map((e) => e.supersetGroup ?? 0)) + 1;
        return exs.map((e) => {
          if (e.id === id) return { ...e, isSuperset: true, supersetGroup: group };
          if (e.id === previous.id) {
            return { ...e, isSuperset: true, supersetGroup: group };
          }
          return e;
        });
      });
    },
    [mapSection]
  );

  return {
    name,
    setName,
    description,
    setDescription,
    workoutType,
    setWorkoutType,
    circuitRounds,
    setCircuitRounds,
    restBetweenRounds,
    setRestBetweenRounds,
    sections,
    addExercise,
    removeExercise,
    updateExercise,
    toggleSuperset,
  };
}
