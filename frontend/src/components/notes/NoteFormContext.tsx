import { createContext, ReactNode, useContext, useMemo, useReducer, useRef } from 'react';
import {
  captureTaskRequest,
  closedNoteForm,
  noteCreateRequest,
  noteFormReducer,
  noteUpdateRequest,
  useCreateNoteMutation,
  useCreateTaskMutation,
  useUpdateNoteMutation,
  type List,
  type Note,
  type NoteFormAction,
  type NoteFormState,
  type NoteTarget,
} from '@indy-kitty/shared';
import { alertDialog } from '../ui';
import { NoteFormModal } from './NoteFormModal';

/** What Quick add hands the full task form on "More". */
export interface TaskDraftHandoff {
  title: string;
  listId?: string;
}

interface CaptureOptions {
  /** Opens the full task form, on its second page, with what was typed and picked. */
  onMoreTaskOptions?: (draft: TaskDraftHandoff) => void;
}

interface NoteFormValue {
  /** Home "Add": one modal for a quick task or a note, starting on whichever was used last. */
  openCapture: (options?: CaptureOptions) => void;
  /** Hands the typed task to the full task form; only set when the opener gave a way there. */
  moreTaskOptions?: () => void;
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

/** App-wide note form (and Home's "Add" modal): any page opens it with `openNote` / `editNote` /
 *  `openCapture`. Renders the modal once. */
export const NoteFormProvider = ({ children }: { children: ReactNode }) => {
  const [form, dispatch] = useReducer(noteFormReducer, closedNoteForm);
  const [createNote, { isLoading: creating }] = useCreateNoteMutation();
  const [updateNote, { isLoading: updating }] = useUpdateNoteMutation();
  const [createTask, { isLoading: creatingTask }] = useCreateTaskMutation();
  const captureOptions = useRef<CaptureOptions>({});

  const value = useMemo<NoteFormValue>(() => {
    const isTask = form.capture && form.kind === 'task';
    const save = async () => {
      try {
        if (isTask) await createTask(captureTaskRequest(form)).unwrap();
        else if (form.editing) await updateNote(noteUpdateRequest({ ...form, editing: form.editing })).unwrap();
        else await createNote(noteCreateRequest(form)).unwrap();
        dispatch({ type: 'close' });
      } catch {
        await alertDialog(isTask ? 'Could not add the task' : 'Could not save the note');
      }
    };
    const { onMoreTaskOptions } = captureOptions.current;
    return {
      openCapture: (options = {}) => {
        captureOptions.current = options;
        dispatch({ type: 'capture' });
      },
      moreTaskOptions: onMoreTaskOptions
        ? () => {
            dispatch({ type: 'close' });
            onMoreTaskOptions({ title: form.title.trim(), listId: form.target.list?._id });
          }
        : undefined,
      openNote: (target = {}) => dispatch({ type: 'new', target }),
      editNote: (note, list) => dispatch({ type: 'edit', note, list }),
      form,
      dispatch,
      save,
      saving: creating || updating || creatingTask,
    };
  }, [form, createNote, updateNote, createTask, creating, updating, creatingTask]);

  return (
    <NoteFormContext.Provider value={value}>
      {children}
      <NoteFormModal />
    </NoteFormContext.Provider>
  );
};
