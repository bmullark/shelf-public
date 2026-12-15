import { Link } from 'react-router-dom';
import { useDraggable } from '@dnd-kit/core';
import { MessageSquare } from 'lucide-react';
import { deadlineDate, relativeDayLabel, type Task, type User } from '@indy-kitty/shared';
import { Badge, cx } from '../ui';
import { UserAvatar } from '../UserAvatar';
import styles from './ProjectBoard.module.css';

const isOverdue = (task: Task, now: Date) => {
  const due = deadlineDate(task.deadline);
  if (!due || task.state === 'done') return false;
  return due < new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const CardBody = ({ task, noteCount = 0 }: { task: Task; noteCount?: number }) => {
  const now = new Date();
  const due = deadlineDate(task.deadline);
  const people = (task.assignees as (User | string)[]).filter((a): a is User => typeof a === 'object');
  return (
    <>
      <span className={cx(styles.cardTitle, task.state === 'done' && styles.cardTitleDone)}>{task.title}</span>
      <span className={styles.cardMeta}>
        {due && (
          <Badge tone={isOverdue(task, now) ? 'danger' : 'neutral'}>{relativeDayLabel(due, now)}</Badge>
        )}
        {noteCount > 0 && (
          <span className={styles.noteCount} aria-label={`${noteCount} notes`}>
            <MessageSquare size={12} /> {noteCount}
          </span>
        )}
        <span className={styles.avatars}>
          {people.slice(0, 3).map((p) => (
            <UserAvatar key={p._id} user={p} size="small" />
          ))}
        </span>
      </span>
    </>
  );
};

export const BoardCard = ({ task, noteCount }: { task: Task; noteCount?: number }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task._id, data: { task } });
  return (
    <li ref={setNodeRef} className={cx(styles.card, isDragging && styles.cardDragging)}>
      <Link to={`/tasks/${task._id}`} className={styles.cardLink} draggable={false} {...attributes} {...listeners} role={undefined} tabIndex={undefined}>
        <CardBody task={task} noteCount={noteCount} />
      </Link>
    </li>
  );
};
