import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useUpdateTaskMutation, subListOf } from '@indy-kitty/shared';
import type { Task, User, TaskType } from '@indy-kitty/shared';
import { SubListLink } from '../SubListLink';
import { NoteMarker } from '../notes/NoteMarker';
import styles from './TaskItem.module.css';

interface TaskItemProps {
  task: Task;
  showCheckbox?: boolean;
  onStateChange?: () => void;
  /** Notes the viewer can read on this item. */
  noteCount?: number;
}

export const TaskItem = ({ task, showCheckbox = true, onStateChange, noteCount = 0 }: TaskItemProps) => {
  const [updateTask] = useUpdateTaskMutation();
  const [isUpdating, setIsUpdating] = useState(false);

  const isDone = task.state === 'done';

  const handleCheckboxChange = async () => {
    if (isUpdating) return;

    setIsUpdating(true);
    try {
      const newState = isDone ? 'todo' : 'done';
      await updateTask({ id: task._id, data: { state: newState } }).unwrap();
      onStateChange?.();
    } catch (error) {
      console.error('Failed to update task state:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const getAssigneeNames = () => {
    if (!task.assignees || task.assignees.length === 0) return null;
    return (task.assignees as User[]).map((a) => a.name).join(', ');
  };

  const getTypeName = () => {
    if (!task.type) return null;
    return (task.type as TaskType).name;
  };

  const subList = subListOf(task);

  return (
    <div className={`${styles.taskItem} ${isDone ? styles.done : ''}`}>
      {showCheckbox && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={isDone}
            onChange={handleCheckboxChange}
            disabled={isUpdating}
          />
          <span className={styles.checkmark}></span>
        </label>
      )}
      <Link to={`/tasks/${task._id}`} className={styles.taskContent}>
        <span className={`${styles.title} ${isDone ? styles.strikethrough : ''}`}>
          {task.title}
        </span>
        <div className={styles.meta}>
          {getTypeName() && <span className={styles.type}>{getTypeName()}</span>}
          {getAssigneeNames() && <span className={styles.assignees}>{getAssigneeNames()}</span>}
          <NoteMarker count={noteCount} />
        </div>
      </Link>
      {subList && <SubListLink subList={subList} />}
      <span className={`${styles.stateBadge} ${styles[task.state.replace('-', '')]}`}>
        {task.state}
      </span>
    </div>
  );
};

export default TaskItem;
