import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import {
  useGetEventQuery,
  useGetListsQuery,
  eventFormReducer,
  initialEventForm,
  type EventFormState,
  type List,
  type OccurrenceRef,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { useEventSave } from './useEventSave';

type RouteProps = RouteProp<RootStackParamList, 'EventForm'>;

interface EventFormContextValue extends EventFormState {
  patch: (patch: Partial<EventFormState>) => void;
  toggleDay: (day: number) => void;
  lists: List[];
  isEdit: boolean;
  /** Opened from the list wizard's first page: Back returns there and the header names the event. */
  fromWizard: boolean;
  /** New events can switch to recurring, except inside an event (that's a one-off part of it). */
  canRecur: boolean;
  /** Set when editing was opened from one occurrence (time edits ask this vs all). */
  occurrence?: OccurrenceRef;
  isSaving: boolean;
  submit: () => Promise<void>;
}

const EventFormContext = createContext<EventFormContextValue | null>(null);

/** Owns the event draft (useReducer) plus load/save. Field groups read it via
 *  {@link useEventForm}; nothing is prop-drilled. */
export const EventFormProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const route = useRoute<RouteProps>();
  const eventId = route.params?.eventId;
  const occurrence = route.params?.occurrence;
  const params = route.params;
  const fromWizard = Boolean(params?.fromWizard);
  const [state, dispatch] = useReducer(eventFormReducer, params, (p) =>
    initialEventForm({ listId: p?.listId, date: p?.date, recurring: p?.recurring, title: p?.title, description: p?.description })
  );

  const { data: existing } = useGetEventQuery(eventId as string, { skip: !eventId });
  const { data: listsData } = useGetListsQuery();
  const saved = useMemo(
    () => (existing?.event ? eventFormReducer(initialEventForm(), { type: 'hydrate', task: existing.event }) : null),
    [existing?.event]
  );
  const { submit: save, isSaving } = useEventSave({ eventId, occurrence, saved, fromWizard });

  useEffect(() => {
    if (!existing?.event) return;
    dispatch({ type: 'hydrate', task: existing.event });
    if (occurrence) dispatch({ type: 'patch', patch: { startTime: occurrence.startTime } });
  }, [existing?.event, occurrence]);

  const patch = useCallback((p: Partial<EventFormState>) => dispatch({ type: 'patch', patch: p }), []);
  const toggleDay = useCallback((day: number) => dispatch({ type: 'toggleDay', day }), []);

  const submit = useCallback(() => save(state), [save, state]);

  const lists = useMemo(() => (listsData?.lists ?? []).filter((l) => !l.archivedAt), [listsData]);
  const parentIsEvent = lists.find((l) => l._id === params?.listId)?.type === 'event';

  const value = useMemo<EventFormContextValue>(
    () => ({
      ...state,
      patch,
      toggleDay,
      lists,
      isEdit: Boolean(eventId),
      fromWizard,
      canRecur: !eventId && !parentIsEvent,
      occurrence,
      isSaving,
      submit,
    }),
    [state, patch, toggleDay, lists, eventId, parentIsEvent, occurrence, isSaving, submit, fromWizard]
  );

  return <EventFormContext.Provider value={value}>{children}</EventFormContext.Provider>;
};

export const useEventForm = (): EventFormContextValue => {
  const ctx = useContext(EventFormContext);
  if (!ctx) throw new Error('useEventForm must be used within an EventFormProvider');
  return ctx;
};
