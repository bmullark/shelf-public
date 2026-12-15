import { Link } from 'react-router-dom';
import type { TrainerClient } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../../ui';
import { attentionGroups } from './attention';
import styles from './Clients.module.css';

/** "Needs attention": who to check in with today. Hidden when everyone is on track. */
export const AttentionStrip = ({ clients }: { clients: TrainerClient[] }) => {
  const groups = attentionGroups(clients);
  if (groups.length === 0) return <p className={ui.muted}>Everyone is on track.</p>;

  return (
    <Card title="Needs attention">
      <div className={styles.attention}>
        {groups.map((group) => (
          <div key={group.reason} className={styles.attentionGroup}>
            <span className={ui.badge}>
              {group.label} · {group.clients.length}
            </span>
            <span className={styles.attentionNames}>
              {group.clients.map((c) => (
                <Link key={c._id} to={`/clients/${c._id}`}>
                  {c.name}
                </Link>
              ))}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};
