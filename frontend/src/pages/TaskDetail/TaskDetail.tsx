import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGetTaskQuery, useUpdateTaskMutation } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import type { TaskState, User, Group, TaskType } from '@indy-kitty/shared';
import { SubListField } from './SubListField';
import { NotesSection } from '../../components/notes';
import { buttonClass, cx, BackLink } from '../../components/ui';
import { TaskSettingsModal } from './TaskSettingsModal';
import styles from './Tasks.module.css';

export const TaskDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { data, isLoading, error } = useGetTaskQuery(id!);
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
  const [showSettings, setShowSettings] = useState(false);

  const [newState, setNewState] = useState<TaskState | ''>('');
  const [updateError, setUpdateError] = useState<string | null>(null);

  if (isLoading) {
    return <div className={styles.loading}>Loading task...</div>;
  }

  if (error || !data?.task) {
    return (
      <div className={styles.error}>
        <p>Task not found or access denied</p>
        <BackLink fallback="/tasks" fallbackLabel="Tasks" />
      </div>
    );
  }

  const task = data.task;
  const isOwner = user && (task.owner as User)._id === user._id;

  const handleStateUpdate = async () => {
    if (!newState) return;

    setUpdateError(null);
    try {
      await updateTask({ id: task._id, data: { state: newState } }).unwrap();
      setNewState('');
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setUpdateError(apiError.data?.error || 'Failed to update task');
    }
  };

  const formatDate = (epoch: string | undefined) => {
    if (!epoch) return 'Not set';
    return new Date(parseInt(epoch, 10)).toLocaleString();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <BackLink fallback="/tasks" fallbackLabel="Tasks" className={styles.backLink} />
        <button type="button" onClick={() => setShowSettings(true)} className={buttonClass({ variant: 'ghost', size: 'sm' })}>
          Settings
        </button>
      </div>

      <div className={styles.detailCard}>
        <h1 className={styles.detailTitle}>{task.title}</h1>

        <div className={styles.detailMeta}>
          <span className={`${styles.stateBadge} ${styles[`state${task.state.replace('-', '')}`] || styles.stateTodo}`}>
            {task.state}
          </span>
          {task.type && (
            <span className={styles.typeBadge}>{(task.type as TaskType).name}</span>
          )}
        </div>

        {task.description && (
          <div className={styles.section}>
            <h3>Description</h3>
            <p className={styles.description}>{task.description}</p>
          </div>
        )}

        <div className={styles.section}>
          <h3>Details</h3>
          <dl className={styles.detailList}>
            <dt>Owner</dt>
            <dd>{(task.owner as User).name}</dd>

            <dt>Assignees</dt>
            <dd>
              {task.assignees && task.assignees.length > 0
                ? (task.assignees as User[]).map((a) => a.name).join(', ')
                : 'None'}
            </dd>

            {task.group && (
              <>
                <dt>Group</dt>
                <dd>{(task.group as Group).name}</dd>
              </>
            )}

            <dt>Start Time</dt>
            <dd>{formatDate(task.startTime)}</dd>

            <dt>Deadline</dt>
            <dd>{formatDate(task.deadline ?? undefined)}</dd>

            <dt>Recurring</dt>
            <dd>{task.recurring || 'Not recurring'}</dd>

            <dt>Created</dt>
            <dd>{new Date(task.createdAt).toLocaleString()}</dd>
          </dl>
        </div>

        <SubListField task={task} />

        {task.list && <NotesSection task={task._id} list={typeof task.list === 'object' ? task.list : null} />}

        <div className={styles.section}>
          <h3>Update State</h3>
          {updateError && <div className={styles.formError}>{updateError}</div>}
          <div className={styles.stateUpdate}>
            <select
              value={newState}
              onChange={(e) => setNewState(e.target.value as TaskState)}
              className={styles.stateSelect}
            >
              <option value="">Select new state</option>
              <option value="todo" disabled={task.state === 'todo'}>
                To Do
              </option>
              <option value="in_progress" disabled={task.state === 'in_progress'}>
                In Progress
              </option>
              <option value="done" disabled={task.state === 'done'}>
                Done
              </option>
            </select>
            <button
              onClick={handleStateUpdate}
              disabled={!newState || isUpdating}
              className={cx(buttonClass({ variant: 'primary' }), styles.updateButton)}
            >
              {isUpdating ? 'Updating...' : 'Update'}
            </button>
          </div>
        </div>
      </div>
      {showSettings && (
        <TaskSettingsModal
          task={task}
          isOwner={!!isOwner}
          onClose={() => setShowSettings(false)}
          onGone={() => navigate(typeof task.list === 'object' && task.list ? `/lists/${task.list._id}` : '/tasks')}
        />
      )}
    </div>
  );
};

export default TaskDetail;
