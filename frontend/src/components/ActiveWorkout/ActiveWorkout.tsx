import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useGetWorkoutSessionQuery,
  useGetWorkoutDayExercisesQuery,
  useUpdateWorkoutSessionMutation,
  useGetOrCreateExerciseLogMutation,
  idOf,
} from '@indy-kitty/shared';
import type { ExerciseLog } from '@indy-kitty/shared';
import { ExerciseCard } from '../ExerciseCard/ExerciseCard';
import { RestTimer } from '../RestTimer/RestTimer';
import { ExerciseLogging } from '../ExerciseLogging/ExerciseLogging';
import { buttonClass, cx, alertDialog, confirmDialog, BackLink } from '../ui';
import styles from './ActiveWorkout.module.css';

export const ActiveWorkout = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const { data: sessionData, isLoading: sessionLoading } = useGetWorkoutSessionQuery(sessionId!);
  const { data: exercisesData, isLoading: exercisesLoading } = useGetWorkoutDayExercisesQuery(
    idOf(sessionData?.session.workoutDay) ?? '',
    { skip: !idOf(sessionData?.session.workoutDay) }
  );

  const [updateSession] = useUpdateWorkoutSessionMutation();
  const [getOrCreateLog] = useGetOrCreateExerciseLogMutation();

  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [currentExerciseLog, setCurrentExerciseLog] = useState<ExerciseLog | null>(null);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  const isLoading = sessionLoading || exercisesLoading;
  const session = sessionData?.session;
  const exercises = exercisesData?.exercises;
  const allExercises = exercises ? [...(exercises.warmup || []), ...(exercises.main || [])] : [];
  const currentExercise = allExercises[currentExerciseIndex];

  useEffect(() => {
    if (currentExercise) {
      loadExerciseLog();
    }
    // Intentionally keyed on the exercise id only — reload the log when the exercise changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentExercise?._id]);

  const loadExerciseLog = async () => {
    if (!currentExercise || !sessionId) return;

    try {
      const result = await getOrCreateLog({
        sessionId: sessionId,
        exerciseId: currentExercise._id,
      }).unwrap();
      setCurrentExerciseLog(result.log);
    } catch (err) {
      console.error('Failed to load exercise log:', err);
    }
  };

  const handleNextExercise = () => {
    if (currentExerciseIndex < allExercises.length - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
      setShowRestTimer(false);
    } else {
      setShowCompleteModal(true);
    }
  };

  const handlePreviousExercise = () => {
    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex(currentExerciseIndex - 1);
      setShowRestTimer(false);
    }
  };

  const handleSetComplete = () => {
    const restSeconds = currentExercise?.metadata?.workout?.restSeconds;
    if (restSeconds && restSeconds > 0) {
      setShowRestTimer(true);
    }
  };

  const handleRestComplete = () => {
    setShowRestTimer(false);
  };

  const handleCompleteWorkout = async () => {
    try {
      await updateSession({
        sessionId: sessionId!,
        data: {
          status: 'completed',
          endTime: new Date().toISOString(),
        },
      }).unwrap();

      navigate(`/workouts/session/${sessionId}`);
    } catch (err) {
      console.error('Failed to complete workout:', err);
      alertDialog('Couldn’t complete the workout', 'Please try again.');
    }
  };

  const handleAbandonWorkout = async () => {
    if (!(await confirmDialog({ title: 'Abandon this workout?', confirmLabel: 'Abandon', destructive: true }))) {
      return;
    }

    try {
      await updateSession({
        sessionId: sessionId!,
        data: {
          status: 'abandoned',
          endTime: new Date().toISOString(),
        },
      }).unwrap();

      navigate('/workouts');
    } catch (err) {
      console.error('Failed to abandon workout:', err);
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading workout...</p>
      </div>
    );
  }

  if (!session || !currentExercise) {
    return (
      <div className={styles.error}>
        <p>Workout not found</p>
        <BackLink fallback="/workouts" fallbackLabel="Workouts" />
      </div>
    );
  }

  const progress = ((currentExerciseIndex + 1) / allExercises.length) * 100;

  return (
    <div className={styles.container}>
      {/* Header with progress */}
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <button className={cx(buttonClass({ variant: 'danger' }), styles.abandonButton)} onClick={handleAbandonWorkout}>
            ✕ Abandon
          </button>
          <div className={styles.exerciseCounter}>
            {currentExerciseIndex + 1} / {allExercises.length}
          </div>
        </div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }}></div>
        </div>
      </header>

      {/* Current Exercise Card */}
      <div className={styles.currentExercise}>
        <ExerciseCard
          exercise={currentExercise}
          isActive={true}
          showTempo={true}
          showRest={true}
          showRPE={true}
        />
      </div>

      {/* Rest Timer (conditional) */}
      {showRestTimer && currentExercise.metadata?.workout?.restSeconds && (
        <div className={styles.restTimerContainer}>
          <RestTimer
            initialSeconds={currentExercise.metadata.workout.restSeconds}
            onComplete={handleRestComplete}
            autoStart={true}
          />
        </div>
      )}

      {/* Exercise Logging Form */}
      <div className={styles.loggingContainer}>
        <ExerciseLogging
          exerciseLog={currentExerciseLog}
          exercise={currentExercise}
          onSetComplete={handleSetComplete}
          onExerciseComplete={handleNextExercise}
          onRefresh={loadExerciseLog}
        />
      </div>

      {/* Navigation */}
      <div className={styles.navigation}>
        <button
          className={styles.navButton}
          onClick={handlePreviousExercise}
          disabled={currentExerciseIndex === 0}
        >
          ← Previous
        </button>
        <button
          className={styles.navButton}
          onClick={handleNextExercise}
        >
          {currentExerciseIndex === allExercises.length - 1 ? 'Finish' : 'Next →'}
        </button>
      </div>

      {/* Complete Workout Modal */}
      {showCompleteModal && (
        <div className={styles.modal}>
          <div className={styles.modalContent}>
            <h2>Complete Workout?</h2>
            <p>Great job! You&apos;ve finished all exercises.</p>
            <div className={styles.modalButtons}>
              <button
                className={cx(buttonClass({ variant: 'secondary' }), styles.modalButtonSecondary)}
                onClick={() => setShowCompleteModal(false)}
              >
                Review
              </button>
              <button
                className={cx(buttonClass({ variant: 'primary' }), styles.modalButtonPrimary)}
                onClick={handleCompleteWorkout}
              >
                Complete Workout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
