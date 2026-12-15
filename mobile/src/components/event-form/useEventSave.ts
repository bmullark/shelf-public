import { useCallback } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { CommonActions, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useCreateEventMutation,
  useCreateListMutation,
  useCreateSubListMutation,
  toDatedListPayload,
  useUpdateEventMutation,
  useSetEventOccurrenceMutation,
  needsEditScope,
  eventEditWrites,
  toEventPayload,
  validateEventForm,
  type EventFormState,
  type EventEditScope,
  type OccurrenceRef,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';

const askScope = (title: string): Promise<EventEditScope | null> =>
  new Promise((resolve) =>
    showDialog('Change which events?', `New time for "${title}"`, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'This event', onPress: () => resolve('this') },
      { text: 'All events', onPress: () => resolve('all') },
    ])
  );

interface Args {
  eventId?: string;
  /** Set when editing was opened from one occurrence. */
  occurrence?: OccurrenceRef;
  /** The saved series, hydrated into form shape (edit only). */
  saved: EventFormState | null;
  /** Opened from the list wizard: the new event replaces both the wizard and this form. */
  fromWizard?: boolean;
}

/** Create a one-off event, deadline or recurring event, or update a recurring one. Opened from an occurrence, a time change asks
 *  "This event / All events"; "This event" moves only that occurrence. */
export const useEventSave = ({ eventId, occurrence, saved, fromWizard }: Args) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const openSaved = useCallback(
    (route: { name: 'ListDetail'; params: RootStackParamList['ListDetail'] } | { name: 'EventDetail'; params: RootStackParamList['EventDetail'] }) => {
      if (!fromWizard) {
        if (route.name === 'ListDetail') navigation.replace('ListDetail', route.params);
        else navigation.replace('EventDetail', route.params);
        return;
      }
      navigation.dispatch((state) => {
        const routes = [...state.routes.slice(0, -2), route] as typeof state.routes;
        return CommonActions.reset({ ...state, routes, index: routes.length - 1 });
      });
    },
    [navigation, fromWizard]
  );
  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();
  const [setOccurrence, { isLoading: isMoving }] = useSetEventOccurrenceMutation();
  const [createList, { isLoading: isCreatingList }] = useCreateListMutation();
  const [createSubList, { isLoading: isCreatingSubList }] = useCreateSubListMutation();

  const submit = useCallback(
    async (draft: EventFormState) => {
      const problem = validateEventForm(draft);
      if (problem) {
        showDialog('Almost there', problem);
        return;
      }
      try {
        // One-off or deadline: a dated list (event or project), inside the chosen list when there is one.
        if (!eventId && draft.kind !== 'recurring') {
          const payload = toDatedListPayload(draft);
          const { list } = draft.listId
            ? await createSubList({ parentId: draft.listId, ...payload }).unwrap()
            : await createList(payload).unwrap();
          openSaved({ name: 'ListDetail', params: { listId: list._id } });
          return;
        }
        if (!eventId) {
          const result = await createEvent(toEventPayload(draft)).unwrap();
          openSaved({ name: 'EventDetail', params: { eventId: result.event._id } });
          return;
        }
        const scope = needsEditScope(saved, occurrence, draft) ? await askScope(draft.title) : 'all';
        if (!scope) return;
        const { move, update } = eventEditWrites({ eventId, saved, occurrence, draft, scope });
        if (move) await setOccurrence(move).unwrap();
        if (update) await updateEvent(update).unwrap();
        navigation.goBack();
      } catch (err) {
        console.error('Failed to save event:', err);
        showDialog('Error', 'Could not save the event. Please try again.');
      }
    },
    [eventId, occurrence, saved, createEvent, updateEvent, setOccurrence, createList, createSubList, navigation, openSaved]
  );

  return { submit, isSaving: isCreating || isUpdating || isMoving || isCreatingList || isCreatingSubList };
};
