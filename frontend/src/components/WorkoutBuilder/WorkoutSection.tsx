import { SECTION_LABEL, type WorkoutSectionDraft, type WorkoutType } from './types';
import { ExerciseRow } from './ExerciseRow';
import { AddExerciseButton } from './AddExerciseButton';
import styles from './WorkoutSection.module.css';

interface WorkoutSectionProps {
  section: WorkoutSectionDraft;
  workoutType: WorkoutType;
  onAddExercise: () => void;
  onEditExercise: (id: string) => void;
  onToggleSuperset: (id: string) => void;
  onRemoveExercise: (id: string) => void;
}

export const WorkoutSection = ({
  section,
  workoutType,
  onAddExercise,
  onEditExercise,
  onToggleSuperset,
  onRemoveExercise,
}: WorkoutSectionProps) => (
  <section className={styles.section}>
    <h3 className={styles.title}>
      {SECTION_LABEL[section.type]} ({section.exercises.length})
    </h3>

    {section.exercises.length > 0 && (
      <div className={styles.rows}>
        {section.exercises.map((exercise, index) => (
          <ExerciseRow
            key={exercise.id}
            exercise={exercise}
            workoutType={workoutType}
            canSuperset={index > 0}
            onEdit={() => onEditExercise(exercise.id)}
            onToggleSuperset={() => onToggleSuperset(exercise.id)}
            onRemove={() => onRemoveExercise(exercise.id)}
          />
        ))}
      </div>
    )}

    <AddExerciseButton onClick={onAddExercise} />
  </section>
);
