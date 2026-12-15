import styles from './TaskActionButtons.module.css';

interface TaskActionButtonsProps {
  taskId: string;
  onPushTomorrow: (taskId: string) => void;
  onPushNextWeek: (taskId: string) => void;
  onClose: (taskId: string) => void;
}

export const TaskActionButtons = ({
  taskId,
  onPushTomorrow,
  onPushNextWeek,
  onClose,
}: TaskActionButtonsProps) => {
  return (
    <div className={styles.taskActions}>
      <button
        className={styles.actionButton}
        onClick={() => onPushTomorrow(taskId)}
      >
        → Tomorrow
      </button>
      <button
        className={styles.actionButton}
        onClick={() => onPushNextWeek(taskId)}
      >
        → Next Week
      </button>
      <button
        className={`${styles.actionButton} ${styles.closeButton}`}
        onClick={() => onClose(taskId)}
      >
        Close Task
      </button>
    </div>
  );
};
