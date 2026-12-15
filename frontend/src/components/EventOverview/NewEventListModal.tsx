import { useEffect, useState } from 'react';
import { suggestedListName, useCreateGuestListMutation, useCreateSubListMutation } from '@indy-kitty/shared';
import { Button, Modal, uiStyles } from '../ui';
import { EVENT_LIST_KINDS, EventSubListFields, type EventListKind } from '../Events/EventSubListFields';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

/** A new list inside the event: its kind (to-do, shopping, project, guest list) and who sees it. */
export const NewEventListModal = () => {
  const { event, isAdmin, sections, dialog, close } = useEventOverview();
  const [createSubList, { isLoading }] = useCreateSubListMutation();
  const [createGuestList, { isLoading: isAddingGuests }] = useCreateGuestListMutation();
  const open = dialog.kind === 'newList';
  const hasGuestList = sections.lists.some((l) => l.list.type === 'guests');
  const kinds = EVENT_LIST_KINDS.filter((k) => k.value !== 'guests' || (isAdmin && !hasGuestList));

  const [kind, setKind] = useState<EventListKind>('standard');
  const [isPrivate, setPrivate] = useState(!isAdmin);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [named, setNamed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind('standard');
    setPrivate(!isAdmin);
    setNamed(false);
    setDescription('');
    setError(null);
  }, [open, isAdmin]);

  // Keep the suggested name in step with the choices until the user types their own.
  useEffect(() => {
    if (!named && kind !== 'guests') setName(suggestedListName(event.name, kind, isPrivate));
  }, [kind, isPrivate, named, event.name]);

  const canCreate = kind === 'guests' || Boolean(name.trim());
  const create = async () => {
    try {
      if (kind === 'guests') await createGuestList(event._id).unwrap();
      else await createSubList({ parentId: event._id, name: name.trim(), description: description.trim(), type: kind, isPrivate }).unwrap();
      close();
    } catch {
      setError(isPrivate ? 'Couldn’t add the list. Please try again.' : 'Couldn’t add the list. Only the event’s admins can add shared lists.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="New list"
      size="sm"
      footer={<Button disabled={!canCreate} loading={isLoading || isAddingGuests} onClick={create}>Add list</Button>}
    >
      <form className={styles.stack} onSubmit={(e) => { e.preventDefault(); if (canCreate) create(); }}>
        <EventSubListFields
          kinds={kinds}
          kind={kind}
          name={name}
          description={description}
          isPrivate={isPrivate}
          isAdmin={isAdmin}
          autoFocus
          onChange={(p) => {
            if (p.kind) setKind(p.kind);
            if (p.isPrivate !== undefined) setPrivate(p.isPrivate);
            if (p.description !== undefined) setDescription(p.description);
            if (p.name !== undefined) {
              setName(p.name);
              setNamed(true);
            }
          }}
        />
        {error && <p className={uiStyles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
