import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DEFAULT_TASK_FILTERS, assigneeOptions, dayKeyForValue, filterTasks, listsOfTasks, sortTasks, type Task, type User } from '@indy-kitty/shared';
import { TaskList } from './TaskList';

const mockUpdate = jest.fn();
const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString();
const home = { _id: 'home', name: 'Home' };
const work = { _id: 'work', name: 'Work' };
const mockTasks = [
  { _id: 'a', title: 'Bins', state: 'todo', list: home, assignees: [{ _id: 'me', name: 'Sam' }], deadline: day(3) },
  { _id: 'b', title: 'Report', state: 'in_progress', list: work, assignees: [], deadline: day(-2) },
  { _id: 'c', title: 'Taxes', state: 'done', list: work, assignees: [{ _id: 'me', name: 'Sam' }] },
  { _id: 'd', title: 'Dishes', state: 'todo', list: home, assignees: [] },
  { _id: 'e', title: 'Yoga class', state: 'todo', list: home, assignees: [], eventSchedule: {} },
] as unknown as Task[];

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me', name: 'Sam' } } }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetTasksQuery: () => ({ data: { tasks: mockTasks }, isLoading: false }),
  useUpdateTaskMutation: () => [mockUpdate, { isLoading: false }],
  useGetContactsQuery: () => ({ data: { contacts: [{ _id: 'kim', name: 'Kim' }, { _id: 'ali', name: 'Ali' }] } }),
}));

const titles = (tasks: Task[]) => tasks.map((t) => t.title);

describe('task table helpers', () => {
  it('filters open tasks by default and leaves out recurring events', () => {
    expect(titles(filterTasks(mockTasks, DEFAULT_TASK_FILTERS, 'me'))).toEqual(['Bins', 'Report', 'Dishes']);
  });

  it('leaves out a programme’s exercises but keeps its sessions', () => {
    const gym = { _id: 'gym', name: 'Gym', type: 'workout' };
    const rows = [
      { _id: 's', title: 'Session A', state: 'todo', list: gym, assignees: [] },
      { _id: 'x', title: 'Calf Raise', state: 'todo', list: gym, parent: 's', assignees: [] },
      { _id: 'y', title: 'Milk', state: 'todo', list: { ...home, type: 'shopping' }, parent: 'p', assignees: [] },
    ] as unknown as Task[];
    expect(titles(filterTasks(rows, DEFAULT_TASK_FILTERS, 'me'))).toEqual(['Session A', 'Milk']);
  });

  it('filters by state, list, assignee and search', () => {
    expect(titles(filterTasks(mockTasks, { ...DEFAULT_TASK_FILTERS, state: 'done' }, 'me'))).toEqual(['Taxes']);
    expect(titles(filterTasks(mockTasks, { ...DEFAULT_TASK_FILTERS, state: 'all', list: 'work' }, 'me'))).toEqual(['Report', 'Taxes']);
    expect(titles(filterTasks(mockTasks, { ...DEFAULT_TASK_FILTERS, state: 'all', mine: true }, 'me'))).toEqual(['Bins', 'Taxes']);
    expect(titles(filterTasks(mockTasks, { ...DEFAULT_TASK_FILTERS, q: 'wor' }, 'me'))).toEqual(['Report']);
  });

  it('sorts by deadline with undated tasks last either way', () => {
    expect(titles(sortTasks(mockTasks.slice(0, 4), { key: 'deadline', dir: 'asc' }))).toEqual(['Report', 'Bins', 'Dishes', 'Taxes']);
    expect(titles(sortTasks(mockTasks.slice(0, 4), { key: 'deadline', dir: 'desc' }))).toEqual(['Bins', 'Report', 'Dishes', 'Taxes']);
    expect(titles(sortTasks(mockTasks.slice(0, 4), { key: 'list', dir: 'asc' }))).toEqual(['Bins', 'Dishes', 'Report', 'Taxes']);
  });

  it('offers the viewer first, then assignees and contacts by name, once each', () => {
    const task = { assignees: [{ _id: 'zed', name: 'Zed' }, { _id: 'me', name: 'Sam' }] } as unknown as Task;
    const me = { _id: 'me', name: 'Sam' } as User;
    const names = assigneeOptions(task, me, [{ _id: 'kim', name: 'Kim' }, { _id: 'zed', name: 'Zed' }] as never).map((p) => p.name);
    expect(names).toEqual(['Sam', 'Kim', 'Zed']);
  });

  it('lists the lists, by name', () => {
    expect(listsOfTasks(mockTasks).map((l) => l.name)).toEqual(['Home', 'Work']);
  });
});

describe('TaskList', () => {
  beforeEach(() => mockUpdate.mockReturnValue({ unwrap: () => Promise.resolve({}) }));

  const renderAt = (url = '/tasks') =>
    render(
      <MemoryRouter initialEntries={[url]}>
        <TaskList />
      </MemoryRouter>,
    );
  const rowTitles = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('link')[0].textContent);

  it('shows open tasks, soonest due first', () => {
    renderAt();
    expect(rowTitles()).toEqual(['Report', 'Bins', 'Dishes']);
    expect(screen.getByText('3 of 5')).toBeInTheDocument();
  });

  it('filters from the toolbar and reads filters from the URL', () => {
    renderAt('/tasks?state=all&list=work');
    expect(rowTitles()).toEqual(['Report', 'Taxes']);
    fireEvent.click(screen.getByLabelText('Assigned to me'));
    expect(rowTitles()).toEqual(['Taxes']);
  });

  it('sorts when a column header is clicked, and flips on a second click', () => {
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: 'Task' }));
    expect(rowTitles()).toEqual(['Bins', 'Dishes', 'Report']);
    fireEvent.click(screen.getByRole('button', { name: /Task/ }));
    expect(rowTitles()).toEqual(['Report', 'Dishes', 'Bins']);
    expect(screen.getByRole('columnheader', { name: /Task/ })).toHaveAttribute('aria-sort', 'descending');
  });

  it('changes a task’s state inline', () => {
    renderAt();
    fireEvent.change(screen.getByLabelText('State of Bins'), { target: { value: 'done' } });
    expect(mockUpdate).toHaveBeenCalledWith({ id: 'a', data: { state: 'done' } });
  });

  it('edits and clears a due date inline', () => {
    renderAt();
    const bins = screen.getByLabelText('Due date of Bins');
    fireEvent.change(bins, { target: { value: '2030-01-02' } });
    const [[{ id, data }]] = mockUpdate.mock.calls.slice(-1);
    expect(id).toBe('a');
    expect(dayKeyForValue(data.deadline)).toBe('2030-01-02');
    fireEvent.change(bins, { target: { value: '' } });
    expect(mockUpdate).toHaveBeenLastCalledWith({ id: 'a', data: { deadline: null } });
    expect(screen.getByLabelText('Due date of Report (overdue)')).toBeInTheDocument();
  });

  it('changes who’s on a task inline, keeping at least one person', () => {
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: 'Assignees of Bins: Me' }));
    const panel = screen.getByRole('group', { name: 'Who’s on Bins?' });
    expect(within(panel).getAllByRole('checkbox').map((c) => c.parentElement?.textContent)).toEqual(['Me (Sam)', 'Ali', 'Kim']);
    expect(within(panel).getByLabelText('Me (Sam)')).toBeDisabled();

    fireEvent.click(within(panel).getByLabelText('Kim'));
    expect(mockUpdate).toHaveBeenLastCalledWith({ id: 'a', data: { assignees: ['me', 'kim'] } });
    expect(screen.getByRole('button', { name: 'Assignees of Bins: Me, Kim' })).toBeInTheDocument();
    expect(within(panel).getByLabelText('Me (Sam)')).toBeEnabled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Who’s on Bins?' })).not.toBeInTheDocument();
  });

  it('offers to clear filters when nothing matches', () => {
    renderAt('/tasks?q=zzz');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(rowTitles()).toEqual(['Report', 'Bins', 'Dishes']);
  });
});
