import { buttonClass } from '../../components/ui';
import styles from './Home.module.css';

interface PlanPromptProps {
  hasItems: boolean;
  userConfirmed: boolean;
  onPlanDay: () => void;
}

/** Under Today's plan: Plan my day when it's empty, or check an unconfirmed plan. */
export const PlanPrompt = ({ hasItems, userConfirmed, onPlanDay }: PlanPromptProps) => {
  if (userConfirmed) return null;
  // Not planned yet: just the button, centred between the events and pinned lists.
  if (!hasItems) {
    return (
      <div className={styles.planDay}>
        <button type="button" onClick={onPlanDay} className={buttonClass({ variant: 'primary' })}>
          Plan my day
        </button>
      </div>
    );
  }
  return (
    <div className={styles.emptyState}>
      <p className={styles.emptyMessage}>Your plan isn&apos;t confirmed yet</p>
      <button type="button" onClick={onPlanDay} className={buttonClass({ variant: 'primary' })}>
        Review plan
      </button>
    </div>
  );
};
