import { Link2, Pencil, Trash2 } from 'lucide-react';
import type { ExerciseDraft, WorkoutType } from './types';
import { SupersetBadge } from './SupersetBadge';
import styles from './ExerciseRow.module.css';

interface ExerciseRowProps {
  exercise: ExerciseDraft;
  workoutType: WorkoutType;
  canSuperset: boolean;
  onEdit: () => void;
  onToggleSuperset: () => void;
  onRemove: () => void;
}

export const ExerciseRow = ({
  exercise,
  workoutType,
  canSuperset,
  onEdit,
  onToggleSuperset,
  onRemove,
}: ExerciseRowProps) => (
  <div className={`${styles.row} ${exercise.isSuperset ? styles.superset : ''}`}>
    <div className={styles.info}>
      <div className={styles.nameLine}>
        {exercise.isSuperset && <SupersetBadge group={exercise.supersetGroup} />}
        <span className={styles.name}>{exercise.exerciseName}</span>
      </div>
      <div className={styles.details}>
        <span className={styles.detail}>
          {exercise.sets} sets × {exercise.reps} reps
        </span>
        <span className={styles.detail}>Rest: {exercise.rest}s</span>
        <span className={styles.detail}>RPE: {exercise.rpe}/10</span>
        {workoutType === 'circuit' && exercise.duration !== undefined && (
          <span className={styles.detail}>{exercise.duration}s</span>
        )}
      </div>
    </div>

    <div className={styles.actions}>
      <button
        type="button"
        className={`${styles.action} ${exercise.isSuperset ? styles.actionActive : ''}`}
        onClick={onToggleSuperset}
        disabled={!canSuperset && !exercise.isSuperset}
        title={canSuperset || exercise.isSuperset ? 'Superset with previous' : 'Add an exercise above to superset'}
        aria-label="Toggle superset"
      >
        <Link2 size={16} />
      </button>
      <button type="button" className={styles.action} onClick={onEdit} aria-label="Edit exercise">
        <Pencil size={16} />
      </button>
      <button
        type="button"
        className={`${styles.action} ${styles.remove}`}
        onClick={onRemove}
        aria-label="Remove exercise"
      >
        <Trash2 size={16} />
      </button>
    </div>
  </div>
);
