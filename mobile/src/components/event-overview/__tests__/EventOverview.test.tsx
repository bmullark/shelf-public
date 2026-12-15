import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import type { List, Note, Task, User } from '@indy-kitty/shared';
import { EventOverview } from '../EventOverview';
import { NoteFormProvider } from '../../notes';

const mockNavigate = jest.fn();
let mockMe = 'me';
let mockNotes: Note[] = [];
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }) }));
jest.mock('../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: mockMe } } }) }));
jest.mock('../../guest-list/GuestListPanel', () => ({ GuestListPanel: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useSetEventAttendanceMutation: mutation,
    useAddEventPeopleMutation: mutation,
    useRemoveEventPersonMutation: mutation,
    useSetEventAdminMutation: mutation,
    useCreateSubListMutation: mutation,
    useCreateGuestListMutation: mutation,
    useCreateTaskMutation: mutation,
    useAddTaskToPlanMutation: mutation,
    useUpdateTaskMutation: mutation,
    useCompleteTaskMutation: mutation,
    useGetContactsQuery: () => ({ data: { contacts: [] } }),
    useGetGroupsQuery: () => ({ data: { groups: [] } }),
    useGetNotesQuery: () => ({ data: { notes: mockNotes } }),
    useCreateNoteMutation: mutation,
    useGetTypesQuery: () => ({ data: { types: [] } }),
    useUpdateNoteMutation: mutation,
    useDeleteNoteMutation: mutation,
  };
});

const u = (id: string, name: string) => ({ _id: id, name } as User);
const event = {
  _id: 'dinner',
  name: 'Declan’s dinner',
  type: 'event',
  owner: u('me', 'Brian'),
  members: [u('friend', 'Aoife')],
  admins: [],
  attendance: [{ user: 'friend', status: 'invited' }],
  deadline: new Date(2026, 11, 13, 19).toISOString(),
  settings: {},
} as unknown as List;
const tasks = [
  { _id: 't1', title: 'Shopping', state: 'todo', subList: { _id: 's1', name: 'Dinner shopping', type: 'shopping', done: 1, total: 4 } },
  { _id: 't2', title: 'Practise toast', state: 'todo', recurrence: 'weekly' },
  { _id: 't3', title: 'Book table', state: 'todo' },
] as unknown as Task[];

const renderEvent = (ui: React.ReactElement) => render(ui, { wrapper: NoteFormProvider });

beforeEach(() => {
  mockMe = 'me';
  mockNotes = [];
  mockNavigate.mockClear();
});

describe('EventOverview', () => {
  it('shows lists, build-up and tasks; the header’s avatars open the people and their replies', () => {
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    expect(screen.getByText('Dinner shopping')).toBeTruthy();
    expect(screen.getByText('Build-up (1)')).toBeTruthy();
    expect(screen.getByText('Tasks (1)')).toBeTruthy();
    expect(screen.getByText('Practise toast')).toBeTruthy();
    expect(screen.getByText('Book table')).toBeTruthy();
    expect(screen.queryByText('Organiser')).toBeNull();
    fireEvent.press(screen.getByLabelText('People on the event'));
    expect(screen.getByText('Organiser')).toBeTruthy();
    expect(screen.getByText('Invited')).toBeTruthy();
  });

  it('the header shows the description and no reply count; a group event shows the group instead of faces', () => {
    const { rerender } = renderEvent(<EventOverview event={{ ...event, description: 'Bring a dessert' }} tasks={tasks} />);
    expect(screen.getByText('Bring a dessert')).toBeTruthy();
    expect(screen.queryByText(/going/)).toBeNull();
    rerender(<EventOverview event={{ ...event, group: { _id: 'g', name: 'Book club' } } as List} tasks={tasks} />);
    fireEvent.press(screen.getByText('Book club'));
    expect(screen.getByText('Organiser')).toBeTruthy();
  });

  it('the + menu offers a task, a list, an event inside this one, or people', () => {
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    fireEvent.press(screen.getByLabelText('Add to event'));
    expect(screen.getByText('Task')).toBeTruthy();
    expect(screen.queryByText('Build-up task')).toBeNull();
    fireEvent.press(screen.getByText('People'));
    expect(screen.getByText('Add people')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Add to event'));
    fireEvent.press(screen.getByText('Event'));
    expect(mockNavigate).toHaveBeenCalledWith('EventForm', { listId: 'dinner' });
  });

  it('the list form has the kind and who sees it; admins can add a guest list', () => {
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    fireEvent.press(screen.getByLabelText('Add to event'));
    fireEvent.press(screen.getByText('List'));
    expect(screen.getByText('Shopping')).toBeTruthy();
    expect(screen.getByText('Guest list')).toBeTruthy();
    expect(screen.getByText('Everyone on the event')).toBeTruthy();
    fireEvent.press(screen.getByText('Shopping'));
    expect(screen.getByDisplayValue('Declan’s dinner shopping')).toBeTruthy();
  });

  it('an invited person sees the RSVP prompt and can only add private lists', () => {
    mockMe = 'friend';
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    expect(screen.getByText('You’re invited. Are you going?')).toBeTruthy();
    expect(screen.queryByLabelText('Edit event')).toBeNull();
    fireEvent.press(screen.getByLabelText('Add to event'));
    expect(screen.queryByText('People')).toBeNull();
    fireEvent.press(screen.getByText('List'));
    expect(screen.queryByText('Everyone on the event')).toBeNull();
    expect(screen.queryByText('Guest list')).toBeNull();
    expect(screen.getByText('Only me')).toBeTruthy();
  });

  it('shows the event’s notes collapsed to their titles; tap one to read it', () => {
    mockNotes = [
      { _id: 'n1', title: 'Rain forecast', body: 'Bring a coat', author: { _id: 'friend', name: 'Aoife' }, list: 'dinner', task: null, workoutSession: null, visibility: 'shared', createdAt: new Date().toISOString(), updatedAt: '' },
    ];
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    expect(screen.getByText('Notes (1)')).toBeTruthy();
    expect(screen.queryByText('Bring a coat')).toBeNull();
    fireEvent.press(screen.getByLabelText('Note: Rain forecast'));
    expect(screen.getByText('Bring a coat')).toBeTruthy();
    expect(screen.getByText('Delete')).toBeTruthy();
    expect(screen.queryByText('Edit')).toBeNull();
  });

  it('the + menu adds a note, private by default, naming who a shared one reaches', () => {
    renderEvent(<EventOverview event={event} tasks={tasks} />);
    fireEvent.press(screen.getByLabelText('Add to event'));
    fireEvent.press(screen.getByText('Note'));
    expect(screen.getByText('New note')).toBeTruthy();
    expect(screen.getByText('Only me')).toBeTruthy();
    expect(screen.getByText('Everyone on Declan’s dinner (2)')).toBeTruthy();
  });
});
