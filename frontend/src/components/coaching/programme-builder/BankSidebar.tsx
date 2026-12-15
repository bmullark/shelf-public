import { useDraggable } from '@dnd-kit/core';
import { GripVertical, Plus } from 'lucide-react';
import { exerciseMuscleGroups } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { useExerciseBank, ExerciseFilters } from '../exercise-bank';
import { uiStyles as ui } from '../../ui';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { bankDragId, type DragData } from './dndIds';
import styles from './Builder.module.css';

const BankItem = ({ exercise }: { exercise: Task }) => {
  const { session, dispatch } = useProgrammeBuilder();
  const template = { _id: exercise._id, title: exercise.title, metadata: exercise.metadata };
  const data: DragData = { kind: 'bank', template };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: bankDragId(exercise._id), data });
  const mainCount = session.sections.find((s) => s.type === 'main')?.exercises.length ?? 0;

  return (
    <li ref={setNodeRef} className={`${styles.bankItem} ${isDragging ? styles.ghost : ''}`} {...attributes} {...listeners}>
      <GripVertical size={14} className={styles.grip} aria-hidden />
      <span className={styles.bankName}>
        {exercise.title}
        <span className={ui.muted}>{exerciseMuscleGroups(exercise).slice(0, 2).join(', ')}</span>
      </span>
      <button
        type="button"
        className={styles.iconButton}
        aria-label={`Add ${exercise.title} to main`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => dispatch({ type: 'insertExercise', template, to: { section: 'main', index: mainCount } })}
      >
        <Plus size={14} />
      </button>
    </li>
  );
};

export const BankSidebar = () => {
  const bank = useExerciseBank();
  return (
    <aside className={styles.sidebar} aria-label="Exercise bank">
      <h2 className={styles.paneTitle}>Exercise bank</h2>
      <p className={ui.muted}>Drag into a section, or press + to add to Main.</p>
      <ExerciseFilters bank={bank} compact />
      {bank.isLoading && <p className={ui.muted}>Loading…</p>}
      <ul className={styles.bankList}>
        {bank.results.map((exercise) => (
          <BankItem key={exercise._id} exercise={exercise} />
        ))}
      </ul>
    </aside>
  );
};
