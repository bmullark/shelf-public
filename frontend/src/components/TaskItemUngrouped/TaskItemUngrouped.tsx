import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { UserAvatar } from '../UserAvatar';
import styles from './TaskItemUngrouped.module.css';

interface TaskItemUngroupedProps {
  taskId: string;
  title: string;
  isChecked: boolean;
  isDisabled?: boolean;
  showLink?: boolean;
  otherUsers?: Array<{ _id: string; name: string; image_url?: string }>;
  badges?: ReactNode;
  actionButtons?: ReactNode;
  className?: string;
  onCheckboxChange: (taskId: string) => void;
}

export const TaskItemUngrouped = ({
  taskId,
  title,
  isChecked,
  isDisabled = false,
  showLink = true,
  otherUsers = [],
  badges,
  actionButtons,
  className = '',
  onCheckboxChange,
}: TaskItemUngroupedProps) => {
  return (
    <div className={`${styles.taskItem} ${isChecked ? styles.completed : ''} ${className}`}>
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => onCheckboxChange(taskId)}
          disabled={isDisabled}
        />
        <span className={styles.checkmark}></span>
      </label>
      {showLink ? (
        <Link to={`/tasks/${taskId}`} className={styles.taskContent}>
          <span className={styles.taskTitle}>{title}</span>
          <div className={styles.userAvatars}>
            {otherUsers.map((user) => (
              <UserAvatar
                key={user._id}
                user={user}
                size="small"
                clickable={false}
              />
            ))}
          </div>
          {badges}
        </Link>
      ) : (
        <div className={styles.taskContent}>
          <div className={styles.taskTitleWrapper}>
            <span className={styles.taskTitle}>{title}</span>
            <div className={styles.userAvatars}>
              {otherUsers.map((user) => (
                <UserAvatar
                  key={user._id}
                  user={user}
                  size="small"
                  clickable={false}
                />
              ))}
            </div>
          </div>
          {badges}
        </div>
      )}
      {actionButtons}
    </div>
  );
};
