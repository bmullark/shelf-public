import { PlayCircle } from 'lucide-react';
import { exerciseEquipment, exerciseMuscleGroups } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { uiStyles as ui } from '../../ui';
import styles from './ExerciseBank.module.css';

interface ExerciseTileProps {
  exercise: Task;
  onOpen: (exercise: Task) => void;
}

export const ExerciseTile = ({ exercise, onOpen }: ExerciseTileProps) => {
  const muscles = exerciseMuscleGroups(exercise);
  const equipment = exerciseEquipment(exercise);
  const hasVideo = Boolean(exercise.metadata?.workout?.videoUrl);

  return (
    <button type="button" className={styles.tile} onClick={() => onOpen(exercise)}>
      <span className={styles.tileTitle}>
        {exercise.title}
        {hasVideo && <PlayCircle size={14} aria-label="Has video" className={styles.videoIcon} />}
      </span>
      <span className={styles.tileMeta}>
        {muscles.slice(0, 3).map((m) => (
          <span key={m} className={ui.badge}>
            {m}
          </span>
        ))}
        {equipment && <span className={ui.muted}>{equipment}</span>}
      </span>
    </button>
  );
};
