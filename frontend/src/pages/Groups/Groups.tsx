import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { topLevelLists, useGetGroupsQuery, useGetListsQuery } from '@indy-kitty/shared';
import { Button, Card, EmptyState, LoadingState, PageHeader, uiStyles } from '../../components/ui';
import { GROUP_ICON } from '../../components/Shell/SidebarGroups';
import { listsByGroup } from '../../components/Shell/navItems';
import { groupSummaries } from '../Overview/overviewModel';
import { GROUP_TYPE_LABELS } from '../GroupDetail';
import { CreateGroupModal } from './CreateGroupModal';
import styles from './Groups.module.css';

/** Every group you're in: who, what's shared, what's open. */
export const Groups = () => {
  const [creating, setCreating] = useState(false);
  const { data, isLoading } = useGetGroupsQuery();
  const { data: listData } = useGetListsQuery();
  const summaries = useMemo(
    () => groupSummaries(data?.groups ?? [], listsByGroup(topLevelLists(listData?.lists ?? []))),
    [data, listData]
  );

  return (
    <div className={uiStyles.page}>
      <PageHeader
        title="Groups"
        subtitle="The people you share lists, plans and costs with."
        actions={<Button onClick={() => setCreating(true)}>New group</Button>}
      />
      {isLoading ? (
        <LoadingState />
      ) : summaries.length === 0 ? (
        <EmptyState title="No groups yet">Create one to share lists, plan together and split costs.</EmptyState>
      ) : (
        <div className={styles.grid}>
          {summaries.map(({ group, lists, openTasks }) => {
            const Icon = GROUP_ICON[group.type ?? 'friends'];
            return (
              <Link key={group._id} to={`/groups/${group._id}`} className={styles.link}>
                <Card interactive as="article">
                  <div className={styles.top}>
                    <Icon size={18} aria-hidden />
                    <span className={styles.type}>{GROUP_TYPE_LABELS[group.type ?? 'friends']}</span>
                  </div>
                  <h2 className={styles.name}>{group.name}</h2>
                  <p className={styles.meta}>
                    {group.users.length} people · {lists.length} shared lists · {openTasks} open
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      {creating && <CreateGroupModal onClose={() => setCreating(false)} />}
    </div>
  );
};
