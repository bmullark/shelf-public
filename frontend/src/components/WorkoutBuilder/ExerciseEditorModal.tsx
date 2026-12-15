import { useState } from 'react';
import type { ExerciseDraft, WorkoutType } from './types';
import { ModalShell } from './ModalShell';
import { TextField } from './fields/TextField';
import { NumberField } from './fields/NumberField';
import { Button } from './Button';
import styles from './ExerciseEditorModal.module.css';

interface ExerciseEditorModalProps {
  exercise: ExerciseDraft;
  workoutType: WorkoutType;
  onSave: (exercise: ExerciseDraft) => void;
  onClose: () => void;
}

export const ExerciseEditorModal = ({
  exercise,
  workoutType,
  onSave,
  onClose,
}: ExerciseEditorModalProps) => {
  const [sets, setSets] = useState(exercise.sets);
  const [reps, setReps] = useState(exercise.reps);
  const [rest, setRest] = useState(exercise.rest);
  const [rpe, setRpe] = useState(exercise.rpe);
  const [duration, setDuration] = useState(exercise.duration ?? 45);
  const [notes, setNotes] = useState(exercise.notes ?? '');

  const isCircuit = workoutType === 'circuit';

  const handleSave = () => {
    onSave({
      ...exercise,
      sets,
      reps,
      rest,
      rpe,
      duration: isCircuit ? duration : undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <ModalShell
      title="Edit Exercise"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth onClick={handleSave}>
            Save
          </Button>
        </>
      }
    >
      <p className={styles.exerciseName}>{exercise.exerciseName}</p>
      <div className={styles.grid}>
        {isCircuit ? (
          <NumberField label="Duration (seconds)" value={duration} onChange={setDuration} min={1} fallback={45} />
        ) : (
          <>
            <NumberField label="Sets" value={sets} onChange={setSets} min={1} fallback={3} />
            <TextField label="Reps (e.g. 10 or 8-12)" value={reps} onChange={setReps} />
          </>
        )}
        <NumberField label="Rest (seconds)" value={rest} onChange={setRest} min={0} fallback={60} />
        <NumberField label="RPE (1-10)" value={rpe} onChange={setRpe} min={1} fallback={7} />
      </div>
      <div className={styles.notes}>
        <TextField label="Notes" value={notes} onChange={setNotes} placeholder="Add notes…" optional multiline />
      </div>
    </ModalShell>
  );
};
