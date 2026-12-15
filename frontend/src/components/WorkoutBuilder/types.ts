// Workout-builder model now lives in @indy-kitty/shared so the web and mobile
// builders stay in lockstep. Re-exported here to keep local imports stable.
export {
  SECTION_ORDER,
  SECTION_LABEL,
  type WorkoutType,
  type SectionType,
  type ExerciseDraft,
  type WorkoutSectionDraft,
  type WorkoutBuilderState,
  type WorkoutExercisePayload,
  type WorkoutListPayload,
  type WorkoutPayload,
} from '@indy-kitty/shared';
