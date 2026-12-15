import { Link } from 'react-router-dom';
import { Card, Chip, uiStyles } from '../../components/ui';
import type { GroupSummary } from './overviewModel';
import styles from './Overview.module.css';

interface GroupsPanelProps {
  groups: GroupSummary[];
  selected: string | null;
  onSelect: (groupId: string | null) => void;
}

/** One row per group: people, shared lists, open tasks. Click to open the group's page. */
export const GroupsPanel = ({ groups }: Pick<GroupsPanelProps, 'groups'>) => (
  <Card title="Groups">
    {groups.length === 0 ? (
      <p className={uiStyles.muted}>No groups yet. Groups gather the people you share lists with.</p>
    ) : (
      <ul className={styles.rows}>
        {groups.map(({ group, lists, openTasks }) => (
          <li key={group._id}>
            <Link className={styles.row} to={`/groups/${group._id}`}>
              <span className={styles.rowTop}>
                <span className={styles.rowName}>{group.name}</span>
                <span className={styles.rowMeta}>{group.users.length} people</span>
              </span>
              <span className={styles.rowMeta}>
                {lists.length} shared lists · {openTasks} open
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </Card>
);

/** Header chips: everything, or one group's lists only. */
export const GroupFilter = ({ groups, selected, onSelect }: GroupsPanelProps) =>
  groups.length === 0 ? null : (
    <div className={styles.filter} role="group" aria-label="Show">
      <Chip selected={selected === null} onClick={() => onSelect(null)}>
        Everything
      </Chip>
      {groups.map(({ group }) => (
        <Chip key={group._id} selected={selected === group._id} onClick={() => onSelect(group._id)}>
          {group.name}
        </Chip>
      ))}
    </div>
  );
