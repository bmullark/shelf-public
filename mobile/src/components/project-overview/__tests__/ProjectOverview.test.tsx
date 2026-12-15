import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import type { List, Task, User } from '@indy-kitty/shared';
import { ProjectOverview } from '../ProjectOverview';
import { NoteFormProvider } from '../../notes';

const mockNavigate = jest.fn();
const mockCreateTask = jest.fn((_arg: unknown) => ({ unwrap: () => Promise.resolve({}) }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }) }));
jest.mock('../../../store/hooks', () => ({ useAppSelector: (fn: (s: unknown) => unknown) => fn({ auth: { user: { _id: 'me' } } }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('../../list-detail/ListMembersSheet', () => ({ ListMembersSheet: () => null }));
jest.mock('../../lists/ListActionsSheet', () => ({ ListActionsSheet: () => null }));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useCreateSubListMutation: mutation,
    useCreateTaskMutation: () => [mockCreateTask, { isLoading: false }],
    useUpdateTaskMutation: mutation,
    useCompleteTaskMutation: mutation,
    useAddTaskToPlanMutation: mutation,
    useGetListQuery: () => ({
      isLoading: false,
      data: {
        list: { _id: 'web', name: 'Website' },
        tasks: [
          { _id: 'w1', title: 'Pick a domain', state: 'todo' },
          { _id: 'w2', title: 'Sketch homepage', state: 'done' },
        ],
      },
    }),
    useGetNotesQuery: () => ({ data: { notes: [] } }),
    useCreateNoteMutation: mutation,
    useUpdateNoteMutation: mutation,
    useDeleteNoteMutation: mutation,
    useGetTypesQuery: () => ({ data: { types: [] } }),
  };
});

const project = { _id: 'reno', name: 'Kitchen reno', type: 'project', owner: { _id: 'me', name: 'Me' } as User, members: [], settings: {} } as unknown as List;
const tasks = [
  { _id: 't1', title: 'Website', state: 'todo', subList: { _id: 'web', name: 'Website', type: 'standard', done: 1, total: 2 } },
  { _id: 't2', title: 'Get quotes', state: 'todo' },
  { _id: 't3', title: 'Measure walls', state: 'done' },
] as unknown as Task[];

const renderProject = () => render(<ProjectOverview project={project} tasks={tasks} />, { wrapper: NoteFormProvider });

beforeEach(() => {
  mockNavigate.mockClear();
  mockCreateTask.mockClear();
});

describe('ProjectOverview', () => {
  it('shows lists collapsed with progress, apart from the standalone tasks', () => {
    renderProject();
    expect(screen.getByText('1 list · 1 open task')).toBeTruthy();
    expect(screen.getByText('Lists (1)')).toBeTruthy();
    expect(screen.getByText('1/2')).toBeTruthy();
    expect(screen.queryByText('Pick a domain')).toBeNull();
    expect(screen.getByText('Tasks (1)')).toBeTruthy();
    expect(screen.queryByText('Add list')).toBeNull();
    expect(screen.queryByText('Add task')).toBeNull();
    expect(screen.getByText('Get quotes')).toBeTruthy();
    expect(screen.queryByText('Measure walls')).toBeNull();
    fireEvent.press(screen.getByText('Show 1 done'));
    expect(screen.getByText('Measure walls')).toBeTruthy();
  });

  it('expands a list to its open items, adds one inline, and opens the full list', () => {
    renderProject();
    fireEvent.press(screen.getByLabelText('List: Website, 1/2'));
    expect(screen.getByText('Pick a domain')).toBeTruthy();
    expect(screen.queryByText('Sketch homepage')).toBeNull();
    fireEvent.changeText(screen.getByLabelText('New item: Add to Website'), 'Write copy');
    fireEvent(screen.getByLabelText('New item: Add to Website'), 'submitEditing');
    expect(mockCreateTask).toHaveBeenCalledWith({ title: 'Write copy', list: 'web' });
    fireEvent.press(screen.getByText('Open list'));
    expect(mockNavigate).toHaveBeenCalledWith('ListDetail', { listId: 'web' });
  });

  it('the + menu matches the event’s: task, note, list, event', () => {
    renderProject();
    fireEvent.press(screen.getByLabelText('Add to project'));
    expect(screen.getByText('Add to Kitchen reno')).toBeTruthy();
    expect(screen.getByText('Task')).toBeTruthy();
    expect(screen.getByText('Note')).toBeTruthy();
    fireEvent.press(screen.getByText('List'));
    expect(screen.getByText('New list')).toBeTruthy();
    expect(screen.getByText('Shopping')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Add to project'));
    fireEvent.press(screen.getByText('Event'));
    expect(mockNavigate).toHaveBeenCalledWith('EventForm', { listId: 'reno' });
  });
});
