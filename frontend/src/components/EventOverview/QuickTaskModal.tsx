import { useEffect, useState } from 'react';
import { RECURRENCE_OPTIONS, useCreateTaskMutation, type RecurrenceType } from '@indy-kitty/shared';
import { Button, Field, Input, Modal, Select, uiStyles } from '../ui';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

const NONE = 'none';

/** A task on the event. With a repeat it's a build-up task, suggested until the event is over. */
export const QuickTaskModal = () => {
  const { event, dialog, close } = useEventOverview();
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const [title, setTitle] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceType>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dialog.kind !== 'task') return;
    setTitle('');
    setRecurrence(dialog.recurrence);
    setError(null);
  }, [dialog]);

  const save = async () => {
    if (!title.trim()) return;
    try {
      await createTask({ title: title.trim(), list: event._id, recurrence }).unwrap();
      close();
    } catch {
      setError('Couldn’t add the task. Please try again.');
    }
  };

  return (
    <Modal
      open={dialog.kind === 'task'}
      onClose={close}
      title={recurrence ? 'New build-up task' : 'New task'}
      size="sm"
      footer={<Button disabled={!title.trim()} loading={isLoading} onClick={save}>Add task</Button>}
    >
      <form className={styles.stack} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Task">
          {(control) => (
            <Input {...control} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={recurrence ? 'e.g. Training run' : 'e.g. Book a table'} autoFocus />
          )}
        </Field>
        <Field label="Repeats" hint={recurrence ? 'Suggested in your plan until the event is over.' : undefined}>
          {(control) => (
            <Select
              {...control}
              value={recurrence ?? NONE}
              onChange={(e) => setRecurrence(e.target.value === NONE ? null : (e.target.value as RecurrenceType))}
            >
              {RECURRENCE_OPTIONS.map((o) => (
                <option key={o.value ?? NONE} value={o.value ?? NONE}>{o.label}</option>
              ))}
            </Select>
          )}
        </Field>
        {error && <p className={uiStyles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
