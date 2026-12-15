import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { List, Note } from '@indy-kitty/shared';
import { NoteFormProvider, useNoteForm, type TaskDraftHandoff } from './NoteFormContext';
import { NotesSection } from './NotesSection';

const mockCreate = jest.fn();
const mockCreateTask = jest.fn();
let mockNotes: Note[] = [];
let mockLists: List[] = [];
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }),
}));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useGetNotesQuery: () => ({ data: { notes: mockNotes } }),
    useGetListsQuery: () => ({ data: { lists: mockLists } }),
    useCreateTaskMutation: () => [(arg: unknown) => ({ unwrap: () => Promise.resolve(mockCreateTask(arg)) }), { isLoading: false }],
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

beforeEach(() => {
  mockNotes = [];
  mockLists = [];
  mockCreate.mockClear();
  mockCreateTask.mockClear();
});

describe('NotesSection (web)', () => {
  it('shows three of a list’s own notes, then the rest; your notes can be edited', () => {
    mockNotes = [1, 2, 3, 4].map((n) => note(n)).concat(note(5, { task: 't1' }));
    render(<NotesSection list={list} />, { wrapper: NoteFormProvider });
    expect(screen.getByRole('heading', { name: 'Notes (4)' })).toBeInTheDocument();
    expect(screen.queryByText('Note 4')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all 4' }));
    expect(screen.getByText('Note 4')).toBeInTheDocument();
    expect(screen.queryByText('Note 5')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Note: Note 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(within(screen.getByRole('dialog')).getByDisplayValue('Note 1')).toBeInTheDocument();
  });

  it('adds a note to an item, sharing it with the list when chosen', async () => {
    render(<NotesSection task="t1" list={list} />, { wrapper: NoteFormProvider });
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    const form = screen.getByRole('dialog');
    fireEvent.change(within(form).getByLabelText('Title'), { target: { value: 'Measured 2.4m' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Everyone on Kitchen (2)' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith({ title: 'Measured 2.4m', body: '', visibility: 'shared', list: 'kitchen', task: 't1' })
    );
  });
});

const todo = { _id: 'todo', name: 'To Do', type: 'standard', isDefault: true, owner: 'me', members: ['me'] } as unknown as List;
const OpenAdd = ({ onMore }: { onMore?: (draft: TaskDraftHandoff) => void }) => {
  const { openCapture } = useNoteForm();
  return <button onClick={() => openCapture({ onMoreTaskOptions: onMore })}>Open add</button>;
};

const kitchen = { ...list, type: 'household' } as unknown as List;

describe('Quick add modal (web)', () => {
  beforeEach(() => {
    mockLists = [todo, kitchen];
  });

  it('adds a quick task to the To Do list, then remembers Note once picked', async () => {
    render(<OpenAdd />, { wrapper: NoteFormProvider });
    fireEvent.click(screen.getByRole('button', { name: 'Open add' }));
    let form = screen.getByRole('dialog');
    expect(within(form).queryByLabelText('Note')).not.toBeInTheDocument();
    fireEvent.change(within(form).getByLabelText('What needs doing?'), { target: { value: 'Call plumber' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Add to list' }));
    await waitFor(() => expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Call plumber', list: 'todo' }));

    fireEvent.click(screen.getByRole('button', { name: 'Open add' }));
    form = screen.getByRole('dialog');
    fireEvent.click(within(form).getByRole('button', { name: 'Note' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open add' }));
    expect(within(screen.getByRole('dialog')).getByLabelText('Note')).toBeInTheDocument();
  });

  it('groups lists by category; "Only me / everyone" only on a shared list', () => {
    render(<OpenAdd />, { wrapper: NoteFormProvider });
    fireEvent.click(screen.getByRole('button', { name: 'Open add' }));
    const form = screen.getByRole('dialog');
    fireEvent.click(within(form).getByRole('button', { name: 'Note' }));
    expect(within(form).queryByText('Who can see this note')).not.toBeInTheDocument();
    const picker = within(form).getByLabelText('List');
    expect(within(picker).getByRole('group', { name: 'Household' })).toBeInTheDocument();
    expect(within(picker).getByRole('group', { name: 'Other' })).toBeInTheDocument();
    fireEvent.change(picker, { target: { value: 'kitchen' } });
    expect(within(form).getByRole('button', { name: 'Everyone on Kitchen (2)' })).toBeInTheDocument();
  });

  it('"More" hands the typed task to the full form', () => {
    const onMore = jest.fn();
    render(<OpenAdd onMore={onMore} />, { wrapper: NoteFormProvider });
    fireEvent.click(screen.getByRole('button', { name: 'Open add' }));
    const form = screen.getByRole('dialog');
    fireEvent.change(within(form).getByLabelText('What needs doing?'), { target: { value: 'Paint fence' } });
    fireEvent.click(within(form).getByRole('button', { name: 'More' }));
    expect(onMore).toHaveBeenCalledWith({ title: 'Paint fence', listId: 'todo' });
  });
});
