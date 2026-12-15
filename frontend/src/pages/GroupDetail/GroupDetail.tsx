import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { topLevelLists, useGetGroupListsQuery, useGetGroupQuery, isGroupAdmin } from '@indy-kitty/shared';
import { buttonClass, ErrorState, LoadingState, PageHeader, uiStyles } from '../../components/ui';
import { useAppSelector } from '../../app/hooks';
import { AddExpenseModal } from './AddExpenseModal';
import { GroupListsCard } from './GroupListsCard';
import { KittyCard } from './KittyCard';
import { LedgerCard } from './LedgerCard';
import { MembersCard } from './MembersCard';
import { SettleUpModal, type SettlePrefill } from './SettleUpModal';
import { GROUP_TYPE_LABELS } from './groupAdmin';
import { GroupSettingsCard } from './GroupSettingsCard';
import { ViewToggle } from '../../components/Calendar';
import { GroupMonthCard, PeopleWeekCard, RotasCard } from './family';
import styles from './GroupDetail.module.css';

/** One group at a glance: everyone's week, rotas, the kitty, its people and the lists shared with it. */
export const GroupDetail = () => {
  const { id = '' } = useParams();
  const me = useAppSelector((state) => state.auth.user?._id) ?? '';
  const { data, isLoading, error } = useGetGroupQuery(id);
  const { data: listData } = useGetGroupListsQuery(id);
  const [adding, setAdding] = useState(false);
  const [settling, setSettling] = useState<SettlePrefill | null>(null);
  const [params, setParams] = useSearchParams();
  const month = params.get('view') === 'month';

  const lists = useMemo(() => topLevelLists(listData?.lists ?? []).filter((l) => !l.archivedAt), [listData]);

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message="This group doesn’t exist or you’re not in it." />;
  const { group } = data;
  const toggle = <ViewToggle value={month ? 'month' : 'week'} onChange={(v) => setParams(v === 'month' ? { view: 'month' } : {})} />;

  return (
    <div className={uiStyles.page}>
      <PageHeader
        eyebrow={GROUP_TYPE_LABELS[group.type ?? 'friends']}
        title={group.name}
        subtitle={`${group.users.length} people · ${lists.length} shared lists`}
        actions={
          <Link className={buttonClass({ variant: 'ghost', size: 'sm' })} to={`/overview?group=${group._id}`}>
            Open in Overview
          </Link>
        }
      />

      {month ? <GroupMonthCard groupId={group._id} extra={toggle} /> : <PeopleWeekCard group={group} me={me} extra={toggle} />}

      <div className={styles.grid}>
        <RotasCard groupId={group._id} me={me} />
        <KittyCard groupId={group._id} me={me} onAddExpense={() => setAdding(true)} onSettle={setSettling} />
        <LedgerCard groupId={group._id} me={me} admin={isGroupAdmin(group, me)} />
        <MembersCard group={group} me={me} />
        <GroupListsCard lists={lists} />
        {isGroupAdmin(group, me) && <GroupSettingsCard key={group.updatedAt} group={group} />}
      </div>

      {adding && <AddExpenseModal group={group} me={me} onClose={() => setAdding(false)} />}
      {settling && <SettleUpModal group={group} prefill={settling} onClose={() => setSettling(null)} />}
    </div>
  );
};
