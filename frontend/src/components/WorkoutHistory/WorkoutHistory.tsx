import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGetWorkoutSessionsQuery } from '@indy-kitty/shared';
import type { WorkoutSession } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './WorkoutHistory.module.css';

export const WorkoutHistory = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'completed' | 'abandoned'>('all');
  const { data, isLoading, error } = useGetWorkoutSessionsQuery({});

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Loading workout history...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>Failed to load workout history</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const sessions = data?.sessions || [];
  const filteredSessions = sessions.filter((session) => {
    if (filter === 'all') return true;
    return session.status === filter;
  });

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '--';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return styles.statusCompleted;
      case 'abandoned':
        return styles.statusAbandoned;
      case 'in_progress':
        return styles.statusInProgress;
      default:
        return '';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'abandoned':
        return 'Abandoned';
      case 'in_progress':
        return 'In Progress';
      default:
        return status;
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Workout History</h1>
        <p className={styles.subtitle}>
          {filteredSessions.length} {filteredSessions.length === 1 ? 'workout' : 'workouts'}
        </p>
      </header>

      {/* Filters */}
      <div className={styles.filters}>
        <button
          className={`${styles.filterButton} ${filter === 'all' ? styles.filterActive : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          className={`${styles.filterButton} ${filter === 'completed' ? styles.filterActive : ''}`}
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
        <button
          className={`${styles.filterButton} ${filter === 'abandoned' ? styles.filterActive : ''}`}
          onClick={() => setFilter('abandoned')}
        >
          Abandoned
        </button>
      </div>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <div className={styles.empty}>
          <h2>No Workouts Found</h2>
          <p>
            {filter === 'all'
              ? "You haven't completed any workouts yet."
              : `No ${filter} workouts found.`}
          </p>
          <button className={cx(buttonClass({ variant: 'primary' }), styles.startButton)} onClick={() => navigate('/workouts')}>
            Browse Workouts
          </button>
        </div>
      ) : (
        <div className={styles.sessionList}>
          {filteredSessions.map((session) => (
            <SessionCard
              key={session._id}
              session={session}
              onClick={() => navigate(`/workouts/session/${session._id}`)}
              formatDate={formatDate}
              formatDuration={formatDuration}
              getStatusColor={getStatusColor}
              getStatusLabel={getStatusLabel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface SessionCardProps {
  session: WorkoutSession;
  onClick: () => void;
  formatDate: (date: string | Date) => string;
  formatDuration: (minutes?: number) => string;
  getStatusColor: (status: string) => string;
  getStatusLabel: (status: string) => string;
}

const SessionCard = ({
  session,
  onClick,
  formatDate,
  formatDuration,
  getStatusColor,
  getStatusLabel,
}: SessionCardProps) => {
  const completionPercentage =
    session.totalExercises > 0
      ? Math.round((session.completedExercises / session.totalExercises) * 100)
      : 0;

  return (
    <div className={styles.sessionCard} onClick={onClick}>
      <div className={styles.sessionHeader}>
        <div className={styles.sessionDate}>{formatDate(session.startTime)}</div>
        <div className={`${styles.statusBadge} ${getStatusColor(session.status)}`}>
          {getStatusLabel(session.status)}
        </div>
      </div>

      <div className={styles.sessionBody}>
        <div className={styles.sessionStats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Duration</span>
            <span className={styles.statValue}>{formatDuration(session.duration)}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Exercises</span>
            <span className={styles.statValue}>
              {session.completedExercises} / {session.totalExercises}
            </span>
          </div>
          {session.overallRPE && (
            <div className={styles.stat}>
              <span className={styles.statLabel}>RPE</span>
              <span className={styles.statValue}>{session.overallRPE}</span>
            </div>
          )}
        </div>

        {session.status === 'completed' && (
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${completionPercentage}%` }}
            ></div>
          </div>
        )}

        {session.personalRecords && session.personalRecords.length > 0 && (
          <div className={styles.achievements}>
            <span className={styles.achievementBadge}>
              🏆 {session.personalRecords.length} PR{session.personalRecords.length > 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {session.notes && (
        <div className={styles.sessionNotes}>
          <p>{session.notes}</p>
        </div>
      )}
    </div>
  );
};
