import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { List, Task } from '@indy-kitty/shared';
import { NoteFormProvider } from '../../components/notes';
import { ListView } from './ListView';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me' } } }),
}));
jest.mock('../../components/ListSettingsModal', () => ({ ListSettingsModal: () => null }));
jest.mock('../../components/CreateTaskWizard', () => ({ CreateTaskWizard: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <p>Task wizard</p> : null) }));
jest.mock('../../components/ListActions', () => ({ ListActionsModal: () => null }));
jest.mock('@indy-kitty/shared', () => {
  const mutation = () => [jest.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }];
  return {
    ...jest.requireActual('@indy-kitty/shared'),
    useUpdateListMutation: mutation,
    useResetShoppingListMutation: mutation,
    useUpdateTaskMutation: mutation,
    useCreateTaskMutation: mutation,
    useCreateSubListMutation: mutation,
    useCreateNoteMutation: mutation,
    useUpdateNoteMutation: mutation,
    useDeleteNoteMutation: mutation,
    useGetNotesQuery: () => ({ data: { notes: [] } }),
    useGetListsQuery: () => ({ data: { lists: [] } }),
    useGetListQuery: () => ({ isLoading: false, data: { tasks: [] } }),
    useGetListQuotaStatusQuery: () => ({ data: { items: [{ list: { _id: 'l1' }, quota: 3, completedThisWeek: 2, remaining: 1 }] } }),
    useGetListTemplateQuery: () => ({
      data: { template: { rooms: [{ key: 'kitchen', name: 'Kitchen', icon: '🍳' }], suggestedTasks: [{ key: 'counters', room: 'kitchen' }] } },
    }),
  };
});

const list = (type: List['type']) => ({ _id: 'l1', name: 'Kitchen reno', type, owner: 'me', members: [], settings: {} }) as unknown as List;
const tasks = [
  { _id: 't1', title: 'Get quotes', state: 'todo', assignees: [] },
  { _id: 't2', title: 'Measure walls', state: 'done', assignees: [] },
  { _id: 't3', title: 'Website', state: 'todo', assignees: [], subList: { _id: 'web', name: 'Website', done: 0, total: 2 } },
] as unknown as Task[];

const renderList = (type: List['type']) =>
  render(
    <MemoryRouter initialEntries={[`/lists/l1?view=list`]}>
      <ListView list={list(type)} tasks={tasks} noteCounts={{}} refetch={jest.fn()} />
    </MemoryRouter>,
    { wrapper: NoteFormProvider },
  );

describe('ListView (web)', () => {
  it('summarises the list and shows open items in one card, lists as cards, done folded', () => {
    renderList('standard');
    expect(screen.getByText('1 list · 1 open item')).toBeInTheDocument();
    const todo = screen.getByRole('region', { name: 'To do (2)' });
    expect(within(todo).getByText('Get quotes')).toBeInTheDocument();
    expect(within(todo).getByRole('button', { name: 'List: Website, 0/2' })).toBeInTheDocument();
    expect(screen.queryByText('Measure walls')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show 1 done' }));
    expect(screen.getByText('Measure walls')).toBeInTheDocument();
  });

  it('one + opens "Add to …": item, note, list, and an event on projects', () => {
    renderList('project');
    fireEvent.click(screen.getByRole('button', { name: 'Add to Kitchen reno' }));
    const menu = screen.getByRole('dialog');
    ['Item', 'Note', 'List', 'Event'].forEach((o) => expect(within(menu).getByText(o)).toBeInTheDocument());
    fireEvent.click(within(menu).getByText('Item'));
    expect(screen.getByText('Task wizard')).toBeInTheDocument();
  });

  it('a to-do list has no Event option', () => {
    renderList('standard');
    fireEvent.click(screen.getByRole('button', { name: 'Add to Kitchen reno' }));
    expect(within(screen.getByRole('dialog')).queryByText('Event')).not.toBeInTheDocument();
  });
});

describe('ListView (web) household', () => {
  it('groups open chores by room', () => {
    const chores = [
      { _id: 'c1', title: 'Wipe counters', state: 'todo', assignees: [], listTemplateType: 'household-chores', listTemplateTaskKey: 'counters' },
      { _id: 'c2', title: 'Water plants', state: 'todo', assignees: [], listTemplateType: 'household-chores' },
    ] as unknown as Task[];
    render(
      <MemoryRouter>
        <ListView list={list('household')} tasks={chores} noteCounts={{}} refetch={jest.fn()} />
      </MemoryRouter>,
      { wrapper: NoteFormProvider },
    );
    expect(within(screen.getByRole('region', { name: '🍳 Kitchen (1)' })).getByText('Wipe counters')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'General (1)' })).getByText('Water plants')).toBeInTheDocument();
  });
});

describe('ListView (web) hobby', () => {
  it('shows the weekly target', () => {
    const hobby = { ...list('hobby'), settings: { weeklyQuota: 3 } } as List;
    render(
      <MemoryRouter>
        <ListView list={hobby} tasks={[]} noteCounts={{}} refetch={jest.fn()} />
      </MemoryRouter>,
      { wrapper: NoteFormProvider },
    );
    expect(screen.getByText('2 of 3 this week')).toBeInTheDocument();
    expect(screen.getByText('1 to go')).toBeInTheDocument();
  });
});
