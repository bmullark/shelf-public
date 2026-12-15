import { Link } from 'react-router-dom';
import { useSetClientProgrammeStatusMutation, type TrainerClientDetailResponse } from '@indy-kitty/shared';
import { uiStyles as ui } from '../../ui';
import { formatDateRange } from './format';
import styles from './Clients.module.css';

type Programme = TrainerClientDetailResponse['programmes'][number];

export const isPastProgramme = (p: Programme) => p.assignment?.status === 'past';

export const ProgrammeRow = ({ clientId, programme }: { clientId: string; programme: Programme }) => {
  const [setStatus, { isLoading }] = useSetClientProgrammeStatusMutation();
  const past = isPastProgramme(programme);
  const { assignedAt = null, endedAt = null } = programme.assignment ?? {};
  return (
    <li className={past ? styles.listItem : styles.currentProgramme}>
      <div>
        {!past && <span className={styles.currentLabel}>Current programme</span>}
        <div className={styles.itemTitle}>{programme.name}</div>
        <span className={ui.muted}>
          {past ? formatDateRange(assignedAt, endedAt) : `Since ${formatDateRange(assignedAt, null)}`}
        </span>
      </div>
      <div className={styles.itemActions}>
        <button
          type="button"
          className={ui.linkButton}
          disabled={isLoading}
          onClick={() => setStatus({ clientId, listId: programme._id, status: past ? 'current' : 'past' })}
        >
          {past ? 'Make current' : 'Mark finished'}
        </button>
        <Link className={ui.linkButton} to={`/programmes/${programme._id}`}>
          {past ? 'View' : 'Customise'}
        </Link>
      </div>
    </li>
  );
};
