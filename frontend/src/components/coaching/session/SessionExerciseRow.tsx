import type { SessionExerciseBreakdown } from '@indy-kitty/shared';
import { uiStyles as ui } from '../../ui';
import { SetsTable } from './SetsTable';
import { prescriptionText } from './prescriptionText';
import styles from './Session.module.css';

const STATUS_LABEL = { done: null, skipped: 'Skipped', not_logged: 'Not logged' } as const;

export const SessionExerciseRow = ({ exercise: e }: { exercise: SessionExerciseBreakdown }) => {
  const status = STATUS_LABEL[e.status];
  const prescribed = prescriptionText(e);
  return (
    <li className={`${styles.exercise} ${e.status === 'done' ? '' : styles.exerciseMuted}`}>
      <span className={styles.label}>{e.label}</span>
      <div className={styles.exerciseBody}>
        <div className={styles.exerciseHead}>
          <span className={styles.exerciseName}>{e.name}</span>
          {status && <span className={ui.badge}>{status}</span>}
          {e.status === 'done' && e.volume > 0 && (
            <span className={styles.volume}>{e.volume.toLocaleString()} kg</span>
          )}
        </div>
        {e.prescribedName && <span className={ui.muted}>Swapped from {e.prescribedName}</span>}
        {prescribed && <span className={styles.prescribed}>Prescribed: {prescribed}</span>}
        {e.skipReason && <span className={ui.muted}>Reason: {e.skipReason}</span>}
        {e.sets.length > 0 && <SetsTable name={e.name} sets={e.sets} />}
        {e.notes && <p className={styles.notes}>“{e.notes}”</p>}
      </div>
    </li>
  );
};
