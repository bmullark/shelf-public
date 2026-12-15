import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { List, Note, Task, User } from '@indy-kitty/shared';
import { EventOverview } from './EventOverview';
import { NoteFormProvider } from '../notes';

let mockMe = 'me';
let mockNotes: Note[] = [];
const mockCreateSubList = jest.fn();
const mockSetAttendance = jest.fn();
const ok = (value: unknown = {}) => ({ unwrap: () => Promise.resolve(value) });
const mutation = (fn = jest.fn()) => () => [fn, { isLoading: false }];

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: mockMe } } }),
}));
jest.mock('../TaskItem', () => ({ TaskItem: ({ task }: { task: Task }) => <span>{task.title}</span> }));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useCreateSubListMutation: () => [mockCreateSubList, { isLoading: false }],
  useSetEventAttendanceMutation: () => [mockSetAttendance, { isLoading: false }],
  useSetEventAdminMutation: mutation(),
  useRemoveEventPersonMutation: mutation(),
  useAddEventPeopleMutation: mutation(),
  useCreateGuestListMutation: mutation(),
  useCreateTaskMutation: mutation(),
  useUpdateListMutation: mutation(),
  useDeleteListMutation: mutation(),
  useGetContactsQuery: () => ({ data: { contacts: [] } }),
  useGetGroupsQuery: () => ({ data: { groups: [] } }),
  useGetNotesQuery: () => ({ data: { notes: mockNotes } }),
  useGetListsQuery: () => ({ data: { lists: [] } }),
  useCreateNoteMutation: mutation(),
  useUpdateNoteMutation: mutation(),
  useDeleteNoteMutation: mutation(),
}));

const u = (id: string, name: string) => ({ _id: id, name }) as User;
const event = {
  _id: 'dinner',
  name: 'Declan’s dinner',
  type: 'event',
  owner: u('me', 'Brian'),
  members: [u('declan', 'Declan'), u('aoife', 'Aoife')],
  admins: [],
  attendance: [
    { user: 'declan', status: 'going' },
    { user: 'aoife', status: 'invited' },
  ],
  deadline: new Date(2026, 11, 13, 19).toISOString(),
  settings: {},
} as unknown as List;
const tasks = [
  { _id: 't1', title: 'Book a table', state: 'todo' },
  { _id: 't2', title: 'Training run', state: 'todo', recurrence: 'weekly' },
  { _id: 't3', title: 'What I’m bringing', isPrivate: true, subList: { _id: 'mine', name: 'What I’m bringing', type: 'standard', done: 0, total: 2 } },
] as Task[];

const renderPage = () =>
  render(
    <MemoryRouter>
      <EventOverview event={event} tasks={tasks} />
    </MemoryRouter>,
    { wrapper: NoteFormProvider }
  );

beforeEach(() => {
  mockMe = 'me';
  mockNotes = [];
  mockCreateSubList.mockReset().mockReturnValue(ok());
  mockSetAttendance.mockReset().mockReturnValue(ok({ list: event }));
});

describe('EventOverview (web)', () => {
  it('shows the event’s lists, build-up and tasks; the header’s avatars open the people', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Declan’s dinner' })).toBeInTheDocument();
    expect(screen.getByText('0/2 · only you')).toBeInTheDocument();
    expect(screen.getByText('Repeats weekly until the event')).toBeInTheDocument();
    expect(screen.getByText('Book a table')).toBeInTheDocument();
    expect(screen.queryByText('Your reply')).not.toBeInTheDocument();
    expect(screen.queryByText('Organiser')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'People on the event' }));
    const people = screen.getByRole('dialog');
    expect(within(people).getByText('2 going · 1 invited')).toBeInTheDocument();
    expect(within(people).getByText('Organiser')).toBeInTheDocument();
  });

  it('the header shows the description and no reply count; a group event shows the group instead of faces', () => {
    const { rerender } = render(
      <MemoryRouter>
        <EventOverview event={{ ...event, description: 'Bring a dessert' }} tasks={tasks} />
      </MemoryRouter>,
      { wrapper: NoteFormProvider }
    );
    expect(screen.getByText('Bring a dessert')).toBeInTheDocument();
    expect(screen.queryByText(/going/)).not.toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <EventOverview event={{ ...event, group: { _id: 'g', name: 'Book club' } } as List} tasks={tasks} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'People on the event' })).toHaveTextContent('Book club');
  });

  it('lets the organiser add a shared shopping list named after the event', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    const menu = screen.getByRole('dialog');
    expect(within(menu).getAllByRole('button', { name: /^(Task|List|Event|People)/ })).toHaveLength(4);
    fireEvent.click(within(menu).getByRole('button', { name: /^List/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Shopping' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Declan’s dinner shopping');
    expect(screen.getByRole('button', { name: 'Guest list' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add list' }));
    await waitFor(() =>
      expect(mockCreateSubList).toHaveBeenCalledWith({ parentId: 'dinner', name: 'Declan’s dinner shopping', description: '', type: 'shopping', isPrivate: false })
    );
  });

  it('an invitee can only add private lists, and confirms before declining', async () => {
    mockMe = 'aoife';
    renderPage();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /^People/ })).not.toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^List/ }));
    const form = screen.getByRole('dialog');
    expect(within(form).getByRole('button', { name: 'Only me' })).toBeInTheDocument();
    expect(within(form).queryByRole('button', { name: 'Everyone on the event' })).not.toBeInTheDocument();
    expect(within(form).queryByRole('button', { name: 'Guest list' })).not.toBeInTheDocument();
    fireEvent.click(within(form).getByRole('button', { name: 'Close' }));

    expect(screen.getByText('You’re invited. Are you going?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Can’t go' }));
    expect(mockSetAttendance).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Can’t go' }));
    await waitFor(() => expect(mockSetAttendance).toHaveBeenCalledWith({ listId: 'dinner', status: 'declined' }));
  });

  it('shows the event’s notes collapsed to titles, and adds one from the Add menu', () => {
    mockNotes = [
      { _id: 'n1', title: 'Rain forecast', body: 'Bring a coat', author: { _id: 'aoife', name: 'Aoife' }, list: 'dinner', task: null, workoutSession: null, visibility: 'shared', createdAt: new Date().toISOString(), updatedAt: '' },
    ];
    renderPage();
    expect(screen.getByRole('heading', { name: 'Notes (1)' })).toBeInTheDocument();
    expect(screen.queryByText('Bring a coat')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Note: Rain forecast' }));
    const card = screen.getByText('Bring a coat').closest('li')!;
    expect(within(card).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Note/ }));
    const form = screen.getByRole('dialog');
    expect(within(form).getByText('New note')).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Only me' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(form).getByRole('button', { name: 'Everyone on Declan’s dinner (3)' })).toBeInTheDocument();
  });
});
