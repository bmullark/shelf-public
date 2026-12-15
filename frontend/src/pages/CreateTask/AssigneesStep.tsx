import { AssigneePicker } from '../../components/AssigneePicker';
import type { User } from '@indy-kitty/shared';
import { buttonClass, cx } from '../../components/ui';
import styles from './CreateTaskWizard.module.css';

interface AssigneesStepProps {
  assignees: string[];
  currentUser: User | null;
  onAssigneesChange: (userIds: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}

export const AssigneesStep = ({
  assignees,
  currentUser,
  onAssigneesChange,
  onBack,
  onNext,
}: AssigneesStepProps) => {
  return (
    <div className={styles.stepContent}>
      <p className={styles.description}>
        Who&apos;s this task for? You can assign it to yourself or others.
      </p>

      <AssigneePicker
        selectedUserIds={assignees}
        currentUser={currentUser}
        onChange={onAssigneesChange}
        label="Who's it for?"
      />

      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onBack}>
          Back
        </button>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={onNext}>
          Next
        </button>
      </div>
    </div>
  );
};
