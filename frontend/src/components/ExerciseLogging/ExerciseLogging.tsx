import { useState, useEffect } from 'react';
import type { Task, ExerciseLog } from '@indy-kitty/shared';
import {
  lastSessionLog,
  useLogExerciseSetMutation,
  useUpdateExerciseLogMutation,
  useGetExerciseHistoryQuery,
} from '@indy-kitty/shared';
import { buttonClass, cx, alertDialog, confirmDialog } from '../ui';
import { SetHistoryTable } from './SetHistoryTable';
import styles from './ExerciseLogging.module.css';

interface ExerciseLoggingProps {
  exerciseLog: ExerciseLog | null;
  exercise: Task;
  onSetComplete?: () => void;
  onExerciseComplete?: () => void;
  onRefresh?: () => void;
}

export const ExerciseLogging = ({
  exerciseLog,
  exercise,
  onSetComplete,
  onExerciseComplete,
  onRefresh,
}: ExerciseLoggingProps) => {
  const [logSet] = useLogExerciseSetMutation();
  const [updateLog] = useUpdateExerciseLogMutation();
  // Two logs: once a set is logged, the newest is this session's own.
  const { data: historyData } = useGetExerciseHistoryQuery({ exerciseId: exercise._id, limit: 2 });

  const [currentSet, setCurrentSet] = useState(1);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [rpe, setRpe] = useState('');

  const workout = exercise.metadata?.workout;
  const totalSets = parseInt(workout?.sets || '1');
  const targetReps = workout?.reps || '';
  const targetRPE = workout?.rpe || '';
  const completedSets = exerciseLog?.sets.filter(s => s.completed).length || 0;
  const lastHistory = lastSessionLog(historyData?.history, exerciseLog?.workoutSession ?? '');
  const doneSets = exerciseLog?.sets.filter((s) => s.completed) ?? [];

  useEffect(() => {
    // Auto-fill from last workout if available
    if (lastHistory && lastHistory.sets.length > 0 && !weight && !reps) {
      const lastSet = lastHistory.sets[currentSet - 1] || lastHistory.sets[0];
      if (lastSet) {
        setWeight(lastSet.weight?.toString() || '');
        setReps(lastSet.reps?.toString() || '');
        setRpe(lastSet.rpe?.toString() || '');
      }
    }
    // Only re-run when the source data or set changes; weight/reps are guards, not triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastHistory, currentSet]);

  const handleLogSet = async () => {
    if (!exerciseLog || !weight || !reps) {
      alertDialog('Enter weight and reps');
      return;
    }

    try {
      await logSet({
        logId: exerciseLog._id,
        data: {
          setNumber: currentSet,
          weight: parseFloat(weight),
          reps: parseInt(reps),
          rpe: rpe ? parseInt(rpe) : undefined,
        },
      }).unwrap();

      onRefresh?.();
      onSetComplete?.();

      // Move to next set or complete exercise
      if (currentSet < totalSets) {
        setCurrentSet(currentSet + 1);
        setWeight('');
        setReps('');
        setRpe('');
      } else {
        // All sets complete
        await updateLog({
          logId: exerciseLog._id,
          data: { completed: true },
        }).unwrap();
        onExerciseComplete?.();
      }
    } catch (err) {
      console.error('Failed to log set:', err);
      alertDialog('Couldn’t log the set', 'Please try again.');
    }
  };

  const handleSkipExercise = async () => {
    if (!exerciseLog) return;

    if (!(await confirmDialog({ title: 'Skip this exercise?', confirmLabel: 'Skip' }))) {
      return;
    }

    try {
      await updateLog({
        logId: exerciseLog._id,
        data: { skipped: true },
      }).unwrap();
      onExerciseComplete?.();
    } catch (err) {
      console.error('Failed to skip exercise:', err);
    }
  };

  const handleEditSet = async (setNumber: number) => {
    const set = exerciseLog?.sets.find(s => s.setNumber === setNumber);
    if (set) {
      setCurrentSet(setNumber);
      setWeight(set.weight?.toString() || '');
      setReps(set.reps?.toString() || '');
      setRpe(set.rpe?.toString() || '');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Log Sets</h3>
      </div>

      {/* Progress */}
      <div className={styles.progress}>
        <div className={styles.progressText}>
          Set {completedSets} / {totalSets} completed
        </div>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${(completedSets / totalSets) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* This session's sets, then last session's, kept on screen to compare set by set */}
      <SetHistoryTable title="This session" rows={doneSets} onEdit={handleEditSet} />
      {lastHistory && <SetHistoryTable title="Last session" rows={lastHistory.sets} highlightSet={exerciseLog?.completed ? undefined : currentSet} />}

      {/* Input Form */}
      {!exerciseLog?.completed && (
        <div className={styles.form}>
          <div className={styles.setLabel}>
            Set {currentSet} / {totalSets}
            {targetReps && <span className={styles.target}>Target: {targetReps} reps</span>}
          </div>

          <div className={styles.inputs}>
            <div className={styles.inputGroup}>
              <label className={styles.label}>Weight (kg)</label>
              <input
                type="number"
                step="0.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className={styles.input}
                placeholder="0"
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>Reps</label>
              <input
                type="number"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                className={styles.input}
                placeholder="0"
              />
            </div>

            <div className={styles.inputGroup}>
              <label className={styles.label}>
                RPE (1-10)
                {targetRPE && <span className={styles.target}>Target: {targetRPE}</span>}
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={rpe}
                onChange={(e) => setRpe(e.target.value)}
                className={styles.input}
                placeholder="Optional"
              />
            </div>
          </div>

          <div className={styles.actions}>
            <button
              className={cx(buttonClass({ variant: 'primary' }), styles.logButton)}
              onClick={handleLogSet}
              disabled={!weight || !reps}
            >
              {currentSet === totalSets ? 'Complete Exercise' : `Log Set ${currentSet}`}
            </button>
            <button className={cx(buttonClass({ variant: 'ghost' }), styles.skipButton)} onClick={handleSkipExercise}>
              Skip Exercise
            </button>
          </div>
        </div>
      )}

      {exerciseLog?.completed && (
        <div className={styles.completed}>
          <div className={styles.completedIcon}>✓</div>
          <p>Exercise completed!</p>
        </div>
      )}
    </div>
  );
};
