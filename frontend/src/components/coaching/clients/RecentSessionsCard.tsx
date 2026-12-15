import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { ClientRecentSession } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../../ui';
import { formatDateTime, SESSION_STATUS } from './format';
import styles from './Clients.module.css';

interface RecentSessionsCardProps {
  clientId: string;
  sessions: ClientRecentSession[];
}

export const RecentSessionsCard = ({ clientId, sessions }: RecentSessionsCardProps) => (
  <Card title="Recent workouts">
    {sessions.length === 0 && <p className={ui.muted}>No workouts logged on your programmes yet.</p>}
    <ul className={styles.list}>
      {sessions.map((s) => (
        <li key={s._id} className={styles.listItem}>
          <Link to={`/clients/${clientId}/sessions/${s._id}`} className={styles.sessionLink}>
            <div>
              <div className={styles.itemTitle}>
                {s.sessionName ?? 'Session'} <span className={ui.muted}>· {s.programmeName}</span>
              </div>
              <span className={ui.muted}>
                {formatDateTime(s.startTime)}
                {s.duration ? ` · ${s.duration} min` : ''}
                {s.overallRPE ? ` · RPE ${s.overallRPE}` : ''}
              </span>
            </div>
            <span className={styles.itemActions}>
              <span className={ui.badge}>{SESSION_STATUS[s.status]}</span>
              <ChevronRight size={16} aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </Card>
);
