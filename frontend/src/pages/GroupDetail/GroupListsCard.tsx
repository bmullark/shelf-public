import { Link } from 'react-router-dom';
import { groupListsByCategory, type List } from '@indy-kitty/shared';
import { Card, uiStyles } from '../../components/ui';
import { ListDot } from '../../components/Shell/ListCategories';
import styles from './GroupDetail.module.css';

/** The lists shared with the group, by category. */
export const GroupListsCard = ({ lists }: { lists: List[] }) => (
  <Card title={`Shared lists · ${lists.length}`}>
    {lists.length === 0 ? (
      <p className={uiStyles.muted}>Nothing shared with this group yet. Share a list with it from the list’s settings.</p>
    ) : (
      groupListsByCategory(lists).map(({ type, label, lists: inCategory }) => (
        <div key={type} className={styles.section}>
          <h3 className={styles.sectionTitle}>{label}</h3>
          <ul className={styles.rows}>
            {inCategory.map((l) => (
              <li key={l._id} className={styles.row}>
                <Link to={`/lists/${l._id}`} className={styles.listLink}>
                  <ListDot color={l.color} />
                  <span className={styles.name}>{l.name}</span>
                </Link>
                <span className={styles.meta}>{l.incompleteCount ? `${l.incompleteCount} open` : 'all done'}</span>
              </li>
            ))}
          </ul>
        </div>
      ))
    )}
  </Card>
);
