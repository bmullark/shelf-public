import React from 'react';
import { Pressable, Text } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { List, Note } from '@indy-kitty/shared';
import { NoteFormProvider, useNoteForm, type TaskDraftHandoff } from '../NoteFormContext';
import { NotesSection } from '../NotesSection';

const mockCreate = jest.fn();
const mockCreateTask = jest.fn((arg: { title: string }) => ({ task: { _id: 'new-task', ...arg } }));
const mockAddToPlan = jest.fn();
let mockNotes: Note[] = [];
let mockLists: List[] = [];
jest.mock('../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: 'me' } } }) }));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useGetNotesQuery: () => ({ data: { notes: mockNotes } }),
    useGetListsQuery: () => ({ data: { lists: mockLists } }),
    useGetTypesQuery: () => ({ data: { types: [{ _id: 'focus-type', name: 'Focus', itemType: 'focus' }] } }),
    useCreateTaskMutation: () => [(arg: { title: string }) => ({ unwrap: () => Promise.resolve(mockCreateTask(arg)) }), { isLoading: false }],
    useAddTaskToPlanMutation: () => [(arg: unknown) => ({ unwrap: () => Promise.resolve(mockAddToPlan(arg)) })],
    useCreateNoteMutation: () => [(arg: unknown) => ({ unwrap: () => Promise.resolve(mockCreate(arg)) }), { isLoading: false }],
    useUpdateNoteMutation: mutation,
    useDeleteNoteMutation: mutation,
  };
});

const list = { _id: 'kitchen', name: 'Kitchen', owner: 'owner', members: ['owner', 'me'], admins: ['owner'] } as unknown as List;
const note = (n: number, extra: Partial<Note> = {}): Note => ({
  _id: `n${n}`,
  title: `Note ${n}`,
  body: `Body ${n}`,
  author: { _id: 'me', name: 'Me' },
  list: 'kitchen',
  task: null,
  workoutSession: null,
  visibility: 'private',
  createdAt: new Date().toISOString(),
  updatedAt: '',
  ...extra,
});

const renderSection = (ui: React.ReactElement) => render(ui, { wrapper: NoteFormProvider });

beforeEach(() => {
  mockNotes = [];
  mockLists = [];
  mockCreate.mockClear();
  mockCreateTask.mockClear();
  mockAddToPlan.mockClear();
});

describe('NotesSection', () => {
  it('hides on a list with no notes, leaving item notes to their items', () => {
    mockNotes = [note(1, { task: 't1' })];
    renderSection(<NotesSection list={list} />);
    expect(screen.queryByText(/Notes/)).toBeNull();
  });

  it('shows three titles, then the rest on "Show all"; your own notes can be edited', () => {
    mockNotes = [1, 2, 3, 4].map((n) => note(n));
    renderSection(<NotesSection list={list} />);
    expect(screen.getByText('Notes (4)')).toBeTruthy();
    expect(screen.queryByText('Note 4')).toBeNull();
    fireEvent.press(screen.getByText('Show all 4'));
    expect(screen.getByText('Note 4')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Note: Note 1'));
    expect(screen.getByText('Body 1')).toBeTruthy();
    fireEvent.press(screen.getByText('Edit'));
    expect(screen.getByText('Edit note')).toBeTruthy();
    expect(screen.getByDisplayValue('Note 1')).toBeTruthy();
  });

  it('lets a member read someone else’s shared note without edit or delete', () => {
    mockNotes = [note(1, { author: { _id: 'owner', name: 'Sam' }, visibility: 'shared' })];
    renderSection(<NotesSection list={list} />);
    fireEvent.press(screen.getByLabelText('Note: Note 1'));
    expect(screen.getByText(/Sam ·/)).toBeTruthy();
    expect(screen.queryByText('Edit')).toBeNull();
    expect(screen.queryByText('Delete')).toBeNull();
  });

  it('on an item, always shows and adds the note to that item', async () => {
    renderSection(<NotesSection task="t1" list={list} />);
    fireEvent.press(screen.getByText('Add note'));
    fireEvent.changeText(screen.getByLabelText('Note title'), 'Measured 2.4m');
    fireEvent.press(screen.getByText('Save'));
    await screen.findByText('Notes');
    expect(mockCreate).toHaveBeenCalledWith({ title: 'Measured 2.4m', body: '', visibility: 'private', list: 'kitchen', task: 't1' });
  });
});

const todo = { _id: 'todo', name: 'To Do', type: 'standard', isDefault: true, owner: 'me', members: ['me'] } as unknown as List;
const PLAN_DATE = '2026-12-14';
const OpenAdd = ({ onMore, planDate }: { onMore?: (draft: TaskDraftHandoff) => void; planDate?: string }) => {
  const { openCapture } = useNoteForm();
  return (
    <Pressable onPress={() => openCapture({ onMoreTaskOptions: onMore, planDate })}>
      <Text>Open add</Text>
    </Pressable>
  );
};

const kitchen = { ...list, type: 'household' } as unknown as List;

describe('Quick add sheet', () => {
  beforeEach(() => {
    mockLists = [todo, kitchen];
  });

  it('starts on Task: Save puts a title on the To Do list and on that day’s plan', async () => {
    renderSection(<OpenAdd planDate={PLAN_DATE} />);
    fireEvent.press(screen.getByText('Open add'));
    expect(screen.queryByLabelText('Note text')).toBeNull();
    expect(screen.queryByText('Add to list')).toBeNull();
    expect(screen.getByText(/Add to the plan for/)).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText('Task title'), 'Call plumber');
    fireEvent.press(screen.getByText('Save'));
    await waitFor(() => expect(mockAddToPlan).toHaveBeenCalledWith({ taskId: 'new-task', date: PLAN_DATE }));
    expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Call plumber', list: 'todo' });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('unticking the plan box keeps the task off the plan', async () => {
    renderSection(<OpenAdd planDate={PLAN_DATE} />);
    fireEvent.press(screen.getByText('Open add'));
    fireEvent.press(screen.getByText(/Add to the plan for/));
    fireEvent.changeText(screen.getByLabelText('Task title'), 'Someday');
    fireEvent.press(screen.getByText('Save'));
    await waitFor(() => expect(mockCreateTask).toHaveBeenCalled());
    expect(mockAddToPlan).not.toHaveBeenCalled();
  });

  it('Focus: pick a time and it reads "Focus - 25 min"; the task is a Focus task with that time', async () => {
    renderSection(<OpenAdd />);
    fireEvent.press(screen.getByText('Open add'));
    expect(screen.queryByText(/20 min timer/)).toBeNull();
    fireEvent.changeText(screen.getByLabelText('Task title'), 'Write report');
    fireEvent.press(screen.getByText('Focus'));
    fireEvent.press(screen.getByText('25 min'));
    expect(screen.getByText('Focus - 25 min')).toBeTruthy();
    fireEvent.press(screen.getByText('Save'));
    await waitFor(() =>
      expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Write report', list: 'todo', type: 'focus-type', metadata: { targetMinutes: 25 } })
    );
  });

  it('the List field opens the lists, grouped by category; "Only me / everyone" shows only on a shared list', () => {
    renderSection(<OpenAdd />);
    fireEvent.press(screen.getByText('Open add'));
    fireEvent.press(screen.getByText('Note'));
    expect(screen.queryByText('Only me')).toBeNull();
    fireEvent.press(screen.getByLabelText('List: To Do'));
    expect(screen.getByText('Choose a list')).toBeTruthy();
    expect(screen.queryByLabelText('Note title')).toBeNull();
    expect(screen.getByText('Household')).toBeTruthy();
    expect(screen.getByText('Other')).toBeTruthy();
    fireEvent.press(screen.getByText('Kitchen'));
    expect(screen.getByText('Only me')).toBeTruthy();
    expect(screen.getByText('Everyone on Kitchen (2)')).toBeTruthy();
  });

  it('switches to Note, and opens on Note next time', async () => {
    renderSection(<OpenAdd />);
    fireEvent.press(screen.getByText('Open add'));
    fireEvent.press(screen.getByText('Note'));
    fireEvent.changeText(screen.getByLabelText('Note title'), 'Rain');
    fireEvent.press(screen.getByText('Save'));
    await waitFor(() => expect(mockCreate).toHaveBeenCalledWith({ title: 'Rain', body: '', visibility: 'private', list: 'todo' }));
    fireEvent.press(screen.getByText('Open add'));
    expect(screen.getByLabelText('Note text')).toBeTruthy();
  });

  it('"More" hands the typed task, list and focus time to the full form', () => {
    const onMore = jest.fn();
    renderSection(<OpenAdd onMore={onMore} />);
    fireEvent.press(screen.getByText('Open add'));
    fireEvent.changeText(screen.getByLabelText('Task title'), 'Paint fence');
    fireEvent.press(screen.getByText('Focus'));
    fireEvent.press(screen.getByText('45 min'));
    fireEvent.press(screen.getByText('More'));
    expect(onMore).toHaveBeenCalledWith({ title: 'Paint fence', listId: 'todo', typeId: 'focus-type', focusMinutes: 45 });
  });
});
