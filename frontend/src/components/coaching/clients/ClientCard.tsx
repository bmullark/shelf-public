import { Link } from 'react-router-dom';
import type { TrainerClient } from '@indy-kitty/shared';
import { uiStyles as ui } from '../../ui';
import { clientStatusLabel, initials, relativeDay } from './format';
import styles from './Clients.module.css';

export const ClientCard = ({ client }: { client: TrainerClient }) => {
  const stats = client.stats;
  return (
    <Link to={`/clients/${client._id}`} className={styles.clientCard}>
      <div className={styles.identity}>
        <span className={styles.avatar} aria-hidden>
          {initials(client.name)}
        </span>
        <div>
          <h2 className={styles.name}>{client.name}</h2>
          <span className={ui.badge}>{clientStatusLabel(client)}</span>
        </div>
      </div>
      {stats?.currentProgramme && <p className={ui.muted}>Current: {stats.currentProgramme}</p>}
      <dl className={styles.facts}>
        <div>
          <dt>Last workout</dt>
          <dd>{relativeDay(stats?.lastSessionAt)}</dd>
        </div>
        <div>
          <dt>Last 30 days</dt>
          <dd>{stats?.sessionsLast30Days ?? 0} sessions</dd>
        </div>
        <div>
          <dt>Next appt.</dt>
          <dd>{relativeDay(stats?.nextAppointmentAt)}</dd>
        </div>
      </dl>
      {client.goals && <p className={ui.muted}>{client.goals}</p>}
    </Link>
  );
};
