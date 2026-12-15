import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGetListsQuery, useTogglePinListMutation, topLevelLists } from '@indy-kitty/shared';
import type { List } from '@indy-kitty/shared';
import { buttonClass, cx } from '../../components/ui';
import { EventInvitations } from './EventInvitations';
import { ListActionsModal } from '../../components/ListActions';
import { ListTypeBadge } from '../../components/ListTypeBadge';
import { NewListForm } from './NewListForm';
import styles from './Lists.module.css';

export const Lists = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useGetListsQuery();
  const [togglePin] = useTogglePinListMutation();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [acting, setActing] = useState<List | null>(null);

  // Only top-level lists: ones made inside or opened from another list live on that
  // list's page. Past events are archived by the API and show in Archive / the calendar.
  const lists = topLevelLists(data?.lists ?? []).filter((l) => l.type !== 'guests');

  const handleTogglePin = async (listId: string) => {
    try {
      await togglePin(listId).unwrap();
    } catch (err) {
      console.error('Failed to toggle pin:', err);
    }
  };

  if (isLoading) {
    return <div className={styles.loading}>Loading lists...</div>;
  }

  if (error) {
    return <div className={styles.error}>Error loading lists</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>My Lists</h1>
        <div className={styles.headerButtons}>
          <button
            className={cx(buttonClass({ variant: 'secondary' }), styles.templateButton)}
            onClick={() => navigate('/list-templates')}
          >
            Use Template
          </button>
          <Link to="/events/new" className={buttonClass({ variant: 'secondary' })}>
            + New event
          </Link>
          <button
            className={cx(buttonClass({ variant: 'primary' }), styles.createButton)}
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            {showCreateForm ? 'Cancel' : '+ New List'}
          </button>
        </div>
      </div>

      <EventInvitations lists={data?.lists ?? []} />

      {showCreateForm && <NewListForm lists={data?.lists ?? []} onDone={() => setShowCreateForm(false)} />}

      {lists.length === 0 ? (
        <div className={styles.empty}>
          <p>You don&apos;t have any lists yet.</p>
          <p>Create one to get started!</p>
        </div>
      ) : (
        <div className={styles.listGrid}>
          {lists.map((list) => (
            <div key={list._id} className={styles.listCard}>
              <Link to={`/lists/${list._id}`} className={styles.listLink}>
                <div className={styles.listHeader}>
                  <h3 className={styles.listName}>{list.name}</h3>
                  <ListTypeBadge type={list.type} />
                </div>
                <div className={styles.listMeta}>
                  <span>{list.members?.length || 1} member{(list.members?.length || 1) !== 1 ? 's' : ''}</span>
                  {list.isDefault && <span className={styles.defaultBadge}>Default</span>}
                </div>
              </Link>
              <button
                className={styles.pinButton}
                onClick={() => handleTogglePin(list._id)}
                title="Toggle pin to home"
              >
                pin
              </button>
              {list.type === 'event' && (
                <button className={styles.moreButton} onClick={() => setActing(list)} aria-label={`Archive or delete ${list.name}`}>
                  ⋯
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <ListActionsModal list={acting} onClose={() => setActing(null)} />
    </div>
  );
};

export default Lists;
