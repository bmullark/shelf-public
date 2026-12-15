import React, { createContext, useContext, useEffect, useReducer, useState } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  deadlineToIso,
  useCreateListMutation,
  useGetListsQuery,
  useCreateTaskMutation,
  useCreateWorkoutSession,
  useGetGroupsQuery,
  useGetListQuery,
  useUpdateListMutation,
  type Group,
  type List,
  type ListFormDraft,
  type ListType,
  type WorkoutBuilderState,
  eventTimesToIso,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import type { WorkoutSetup } from '../workout/builder';
import { initialListForm, LIST_FORM_STEPS, listFormReducer, quotaValue, type ListFormAction } from './listFormReducer';

type ListFormRoute = RouteProp<{ CreateListWizard: { listId?: string; initialType?: ListType; groupId?: string } }, 'CreateListWizard'>;

interface ListFormValue extends ListFormDraft {
  dispatch: React.Dispatch<ListFormAction>;
  patch: (patch: Partial<ListFormDraft>) => void;
  isEditing: boolean;
  isSaving: boolean;
  groups: Group[];
  /** Your lists, for "Belongs to". */
  lists: List[];
  steps: typeof LIST_FORM_STEPS;
  /** Workout lists branch off to the session-vs-programme choice, then the builder. */
  workoutSetup: WorkoutSetup | 'choose' | null;
  setWorkoutSetup: (v: WorkoutSetup | 'choose' | null) => void;
  next: () => void;
  save: () => Promise<void>;
  createProgramme: () => Promise<void>;
  createWorkout: (state: WorkoutBuilderState) => Promise<void>;
  close: () => void;
}

const ListFormContext = createContext<ListFormValue | null>(null);

export const useListForm = (): ListFormValue => {
  const value = useContext(ListFormContext);
  if (!value) throw new Error('useListForm must be used inside ListFormProvider');
  return value;
};

/** Draft state and save logic for creating or editing a list. */
export const ListFormProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<ListFormRoute>();
  const listId = route.params?.listId;
  const [state, dispatch] = useReducer(listFormReducer, {
    ...initialListForm(route.params?.initialType),
    groupId: route.params?.groupId ?? null,
  });
  const [workoutSetup, setWorkoutSetup] = useState<WorkoutSetup | 'choose' | null>(null);

  const [createList, { isLoading: isCreating }] = useCreateListMutation();
  const [updateList, { isLoading: isUpdating }] = useUpdateListMutation();
  const [createTask, { isLoading: isCreatingTasks }] = useCreateTaskMutation();
  const { data: listsData } = useGetListsQuery();
  const { createSession } = useCreateWorkoutSession();
  const { data: groupsData } = useGetGroupsQuery();
  const { data: existing } = useGetListQuery(listId || '', { skip: !listId });

  useEffect(() => {
    if (existing) dispatch({ type: 'load', list: existing.list, tasks: existing.tasks });
  }, [existing]);

  const isEditing = Boolean(listId);
  const close = () => navigation.goBack();

  const lists = (listsData?.lists ?? []).filter((l) => !l.archivedAt && l.type !== 'guests');

  // An event has a start and end; any other list just a deadline (with an optional time).
  const datesOf = (isEvent: boolean) => (isEvent ? eventTimesToIso(state) : { ...deadlineToIso({ deadline: state.deadline, time: state.deadlineTime }), endsAt: null });

  /** A new list of any type but Event (a new event is made on the event form). */
  const createNew = async (): Promise<string> => {
    const { list } = await createList({
      name: state.name.trim(),
      description: state.description.trim(),
      ...datesOf(false),
      groupId: state.groupId ?? undefined,
      type: state.type,
      settings: { weeklyQuota: quotaValue(state.weeklyQuota) },
    }).unwrap();
    return list._id;
  };

  /** After page 1, a type with its own wizard goes there; the rest go on to Items. */
  const next = () => {
    const fromDetails = state.step === 'details' && !isEditing;
    if (fromDetails && state.type === 'workout') setWorkoutSetup('choose');
    else if (fromDetails && state.type === 'event')
      navigation.navigate('EventForm', { title: state.name.trim(), description: state.description.trim(), fromWizard: true });
    else dispatch({ type: 'next' });
  };

  const save = async () => {
    const isEvent = state.type === 'event';
    try {
      let savedId = listId;
      if (isEditing && listId) {
        const dates = datesOf(isEvent);
        await updateList({
          id: listId,
          data: isEvent
            ? { name: state.name.trim(), description: state.description.trim(), ...dates }
            : { name: state.name.trim(), description: state.description.trim(), ...dates, groupId: state.groupId, settings: { weeklyQuota: quotaValue(state.weeklyQuota) } },
        }).unwrap();
      } else {
        savedId = await createNew();
      }
      for (const item of state.items.filter((i) => !i.isExisting)) {
        await createTask({
          title: item.title,
          description: item.description,
          list: savedId,
          assignees: item.assignedTo,
          sharedCompletion: item.mandatory,
          templateRef: item.templateId,
        }).unwrap();
      }
      close();
    } catch (err) {
      console.error('Failed to save list:', err);
      showDialog('Could not save the list', 'Please check your connection and try again.');
    }
  };

  // A programme is an (initially empty) workout List; open it so the user adds sessions.
  const createProgramme = async () => {
    try {
      const { list } = await createList({
        name: state.name.trim(),
        description: state.description.trim(),
        type: 'workout',
        settings: { workout: { kind: 'programme' } },
      }).unwrap();
      navigation.replace('WorkoutPhase', { phaseId: list._id });
    } catch (err) {
      console.error('Failed to create programme:', err);
      showDialog('Error', 'Failed to create programme. Please try again.');
    }
  };

  const createWorkout = async (builderState: WorkoutBuilderState) => {
    try {
      await createSession(builderState);
      close();
    } catch (err) {
      console.error('Failed to create workout:', err);
      showDialog('Error', 'Failed to create workout. Please try again.');
    }
  };

  const value: ListFormValue = {
    ...state,
    dispatch,
    patch: (patch) => dispatch({ type: 'patch', patch }),
    isEditing,
    isSaving: isCreating || isUpdating || isCreatingTasks,
    groups: groupsData?.groups ?? [],
    lists,
    steps: LIST_FORM_STEPS,
    workoutSetup,
    setWorkoutSetup,
    next,
    save,
    createProgramme,
    createWorkout,
    close,
  };

  return <ListFormContext.Provider value={value}>{children}</ListFormContext.Provider>;
};
