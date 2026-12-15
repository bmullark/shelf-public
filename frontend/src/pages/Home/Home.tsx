import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useGetHomeDataQuery, useGetTodayPlanQuery } from '@indy-kitty/shared';
import { PlanDayWizard } from '../../components/PlanDayWizard';
import { PlanYourWeekPrompt } from './PlanYourWeekPrompt';
import { TodayPlan } from './TodayPlan';
import { PinnedLists } from './PinnedLists';
import { Button } from '../../components/ui';
import { useNoteForm } from '../../components/notes';
import styles from './Home.module.css';

/** Today as a notepad: the plan-your-week prompt, today's plan, then pinned lists. "Add" (a quick task or note) up top. */
export const Home = () => {
  const { data: homeData, isLoading: homeLoading, error: homeError, refetch: refetchHome } = useGetHomeDataQuery();
  const { data: planData, isLoading: planLoading, error: planError } = useGetTodayPlanQuery();
  const [wizardOpen, setWizardOpen] = useState(false);
  const { openCapture } = useNoteForm();
  const navigate = useNavigate();

  if (homeLoading || planLoading) return <div className={styles.loading}>Loading...</div>;
  if (homeError || planError) return <div className={styles.error}>Error loading home data</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Today</h1>
        </div>
        <Button
          icon={<Plus size={18} strokeWidth={2.5} />}
          onClick={() =>
            openCapture({ onMoreTaskOptions: (draft) => navigate('/tasks/new', { state: { from: '/', ...draft, step: 'details' } }) })
          }
        >
          Add
        </Button>
      </header>

      <PlanYourWeekPrompt />
      <TodayPlan plan={planData?.plan} onPlanDay={() => setWizardOpen(true)} />
      <PinnedLists lists={homeData?.pinnedLists ?? []} onChange={refetchHome} />

      <PlanDayWizard isOpen={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  );
};

export default Home;
