import { exerciseEquipment, exerciseMuscleGroups } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { ModalShell } from '../../WorkoutBuilder/ModalShell';
import { uiStyles as ui } from '../../ui';
import { videoEmbedUrl } from './videoEmbed';
import styles from './ExerciseBank.module.css';

interface ExerciseDetailModalProps {
  exercise: Task;
  onClose: () => void;
}

export const ExerciseDetailModal = ({ exercise, onClose }: ExerciseDetailModalProps) => {
  const videoUrl: string | undefined = exercise.metadata?.workout?.videoUrl;
  const embed = videoEmbedUrl(videoUrl);
  const equipment = exerciseEquipment(exercise);
  const description = exercise.description?.replace(/\s*Equipment:[^.]+\.\s*$/i, '').trim();

  return (
    <ModalShell title={exercise.title} onClose={onClose}>
      <div className={styles.detail}>
        {embed && (
          <div className={styles.video}>
            <iframe src={embed} title={`${exercise.title} video`} allow="encrypted-media; fullscreen" allowFullScreen />
          </div>
        )}
        {videoUrl && !embed && (
          <a className={ui.linkButton} href={videoUrl} target="_blank" rel="noreferrer">
            Open video
          </a>
        )}
        {description && <p>{description}</p>}
        <dl className={styles.facts}>
          <dt>Muscle groups</dt>
          <dd>{exerciseMuscleGroups(exercise).join(', ') || '—'}</dd>
          <dt>Equipment</dt>
          <dd>{equipment ?? '—'}</dd>
        </dl>
      </div>
    </ModalShell>
  );
};
