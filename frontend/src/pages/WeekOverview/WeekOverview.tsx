import { useMemo, useState, type ReactNode } from 'react';
import {
  useGetThisWeekPlanQuery,
  useGetTodayPlanQuery,
  useAddTaskToPlanMutation,
  type Task,
} from '@indy-kitty/shared';
import { WeekSchedule, EventPrepPrompts } from '../../components/Events';
import { WeeklyPlanWizard } from '../../components/WeeklyPlanWizard';
import { WeeklyTargets } from './WeeklyTargets';
import { WeekCommitments } from './WeekCommitments';
import { buttonClass, cx } from '../../components/ui';
import styles from './WeekOverview.module.css';

const localMonday = (now: Date): Date => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

const rangeLabel = (monday: Date): string => {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
};

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={styles.block}>
    <h2 className={styles.blockTitle}>{title}</h2>
    {children}
  </section>
);

const taskIdOf = (task: Task | string) => (typeof task === 'string' ? task : task._id);

/** Your week: targets, the week's schedule, what's committed and prep, with the weekly wizard one click away. */
export const WeekOverview = () => {
  const [today] = useState(() => new Date());
  const monday = useMemo(() => localMonday(today), [today]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const { data: weekData } = useGetThisWeekPlanQuery();
  const { data: todayData } = useGetTodayPlanQuery();
  const [addTaskToPlan] = useAddTaskToPlanMutation();

  const weekItems = useMemo(() => weekData?.plan?.items ?? [], [weekData]);
  const committedIds = useMemo(() => new Set(weekItems.map((i) => taskIdOf(i.task))), [weekItems]);
  const onTodayIds = useMemo(
    () => new Set((todayData?.plan?.items ?? []).map((i) => taskIdOf(i.task))),
    [todayData]
  );
  const planned = Boolean(weekData?.plan?.userConfirmed);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.heading}>Your week</h1>
          <p className={styles.subtitle}>{rangeLabel(monday)}</p>
        </div>
        <button type="button" className={cx(buttonClass({ variant: 'primary' }), styles.primary)} onClick={() => setWizardOpen(true)}>
          {planned ? 'Edit plan' : 'Plan your week'}
        </button>
      </header>

      <Block title="Weekly targets">
        <WeeklyTargets />
      </Block>
      <Block title="Committed this week">
        <WeekCommitments items={weekItems} />
      </Block>
      <WeekSchedule weekStart={monday} committedTaskIds={committedIds} />
      <EventPrepPrompts
        anchor={today}
        addedTaskIds={onTodayIds}
        onAdd={(taskId) => addTaskToPlan({ taskId }).unwrap().catch((err) => console.error('Failed to add prep task:', err))}
      />

      <WeeklyPlanWizard isOpen={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
};
