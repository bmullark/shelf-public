import { useState } from 'react';
import { Link } from 'react-router-dom';
import { eventWhenLabel, topLevelLists, useGetListsQuery, type List } from '@indy-kitty/shared';
import { ListActionsModal } from '../../components/ListActions';
import { Card, EmptyState, IconButton, LoadingState, PageHeader } from '../../components/ui';
import { ArchivedTasksCard } from './ArchivedTasksCard';
import styles from './Archive.module.css';

const archivedLabel = (iso?: string | null) =>
  iso ? `Archived ${new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Archived';

const detailOf = (list: List) => (list.type === 'event' ? eventWhenLabel(list) ?? archivedLabel(list.archivedAt) : archivedLabel(list.archivedAt));

/** Archived lists, past events and archived tasks: open one, restore it, or delete a list for good. */
export const Archive = () => {
  const { data, isLoading } = useGetListsQuery({ archived: true });
  const [acting, setActing] = useState<List | null>(null);
  const lists = topLevelLists(data?.lists ?? []);
  const events = lists.filter((l) => l.type === 'event');
  const others = lists.filter((l) => l.type !== 'event');

  const section = (title: string, rows: List[]) =>
    rows.length > 0 && (
      <Card title={title} flush>
        <ul className={styles.rows}>
          {rows.map((list) => (
            <li key={list._id} className={styles.row}>
              <Link to={`/lists/${list._id}`} className={styles.link}>
                <span className={styles.name}>{list.name}</span>
                <span className={styles.detail}>{detailOf(list)}</span>
              </Link>
              <IconButton label={`Actions for ${list.name}`} onClick={() => setActing(list)}>
                ⋯
              </IconButton>
            </li>
          ))}
        </ul>
      </Card>
    );

  return (
    <div className={styles.page}>
      <PageHeader title="Archive" subtitle="Past events, and lists and tasks you’ve archived" />
      {isLoading ? (
        <LoadingState />
      ) : lists.length === 0 ? (
        <EmptyState title="No archived lists">Events move here once they’re over.</EmptyState>
      ) : (
        <>
          {section('Past events', events)}
          {section('Lists', others)}
        </>
      )}
      <ArchivedTasksCard />
      <ListActionsModal list={acting} onClose={() => setActing(null)} />
    </div>
  );
};

export default Archive;
