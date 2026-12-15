import { useGetListsQuery } from '@indy-kitty/shared';
import { Link, useNavigate } from 'react-router-dom';
import { buttonClass, cx } from '../ui';
import styles from './WorkoutListView.module.css';

export const WorkoutListView = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetListsQuery({ type: 'workout' });

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading programmes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>Failed to load workouts</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const workoutPhases = data?.lists || [];

  if (workoutPhases.length === 0) {
    return (
      <div className={styles.empty}>
        <h2>No programmes yet</h2>
        <p>You haven&apos;t created any workout programmes yet.</p>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.buildButton)} onClick={() => navigate('/workouts/new')}>
          + Build a workout
        </button>
      </div>
    );
  }

  const getColorClass = (color: number) => {
    return `color${color}`;
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Programmes</h1>
          <p className={styles.subtitle}>Choose a programme to see its sessions</p>
        </div>
        <div className={styles.headerActions}>
          <Link to="/workouts/history" className={buttonClass({ variant: 'soft' })}>History</Link>
          <button className={cx(buttonClass({ variant: 'primary' }), styles.buildButton)} onClick={() => navigate('/workouts/new')}>
            + Build workout
          </button>
        </div>
      </header>

      <div className={styles.phaseGrid}>
        {workoutPhases.map((phase) => (
          <div
            key={phase._id}
            className={`${styles.phaseCard} ${styles[getColorClass(phase.color || 0)]}`}
            onClick={() => navigate(`/lists/${phase._id}`)}
          >
            <div className={styles.phaseHeader}>
              <h2 className={styles.phaseName}>{phase.name}</h2>
              <div className={styles.phaseIcon}>💪</div>
            </div>

            <div className={styles.phaseStats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Sessions</span>
                <span className={styles.statValue}>{phase.taskCount || 0}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Settings</span>
                <div className={styles.settings}>
                  {phase.settings?.workout?.showRestTimers && (
                    <span className={styles.badge} title="Rest timers enabled">⏱️</span>
                  )}
                  {phase.settings?.workout?.showTempo && (
                    <span className={styles.badge} title="Tempo displayed">🎵</span>
                  )}
                  {phase.settings?.workout?.showRPE && (
                    <span className={styles.badge} title="RPE tracking">📊</span>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.phaseFooter}>
              <span className={styles.viewButton}>View Workouts →</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
