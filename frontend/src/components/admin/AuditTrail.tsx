import type { AuditLogEntry } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../ui';
import { describeChanges } from './format';
import styles from './Admin.module.css';

/** Who changed what on this account, newest first. */
export const AuditTrail = ({ entries }: { entries: AuditLogEntry[] }) => (
  <Card title="Change history">
    {entries.length === 0 ? (
      <p className={ui.muted}>No admin changes yet.</p>
    ) : (
      <ul className={styles.audit}>
        {entries.map((entry) => (
          <li key={entry._id}>
            <span>{describeChanges(entry)}</span>
            <span className={ui.muted}>
              {entry.actor?.name ?? 'Unknown'} · {new Date(entry.createdAt).toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    )}
  </Card>
);
