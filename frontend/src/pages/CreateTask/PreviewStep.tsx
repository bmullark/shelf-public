import type { User, ScheduleType } from '@indy-kitty/shared';
import { buttonClass, cx } from '../../components/ui';
import styles from './CreateTaskWizard.module.css';

interface Type {
  _id: string;
  name: string;
}

interface List {
  _id: string;
  name: string;
}

interface Item {
  _id: string;
  title: string;
}

interface PreviewStepProps {
  title: string;
  description: string;
  typeId: string;
  listId: string;
  assignees: string[];
  deadline: string;
  scheduleType: ScheduleType;
  selectedItems: Array<{ id: string; instruction: string }>;
  types: Type[];
  lists: List[];
  items: Item[];
  currentUser: User | null;
  contacts: Array<{ _id: string; name: string }>;
  onEdit: () => void;
  onConfirm: () => void;
  onBack?: () => void;
  isLoading: boolean;
}

export const PreviewStep = ({
  title,
  description,
  typeId,
  listId,
  assignees,
  deadline,
  scheduleType,
  selectedItems,
  types,
  lists,
  items,
  currentUser,
  contacts,
  onEdit,
  onConfirm,
  onBack,
  isLoading,
}: PreviewStepProps) => {
  const selectedType = types.find((t) => t._id === typeId);
  const selectedList = lists.find((l) => l._id === listId);

  // Get assignee names
  const allUsers = new Map<string, string>();
  if (currentUser) {
    allUsers.set(currentUser._id, 'Me');
  }
  contacts.forEach((contact) => {
    allUsers.set(contact._id, contact.name);
  });

  const assigneeNames = assignees
    .map((id) => allUsers.get(id))
    .filter((name): name is string => name !== undefined);

  // Format deadline
  const formatDeadline = (dateStr: string) => {
    if (!dateStr) return 'Not set';
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const deadlineDate = new Date(date);
    deadlineDate.setHours(0, 0, 0, 0);

    if (deadlineDate.getTime() === today.getTime()) {
      return 'Today';
    } else if (deadlineDate.getTime() === tomorrow.getTime()) {
      return 'Tomorrow';
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  };

  const scheduleText: Record<ScheduleType, string> = {
    none: 'Not recurring',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    custom: 'Custom',
  };

  return (
    <div className={styles.stepContent}>
      <p className={styles.description}>
        Review your task before creating it. You can edit if needed.
      </p>

      <div className={styles.previewCard}>
        <div className={styles.previewSection}>
          <h3 className={styles.previewLabel}>Title</h3>
          <p className={styles.previewValue}>{title}</p>
        </div>

        {description && (
          <div className={styles.previewSection}>
            <h3 className={styles.previewLabel}>Description</h3>
            <p className={styles.previewValue}>{description}</p>
          </div>
        )}

        {selectedType && (
          <div className={styles.previewSection}>
            <h3 className={styles.previewLabel}>Type</h3>
            <p className={styles.previewValue}>{selectedType.name}</p>
          </div>
        )}

        {selectedList && (
          <div className={styles.previewSection}>
            <h3 className={styles.previewLabel}>List</h3>
            <p className={styles.previewValue}>{selectedList.name}</p>
          </div>
        )}

        {selectedItems.length > 0 && (
          <div className={styles.previewSection}>
            <h3 className={styles.previewLabel}>Items</h3>
            <ul className={styles.previewList}>
              {selectedItems.map((item) => {
                const itemData = items.find((i) => i._id === item.id);
                return (
                  <li key={item.id}>
                    {itemData?.title}
                    {item.instruction && (
                      <span className={styles.instruction}> - {item.instruction}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className={styles.previewSection}>
          <h3 className={styles.previewLabel}>Assigned to</h3>
          <p className={styles.previewValue}>
            {assigneeNames.length > 0 ? assigneeNames.join(', ') : 'Not assigned'}
          </p>
        </div>

        <div className={styles.previewSection}>
          <h3 className={styles.previewLabel}>Deadline</h3>
          <p className={styles.previewValue}>{formatDeadline(deadline)}</p>
        </div>

        {scheduleType !== 'none' && (
          <div className={styles.previewSection}>
            <h3 className={styles.previewLabel}>Schedule</h3>
            <p className={styles.previewValue}>{scheduleText[scheduleType]}</p>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        {onBack && (
          <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onBack} disabled={isLoading}>
            Back
          </button>
        )}
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onEdit} disabled={isLoading}>
          Edit
        </button>
        <button
          className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)}
          onClick={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? 'Creating...' : 'Create Task'}
        </button>
      </div>
    </div>
  );
};
