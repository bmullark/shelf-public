import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Link2, Link2Off, Trash2, PlayCircle } from 'lucide-react';
import type { ExerciseDraft, SectionType } from '@indy-kitty/shared';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { prescriptionSummary } from './prescription';
import type { DragData, DropData } from './dndIds';
import styles from './Builder.module.css';

interface SortableExerciseRowProps {
  exercise: ExerciseDraft;
  section: SectionType;
  label: string;
  linkedToNext: boolean;
  isLast: boolean;
}

export const SortableExerciseRow = ({ exercise, section, label, linkedToNext, isLast }: SortableExerciseRowProps) => {
  const { state, dispatch } = useProgrammeBuilder();
  const data: DragData & DropData = { kind: 'row', section, name: exercise.exerciseName };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: exercise.id, data });
  const selected = state.selectedExerciseId === exercise.id;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${styles.row} ${selected ? styles.rowSelected : ''} ${exercise.isSuperset ? styles.rowSuperset : ''} ${
        isDragging ? styles.ghost : ''
      }`}
    >
      <button type="button" className={styles.handle} aria-label={`Reorder ${exercise.exerciseName}`} {...attributes} {...listeners}>
        <GripVertical size={16} />
      </button>
      <span className={styles.rowLabel}>{label}</span>
      <button type="button" className={styles.rowMain} onClick={() => dispatch({ type: 'select', id: exercise.id })}>
        <span className={styles.rowName}>
          {exercise.exerciseName}
          {exercise.carried?.videoUrl && <PlayCircle size={13} className={styles.videoIcon} aria-label="Has video" />}
        </span>
        <span className={styles.rowMeta}>{prescriptionSummary(exercise)}</span>
      </button>
      {!isLast && (
        <button
          type="button"
          className={`${styles.iconButton} ${linkedToNext ? styles.linkActive : ''}`}
          aria-pressed={linkedToNext}
          aria-label={linkedToNext ? 'Unlink superset with next' : 'Superset with next'}
          title={linkedToNext ? 'Unlink superset' : 'Superset with next'}
          onClick={() => dispatch({ type: 'toggleLinkNext', id: exercise.id })}
        >
          {linkedToNext ? <Link2Off size={15} /> : <Link2 size={15} />}
        </button>
      )}
      <button
        type="button"
        className={styles.iconButton}
        aria-label={`Remove ${exercise.exerciseName}`}
        onClick={() => dispatch({ type: 'removeExercise', id: exercise.id })}
      >
        <Trash2 size={15} />
      </button>
    </li>
  );
};
