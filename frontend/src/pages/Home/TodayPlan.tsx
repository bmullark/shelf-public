import { useMemo, useState } from 'react';
import type { DailyPlan } from '@indy-kitty/shared';
import { DaySchedule } from '../../components/Events';
import { PlanItemRows } from './PlanItemRows';
import { PlanPrompt } from './PlanPrompt';
import { PlannedFromWeek } from './PlannedFromWeek';
import { planTask, visiblePlanItems } from './planItems';
import { buttonClass, cx } from '../../components/ui';
import styles from './Home.module.css';

interface TodayPlanProps {
  plan?: DailyPlan | null;
  onPlanDay: () => void;
}

/** The notepad: today's events, then (until the day is planned) what the week pencilled in, then planned tasks. */
export const TodayPlan = ({ plan, onPlanDay }: TodayPlanProps) => {
  const [today] = useState(() => new Date());
  const items = useMemo(() => visiblePlanItems(plan?.items ?? []), [plan]);
  // The week's picks are a starting point; once the day is planned they're on it (or dropped).
  const planSaved = Boolean(plan?.userConfirmed) || items.length > 0;
  const openCount = items.filter((i) => i.status !== 'completed').length;
  const onPlanIds = useMemo(
    () => new Set(items.map((i) => planTask(i)?._id).filter((id): id is string => Boolean(id))),
    [items]
  );

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div className={styles.titleRow}>
          <h2 className={styles.sectionTitle}>Today&apos;s plan ({openCount})</h2>
          <button onClick={onPlanDay} className={cx(buttonClass({ variant: 'secondary' }), styles.editButton)} aria-label="Edit today's plan" title="Edit today's plan">
            &#9998;
          </button>
        </div>
      </div>
      <div className={styles.taskList}>
        <DaySchedule date={today} title={null} />
        {!planSaved && <PlannedFromWeek onPlanIds={onPlanIds} />}
        <PlanPrompt hasItems={items.length > 0} userConfirmed={Boolean(plan?.userConfirmed)} onPlanDay={onPlanDay} />
        <PlanItemRows plan={plan} items={items} />
      </div>
    </section>
  );
};
