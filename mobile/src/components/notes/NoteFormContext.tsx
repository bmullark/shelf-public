import React, { createContext, useContext, useMemo, useReducer, useRef } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';
import {
  capturePlanDate,
  captureTaskRequest,
  closedNoteForm,
  noteCreateRequest,
  noteFormReducer,
  noteUpdateRequest,
  useCreateNoteMutation,
  useAddTaskToPlanMutation,
  useCreateTaskMutation,
  useGetTypesQuery,
  useUpdateNoteMutation,
  type List,
  type Note,
  type NoteFormAction,
  type NoteFormState,
  type NoteTarget,
} from '@indy-kitty/shared';
import { NoteFormSheet } from './NoteFormSheet';
import { isFocusType } from '../../utils/focusTimer';

/** What Quick add hands the full task form on "More". */
export interface TaskDraftHandoff {
  title: string;
  listId?: string;
  typeId?: string;
  focusMinutes?: number;
}

interface CaptureOptions {
  /** The day (YYYY-MM-DD) Home is showing: a new task goes on that day's plan unless unticked. */
  planDate?: string;
  /** Opens the full task form, on its second page, with what was typed and picked. */
  onMoreTaskOptions?: (draft: TaskDraftHandoff) => void;
}

interface NoteFormValue {
  /** Home "Add": one sheet for a quick task or a note, starting on whichever was used last. */
  openCapture: (options?: CaptureOptions) => void;
  /** Hands the typed task to the full task form; only set when the opener gave a way there. */
  moreTaskOptions?: () => void;
  /** Task mode can be a Focus task (there's a Focus task type to use). */
  canFocus: boolean;
  /** Start a new note on a list or item; with no list, the form asks which list. */
  openNote: (target?: NoteTarget) => void;
  editNote: (note: Note, list?: List | null) => void;
  form: NoteFormState;
  dispatch: React.Dispatch<NoteFormAction>;
  save: () => Promise<void>;
  saving: boolean;
}

const NoteFormContext = createContext<NoteFormValue | null>(null);

export const useNoteForm = (): NoteFormValue => {
  const value = useContext(NoteFormContext);
  if (!value) throw new Error('useNoteForm must be used inside NoteFormProvider');
  return value;
};

/** App-wide note form (and Home's "Add" sheet): any screen opens it with `openNote` / `editNote` /
 *  `openCapture`. Renders the sheet once. */
export const NoteFormProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [form, dispatch] = useReducer(noteFormReducer, closedNoteForm);
  const [createNote, { isLoading: creating }] = useCreateNoteMutation();
  const [updateNote, { isLoading: updating }] = useUpdateNoteMutation();
  const [createTask, { isLoading: creatingTask }] = useCreateTaskMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const captureOptions = useRef<CaptureOptions>({});
  const { data: typesData } = useGetTypesQuery(undefined, { skip: !form.open });
  const focusTypeId = typesData?.types?.find(isFocusType)?._id;

  const value = useMemo<NoteFormValue>(() => {
    const isTask = form.capture && form.kind === 'task';
    const planDate = capturePlanDate(form);
    const putOnPlan = async (taskId: string, date: string) => {
      try {
        await addTaskToPlan({ taskId, date }).unwrap();
      } catch {
        showDialog('Saved', 'The task is on its list, but it couldn’t be added to the plan.');
      }
    };
    const save = async () => {
      try {
        if (isTask) {
          const { task } = await createTask(captureTaskRequest(form, focusTypeId)).unwrap();
          if (planDate && task?._id) await putOnPlan(task._id, planDate);
        } else if (form.editing) await updateNote(noteUpdateRequest({ ...form, editing: form.editing })).unwrap();
        else await createNote(noteCreateRequest(form)).unwrap();
        dispatch({ type: 'close' });
      } catch (err) {
        console.error(isTask ? 'Failed to create task:' : 'Failed to save note:', err);
        showDialog('Error', isTask ? 'Could not add the task' : 'Could not save the note');
      }
    };
    const { onMoreTaskOptions } = captureOptions.current;
    return {
      openCapture: (options = {}) => {
        captureOptions.current = options;
        dispatch({ type: 'capture', planDate: options.planDate });
      },
      moreTaskOptions: onMoreTaskOptions
        ? () => {
            dispatch({ type: 'close' });
            onMoreTaskOptions({
              title: form.title.trim(),
              listId: form.target.list?._id,
              ...(form.focusMinutes && focusTypeId ? { typeId: focusTypeId, focusMinutes: form.focusMinutes } : {}),
            });
          }
        : undefined,
      canFocus: Boolean(focusTypeId),
      openNote: (target = {}) => dispatch({ type: 'new', target }),
      editNote: (note, list) => dispatch({ type: 'edit', note, list }),
      form,
      dispatch,
      save,
      saving: creating || updating || creatingTask,
    };
  }, [form, createNote, updateNote, createTask, addTaskToPlan, creating, updating, creatingTask, focusTypeId]);

  return (
    <NoteFormContext.Provider value={value}>
      {children}
      <NoteFormSheet />
    </NoteFormContext.Provider>
  );
};
