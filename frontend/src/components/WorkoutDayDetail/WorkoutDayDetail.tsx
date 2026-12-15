import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGetWorkoutDayExercisesQuery, useStartWorkoutSessionMutation } from '@indy-kitty/shared';
import { ExerciseCard } from '../ExerciseCard/ExerciseCard';
import { BackLink, buttonClass, cx, alertDialog } from '../ui';
import styles from './WorkoutDayDetail.module.css';

export const WorkoutDayDetail = () => {
  const { workoutDayId } = useParams<{ workoutDayId: string }>();
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetWorkoutDayExercisesQuery(workoutDayId!);
  const [startWorkout, { isLoading: isStarting }] = useStartWorkoutSessionMutation();
  const [showAllExercises, setShowAllExercises] = useState(false);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading workout...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.error}>
        <p>Failed to load workout details</p>
        <button onClick={() => navigate(-1)}>Go Back</button>
      </div>
    );
  }

  const { workoutDay, exercises } = data;
  const hasWarmup = exercises.warmup && exercises.warmup.length > 0;
  const totalExercises = (exercises.warmup?.length || 0) + (exercises.main?.length || 0);
  const displayedExercises = showAllExercises ? exercises.main : exercises.main?.slice(0, 3);

  const handleStartWorkout = async () => {
    try {
      const result = await startWorkout({
        workoutDayId: workoutDayId!,
        phaseId: workoutDay.list,
        deviceType: 'web',
      }).unwrap();

      navigate(`/workouts/active/${result.session._id}`);
    } catch (err) {
      console.error('Failed to start workout:', err);
      alertDialog('Couldn’t start the workout', 'Please try again.');
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <BackLink fallback="/workouts" fallbackLabel="Workouts" />
        <h1 className={styles.title}>{workoutDay.title}</h1>
        <div className={styles.metadata}>
          <span className={styles.metaBadge}>
            {totalExercises} {totalExercises === 1 ? 'Exercise' : 'Exercises'}
          </span>
          {workoutDay.metadata?.workout?.phase && (
            <span className={styles.metaBadge}>
              {workoutDay.metadata.workout.phase}
            </span>
          )}
        </div>
      </header>

      {workoutDay.description && (
        <div className={styles.description}>
          <p>{workoutDay.description}</p>
        </div>
      )}

      <div className={styles.content}>
        {/* Warmup Section */}
        {hasWarmup && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Warmup</h2>
              <span className={styles.sectionCount}>{exercises.warmup.length}</span>
            </div>
            <div className={styles.exerciseList}>
              {exercises.warmup.map((exercise) => (
                <ExerciseCard
                  key={exercise._id}
                  exercise={exercise}
                  showTempo={false}
                  showRest={false}
                  showRPE={false}
                />
              ))}
            </div>
          </section>
        )}

        {/* Main Exercises Section */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Main Workout</h2>
            <span className={styles.sectionCount}>{exercises.main?.length || 0}</span>
          </div>
          <div className={styles.exerciseList}>
            {displayedExercises?.map((exercise) => (
              <ExerciseCard
                key={exercise._id}
                exercise={exercise}
                showTempo={true}
                showRest={true}
                showRPE={true}
              />
            ))}
          </div>

          {!showAllExercises && exercises.main && exercises.main.length > 3 && (
            <button
              className={cx(buttonClass({ variant: 'ghost' }), styles.showMoreButton)}
              onClick={() => setShowAllExercises(true)}
            >
              Show {exercises.main.length - 3} more exercises
            </button>
          )}
        </section>
      </div>

      {/* Start Workout Button */}
      <div className={styles.footer}>
        <button
          className={cx(buttonClass({ variant: 'primary' }), styles.startButton)}
          onClick={handleStartWorkout}
          disabled={isStarting}
        >
          {isStarting ? (
            <>
              <div className={styles.buttonSpinner}></div>
              Starting...
            </>
          ) : (
            <>
              <span className={styles.startIcon}>▶</span>
              Start Workout
            </>
          )}
        </button>
      </div>
    </div>
  );
};
