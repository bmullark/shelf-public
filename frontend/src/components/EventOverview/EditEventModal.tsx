import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventTimesFromList, eventTimesToIso, useDeleteListMutation, useUpdateListMutation, type EventTimesDraft } from '@indy-kitty/shared';
import { Button, ConfirmDialog, Field, Input, Modal, uiStyles } from '../ui';
import { EventTimesFields } from '../Events/EventTimesFields';
import { DescriptionField } from '../ListDescription';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

/** Rename the event, describe it and set when it starts and ends. The organiser can also delete it. */
export const EditEventModal = () => {
  const navigate = useNavigate();
  const { event, me, dialog, close } = useEventOverview();
  const [updateList, { isLoading: saving }] = useUpdateListMutation();
  const [deleteList, { isLoading: deleting }] = useDeleteListMutation();
  const [name, setName] = useState(event.name);
  const [description, setDescription] = useState(event.description ?? '');
  const [times, setTimes] = useState<EventTimesDraft>(() => eventTimesFromList(event));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOpen = dialog.kind === 'edit';

  useEffect(() => {
    if (!isOpen) return;
    setName(event.name);
    setDescription(event.description ?? '');
    setTimes(eventTimesFromList(event));
    setError(null);
  }, [isOpen, event]);

  const patch = (p: Partial<EventTimesDraft>) => setTimes((t) => ({ ...t, ...p }));

  const save = async () => {
    try {
      await updateList({ id: event._id, data: { name: name.trim(), description: description.trim(), ...eventTimesToIso(times) } }).unwrap();
      close();
    } catch (err) {
      setError((err as { data?: { error?: string } }).data?.error ?? 'Couldn’t save the event.');
    }
  };

  const remove = async () => {
    await deleteList(event._id).unwrap();
    navigate('/lists');
  };

  return (
    <Modal
      open={isOpen}
      onClose={close}
      title="Edit event"
      footer={
        <>
          {me?.isOrganiser && <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete event</Button>}
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button disabled={!name.trim()} loading={saving} onClick={save}>Save</Button>
        </>
      }
    >
      <div className={styles.stack}>
        <Field label="Name">{(c) => <Input {...c} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <DescriptionField value={description} onChange={setDescription} />
        <EventTimesFields value={times} onChange={patch} />
        {error && <p className={uiStyles.error}>{error}</p>}
      </div>
      <ConfirmDialog open={confirmDelete} title={`Delete ${event.name}?`} confirmLabel="Delete event" busy={deleting} onConfirm={remove} onClose={() => setConfirmDelete(false)}>
        This deletes the event, its tasks and the lists made inside it, for everyone.
      </ConfirmDialog>
    </Modal>
  );
};
