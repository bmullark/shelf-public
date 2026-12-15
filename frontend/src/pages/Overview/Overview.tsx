import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { topLevelLists, useGetGroupsQuery, useGetListsQuery } from '@indy-kitty/shared';
import { Card, PageHeader, uiStyles } from '../../components/ui';
import { listsByGroup } from '../../components/Shell/navItems';
import { WeeklyTargets } from '../WeekOverview/WeeklyTargets';
import { ViewToggle, type CalendarSpan } from '../../components/Calendar';
import { WeekCard } from './WeekCard';
import { MonthOverviewCard } from './MonthOverviewCard';
import { ProjectsPanel } from './ProjectsPanel';
import { EventsPanel } from './EventsPanel';
import { GroupFilter, GroupsPanel } from './GroupsPanel';
import { CirclePanel } from './CirclePanel';
import { groupSummaries, projectProgress, upcomingEvents } from './overviewModel';
import styles from './Overview.module.css';

/** The planning dashboard: the week across every list, projects, events, groups (docs/features/web-dashboard.md). */
export const Overview = () => {
  const [params, setParams] = useSearchParams();
  const groupId = params.get('group');
  const now = useMemo(() => new Date(), []);

  const { data: listData } = useGetListsQuery();
  const { data: groupData } = useGetGroupsQuery();

  const lists = useMemo(() => topLevelLists(listData?.lists ?? []), [listData]);
  const byGroup = useMemo(() => listsByGroup(lists), [lists]);
  const groups = useMemo(() => groupSummaries(groupData?.groups ?? [], byGroup), [groupData, byGroup]);
  const scope = useMemo(() => (groupId ? new Set((byGroup.get(groupId) ?? []).map((l) => l._id)) : null), [groupId, byGroup]);
  const scopedLists = scope ? lists.filter((l) => scope.has(l._id)) : lists;

  const view: CalendarSpan = params.get('view') === 'month' ? 'month' : 'week';
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };
  const selectGroup = (id: string | null) => setParam('group', id);
  const toggle = <ViewToggle value={view} onChange={(v) => setParam('view', v === 'month' ? 'month' : null)} />;
  const groupName = groups.find((g) => g.group._id === groupId)?.group.name;

  return (
    <div className={uiStyles.page}>
      <PageHeader
        eyebrow={groupName ?? 'Everything'}
        title="Overview"
        subtitle={<GroupFilter groups={groups} selected={groupId} onSelect={selectGroup} />}
      />

      {view === 'month' ? <MonthOverviewCard scope={scope} extra={toggle} /> : <WeekCard scope={scope} extra={toggle} />}

      <div className={styles.grid}>
        <ProjectsPanel projects={projectProgress(scopedLists, now)} />
        <EventsPanel events={upcomingEvents(scopedLists, now)} />
        <GroupsPanel groups={groups} />
        <CirclePanel date={now.toISOString().slice(0, 10)} />
        <Card title="Weekly targets">
          <WeeklyTargets />
        </Card>
      </div>
    </div>
  );
};
