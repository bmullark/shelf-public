import { useState } from 'react';
import type { Task } from '@indy-kitty/shared';
import styles from './ExerciseCard.module.css';

interface ExerciseCardProps {
  exercise: Task;
  onLogSet?: (exerciseId: string, setNumber: number, weight: number, reps: number, rpe?: number) => void;
  showTempo?: boolean;
  showRest?: boolean;
  showRPE?: boolean;
  isActive?: boolean;
}

export const ExerciseCard = ({
  exercise,
  showTempo = true,
  showRest = true,
  showRPE = true,
  isActive = false,
}: ExerciseCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const workout = exercise.metadata?.workout;

  if (!workout) return null;
  const restValue = workout.restSeconds ?? workout.rest;
  const rest = restValue === undefined || restValue === '' ? null : /^\d+$/.test(String(restValue)) ? `${restValue}s` : String(restValue);

  const formatTempo = (tempo?: string) => {
    if (!tempo || tempo === 'X') return 'Explosive (X)';
    if (tempo.length === 4) {
      return `${tempo[0]}-${tempo[1]}-${tempo[2]}-${tempo[3]}`;
    }
    return tempo;
  };

  const getTempoDescription = () => {
    const breakdown = workout.tempoBreakdown;
    if (!breakdown) return null;

    return (
      <div className={styles.tempoBreakdown}>
        <div className={styles.tempoPhase}>
          <span className={styles.tempoLabel}>Down:</span>
          <span className={styles.tempoValue}>{breakdown.eccentric}s</span>
        </div>
        <div className={styles.tempoPhase}>
          <span className={styles.tempoLabel}>Pause (bottom):</span>
          <span className={styles.tempoValue}>{breakdown.bottomPause}s</span>
        </div>
        <div className={styles.tempoPhase}>
          <span className={styles.tempoLabel}>Up:</span>
          <span className={styles.tempoValue}>{breakdown.concentric}s</span>
        </div>
        <div className={styles.tempoPhase}>
          <span className={styles.tempoLabel}>Pause (top):</span>
          <span className={styles.tempoValue}>{breakdown.topPause}s</span>
        </div>
      </div>
    );
  };

  return (
    <div className={`${styles.exerciseCard} ${isActive ? styles.active : ''}`}>
      <div className={styles.header} onClick={() => setIsExpanded(!isExpanded)}>
        <div className={styles.headerLeft}>
          {workout.exerciseId && (
            <span className={styles.exerciseId}>{workout.exerciseId}</span>
          )}
          <h3 className={styles.exerciseName}>{exercise.title}</h3>
        </div>
        <button className={styles.expandButton} aria-label={isExpanded ? 'Collapse' : 'Expand'}>
          {isExpanded ? '▼' : '▶'}
        </button>
      </div>

      <div className={styles.parameters}>
        <div className={styles.parameter}>
          <span className={styles.paramLabel}>Sets:</span>
          <span className={styles.paramValue}>{workout.sets}</span>
        </div>
        <div className={styles.parameter}>
          <span className={styles.paramLabel}>Reps:</span>
          <span className={styles.paramValue}>{workout.reps}</span>
        </div>
        {showTempo && workout.tempo && (
          <div className={styles.parameter}>
            <span className={styles.paramLabel}>Tempo:</span>
            <span className={styles.paramValue}>{formatTempo(workout.tempo)}</span>
          </div>
        )}
        {showRest && rest && (
          <div className={styles.parameter}>
            <span className={styles.paramLabel}>Rest:</span>
            <span className={styles.paramValue}>{rest}</span>
          </div>
        )}
        {showRPE && workout.rpe && (
          <div className={styles.parameter}>
            <span className={styles.paramLabel}>RPE:</span>
            <span className={styles.paramValue}>{workout.rpe}</span>
          </div>
        )}
      </div>

      {isExpanded && (
        <div className={styles.details}>
          {showTempo && workout.tempoBreakdown && (
            <div className={styles.detailSection}>
              <h4 className={styles.detailTitle}>Tempo Breakdown</h4>
              {getTempoDescription()}
            </div>
          )}

          {workout.notes && workout.notes.length > 0 && (
            <div className={styles.detailSection}>
              <h4 className={styles.detailTitle}>Instructions</h4>
              <ul className={styles.notesList}>
                {workout.notes.map((note: string, index: number) => (
                  <li key={index} className={styles.note}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {exercise.description && (
            <div className={styles.detailSection}>
              <h4 className={styles.detailTitle}>Description</h4>
              <p className={styles.description}>{exercise.description}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
