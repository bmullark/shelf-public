import { useNavigate } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { checkStatus, newCheckTask, useCreateTaskMutation, type CheckStatus, type Task } from '@indy-kitty/shared';
import { EventChip } from '../../../components/Calendar';
import { taskChip } from '../../../components/Calendar/chipModel';
import { Badge, IconButton, cx, type BadgeTone } from '../../../components/ui';
import styles from './family.module.css';

const CHECK: Record<CheckStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: 'waiting', tone: 'neutral' },
  ready: { label: 'ready to check', tone: 'warning' },
  checked: { label: 'checked', tone: 'success' },
};

interface Props {
  task: Task;
  me: string;
  /** Show "add a check" (an admin looking at someone else's task that has no check yet). */
  canAddCheck: boolean;
}

/** A task in someone's day: opens on click; a check shows how the checked task is going. */
export const ScheduleTask = ({ task, me, canAddCheck }: Props) => {
  const navigate = useNavigate();
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const chip = taskChip(task);
  const status = checkStatus(task);

  return (
    <>
      <div className={cx(styles.item, task.state === 'done' && styles.done)}>
        <EventChip label={chip.label} kind="task" timeLabel={chip.timeLabel} onClick={() => navigate(`/tasks/${task._id}`)} />
        {canAddCheck && (
          <IconButton label={`Add a check on ${task.title} for me`} size="sm" disabled={isLoading} onClick={() => createTask(newCheckTask(task, me))}>
            <ClipboardCheck size={14} />
          </IconButton>
        )}
      </div>
      {status && (
        <span className={styles.checkBadge}>
          <Badge tone={CHECK[status].tone}>{CHECK[status].label}</Badge>
        </span>
      )}
    </>
  );
};
