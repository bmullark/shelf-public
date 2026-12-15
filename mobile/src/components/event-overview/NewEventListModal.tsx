import React, { useEffect, useState } from 'react';

import { Button, Modal, showDialog } from '@indy-kitty/ui-primitives';
import { suggestedListName, useCreateGuestListMutation, useCreateSubListMutation } from '@indy-kitty/shared';
import { EVENT_LIST_KINDS, EventSubListFields, type EventListKind } from '../event-form/EventSubListFields';
import { useEventOverview } from './EventOverviewContext';

/** A new list inside the event: its kind (to-do, shopping, project, guest list) and who sees it. */
export const NewEventListModal: React.FC = () => {
  const { event, isAdmin, sections, sheet, close } = useEventOverview();
  const [createSubList, { isLoading }] = useCreateSubListMutation();
  const [createGuestList, { isLoading: isAddingGuests }] = useCreateGuestListMutation();
  const visible = sheet.kind === 'newList';
  const hasGuestList = sections.lists.some((l) => l.list.type === 'guests');
  const kinds = EVENT_LIST_KINDS.filter((k) => k.value !== 'guests' || (isAdmin && !hasGuestList));

  const [kind, setKind] = useState<EventListKind>('standard');
  const [isPrivate, setPrivate] = useState(!isAdmin);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [named, setNamed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setKind('standard');
    setPrivate(!isAdmin);
    setNamed(false);
    setDescription('');
  }, [visible, isAdmin]);

  // Keep the suggested name in step with the choices until the user types their own.
  useEffect(() => {
    if (!named && kind !== 'guests') setName(suggestedListName(event.name, kind, isPrivate));
  }, [kind, isPrivate, named, event.name]);

  const create = async () => {
    try {
      if (kind === 'guests') await createGuestList(event._id).unwrap();
      else await createSubList({ parentId: event._id, name: name.trim(), description: description.trim(), type: kind, isPrivate }).unwrap();
      close();
    } catch {
      showDialog('Couldn’t add the list', isPrivate ? 'Please try again.' : 'Only the event’s admins can add shared lists.');
    }
  };

  return (
    <Modal visible={visible} onClose={close} title="New list">
      <EventSubListFields
        kinds={kinds}
        kind={kind}
        name={name}
        description={description}
        isPrivate={isPrivate}
        isAdmin={isAdmin}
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
      <Button onPress={create} disabled={kind !== 'guests' && !name.trim()} loading={isLoading || isAddingGuests} fullWidth>
        Add list
      </Button>
    </Modal>
  );
};
