import React from 'react';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet, ListRow, showDialog } from '@indy-kitty/ui-primitives';
import { useRemoveEventPersonMutation, useSetEventAdminMutation } from '@indy-kitty/shared';
import { useEventOverview } from './EventOverviewContext';

/** Admin actions on one person: make / stop being an admin, remove from the event. */
export const PersonActionsSheet: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { event, people, sheet, close } = useEventOverview();
  const [setAdmin] = useSetEventAdminMutation();
  const [removePerson] = useRemoveEventPersonMutation();
  const person = sheet.kind === 'person' ? people.find((p) => p.id === sheet.personId) : undefined;
  const name = person?.user?.name ?? 'this person';

  const run = async (action: () => Promise<unknown>) => {
    close();
    try {
      await action();
    } catch {
      showDialog('Something went wrong', 'Please try again.');
    }
  };

  const confirmRemove = () =>
    showDialog(`Remove ${name}?`, 'They’ll lose access to the event and its shared lists.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => run(() => removePerson({ listId: event._id, userId: person!.id }).unwrap()) },
    ]);

  return (
    <BottomSheet visible={Boolean(person)} onClose={close} title={name} bottomInset={insets.bottom}>
      {person && person.status !== 'declined' && (
        <ListRow
          title={person.isAdmin ? 'Remove admin rights' : 'Make admin'}
          subtitle="Admins can edit the event, add people and add shared lists."
          onPress={() => run(() => setAdmin({ listId: event._id, userId: person.id, admin: !person.isAdmin }).unwrap())}
        />
      )}
      {person && <ListRow title="Remove from event" destructive onPress={confirmRemove} />}
    </BottomSheet>
  );
};
