import { Link } from 'react-router-dom';
import { Sparkles, ChevronRight } from 'lucide-react';
import { useGetThisWeekPlanQuery } from '@indy-kitty/shared';
import styles from './Home.module.css';

/** "Plan your week" link above Today's plan, only while the week is unconfirmed. */
export const PlanYourWeekPrompt = () => {
  const { data, isLoading } = useGetThisWeekPlanQuery();
  if (isLoading || data?.plan?.userConfirmed) return null;
  return (
    <Link to="/week" className={styles.weekPrompt}>
      <Sparkles size={18} />
      <span>Plan your week</span>
      <ChevronRight size={18} />
    </Link>
  );
};
