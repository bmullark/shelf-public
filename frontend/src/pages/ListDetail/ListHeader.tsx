import { Plus, Settings } from 'lucide-react';
import { useResetShoppingListMutation, type List } from '@indy-kitty/shared';
import { BackLink, Button, IconButton } from '../../components/ui';
import { ListDescription } from '../../components/ListDescription';
import { ListTypeBadge } from '../../components/ListTypeBadge';
import styles from './ListDetail.module.css';

interface ListHeaderProps {
  list: List;
  /** "2 lists · 3 open tasks", or the item count. */
  summary: string;
  onSettings: () => void;
  onAdd: () => void;
}

/** Back, the list's name, type, summary, due date and description; settings and one + (like the event page). */
export const ListHeader = ({ list, summary, onSettings, onAdd }: ListHeaderProps) => {
  const [resetList, { isLoading: isResetting }] = useResetShoppingListMutation();
  return (
    <header className={styles.header}>
      <BackLink fallback="/lists" fallbackLabel="Lists" className={styles.backLink} />
      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{list.name}</h1>
          <div className={styles.summary}>
            <ListTypeBadge type={list.type} />
            <span>{summary}</span>
            {list.deadline && <span>· due {new Date(list.deadline).toLocaleDateString()}</span>}
          </div>
          <ListDescription description={list.description} />
        </div>
        <div className={styles.actions}>
          {list.type === 'shopping' && (
            <Button variant="secondary" size="sm" onClick={() => resetList(list._id).unwrap().catch(() => undefined)} loading={isResetting}>
              Reset list
            </Button>
          )}
          <IconButton label="List settings" variant="secondary" onClick={onSettings}>
            <Settings size={18} />
          </IconButton>
          <IconButton label={`Add to ${list.name}`} onClick={onAdd}>
            <Plus size={18} />
          </IconButton>
        </div>
      </div>
    </header>
  );
};
