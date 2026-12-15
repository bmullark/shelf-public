import { fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { boardStateOf, deadlineDate, projectSummary, subListState, tasksByState, type Task } from '@indy-kitty/shared';
import { useListLayout } from '../../pages/ListDetail/useListLayout';
import { ProjectBoard } from './ProjectBoard';
import { ProjectSummary } from './ProjectSummary';
import { ListTaskRow } from '../../pages/ListDetail/ListTaskRow';

jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useUpdateTaskMutation: () => [jest.fn()],
  useCreateTaskMutation: () => [jest.fn()],
  useGetListQuery: () => ({ isLoading: false, data: { tasks: [{ _id: 'c1', title: 'Pick a domain', state: 'todo' }] } }),
}));

const NOW = new Date(2026, 11, 10, 12);
const day = (offset: number) => new Date(2026, 11, 10 + offset, 9).toISOString();
const task = (title: string, state: Task['state'], extra: Partial<Task> = {}) =>
  ({ _id: title, title, state, assignees: [], ...extra }) as Task;

const TASKS = [
  task('Later', 'todo', { deadline: day(20) }),
  task('Soon', 'todo', { deadline: day(2) }),
  task('Late', 'in_progress', { deadline: day(-1) }),
  task('Shipped', 'done'),
  task('Standup', 'todo', { eventSchedule: {} as Task['eventSchedule'] }),
];

describe('tasksByState', () => {
  it('buckets by state, soonest deadline first, without recurring events', () => {
    const cols = tasksByState(TASKS);
    expect(cols.todo.map((t) => t.title)).toEqual(['Soon', 'Later']);
    expect(cols.in_progress.map((t) => t.title)).toEqual(['Late']);
    expect(cols.done.map((t) => t.title)).toEqual(['Shipped']);
  });
});

describe('projectSummary', () => {
  it('counts progress, overdue and the week ahead', () => {
    expect(projectSummary(TASKS, NOW)).toMatchObject({
      total: 4,
      done: 1,
      inProgress: 1,
      percent: 25,
      overdue: 1,
      dueThisWeek: 1,
      next: expect.objectContaining({ title: 'Soon' }),
    });
  });

  it('is empty-safe', () => {
    expect(projectSummary([], NOW)).toMatchObject({ total: 0, percent: 0, next: null });
  });
});

describe('epoch-string deadlines (how Task.deadline is stored)', () => {
  const epoch = (offset: number) => String(new Date(Date.now() + offset * 86400000).setHours(9, 0, 0, 0));

  it('parse from epoch ms or ISO, and nothing else', () => {
    expect(deadlineDate('1765756800000')?.getTime()).toBe(1765756800000);
    expect(deadlineDate('2026-12-10T09:00:00.000Z')?.toISOString()).toBe('2026-12-10T09:00:00.000Z');
    expect(deadlineDate(null)).toBeNull();
    expect(deadlineDate('')).toBeNull();
    expect(deadlineDate('soon')).toBeNull();
  });

  it('sort and count in the summary', () => {
    const tasks = [task('Later', 'todo', { deadline: epoch(20) }), task('Late', 'todo', { deadline: epoch(-1) }), task('Soon', 'todo', { deadline: epoch(1) })];
    expect(tasksByState(tasks).todo.map((t) => t.title)).toEqual(['Late', 'Soon', 'Later']);
    expect(projectSummary(tasks)).toMatchObject({ overdue: 1, dueThisWeek: 1, next: expect.objectContaining({ title: 'Soon' }) });
  });

  it('read as a day on board cards and list rows', () => {
    render(<MemoryRouter><ProjectBoard tasks={[task('Soon', 'todo', { deadline: epoch(1) })]} /></MemoryRouter>);
    expect(screen.getByText('Tomorrow')).toBeInTheDocument();
    render(<MemoryRouter><ul><ListTaskRow task={task('Bins', 'todo', { deadline: epoch(0) })} /></ul></MemoryRouter>);
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.queryByText(/Invalid Date|NaN/)).toBeNull();
  });
});

describe('lists on the board', () => {
  const sub = (done: number, total: number, active = 0) => ({ _id: 'web', name: 'Website', done, total, active });

  it('follow their items: done when all are, in progress once one is done or planned today', () => {
    expect(subListState(sub(0, 3))).toBe('todo');
    expect(subListState(sub(1, 3))).toBe('in_progress');
    expect(subListState(sub(0, 3, 1))).toBe('in_progress');
    expect(subListState(sub(3, 3))).toBe('done');
    expect(subListState(sub(0, 0))).toBe('todo');
  });

  it('stay where they were dragged, whatever their items do', () => {
    expect(boardStateOf({ state: 'todo', subList: sub(1, 3) })).toBe('in_progress');
    expect(boardStateOf({ state: 'todo', subList: sub(1, 3), boardPinned: true })).toBe('todo');
    expect(boardStateOf({ state: 'in_progress' })).toBe('in_progress');
  });

  it('sit in their column and expand to show their items', () => {
    const website = task('Website', 'todo', { subList: sub(1, 2) });
    render(<MemoryRouter><ProjectBoard tasks={[website]} /></MemoryRouter>);
    const inProgress = screen.getByRole('region', { name: 'In progress' });
    const card = within(inProgress).getByRole('button', { name: 'List: Website, 1/2' });
    expect(screen.queryByText('Pick a domain')).toBeNull();
    fireEvent.click(card);
    expect(screen.getByText('Pick a domain')).toBeInTheDocument();
  });
});

describe('ProjectBoard', () => {
  it('shows a column per state with its cards linking to the task', () => {
    render(<MemoryRouter><ProjectBoard tasks={TASKS} onAdd={jest.fn()} /></MemoryRouter>);
    const inProgress = screen.getByRole('region', { name: 'In progress' });
    expect(within(inProgress).getByRole('link', { name: /Late/ })).toHaveAttribute('href', '/tasks/Late');
    expect(within(screen.getByRole('region', { name: 'To do' })).getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Add to To do' })).toBeInTheDocument();
    expect(screen.queryByText('Standup')).not.toBeInTheDocument();
  });

  it('summarises progress', () => {
    render(<ProjectSummary tasks={TASKS} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
    expect(screen.getByText('1 of 4')).toBeInTheDocument();
  });
});

describe('useListLayout', () => {
  const at = (url: string) =>
    function Wrapper({ children }: { children: ReactNode }) {
      return <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>;
    };

  it('opens projects on the board, other lists on the list, and honours ?view', () => {
    expect(renderHook(() => useListLayout('project'), { wrapper: at('/lists/1') }).result.current[0]).toBe('board');
    expect(renderHook(() => useListLayout('household'), { wrapper: at('/lists/1') }).result.current[0]).toBe('list');
    expect(renderHook(() => useListLayout('project'), { wrapper: at('/lists/1?view=list') }).result.current[0]).toBe('list');
    expect(renderHook(() => useListLayout('shopping'), { wrapper: at('/lists/1?view=board') }).result.current[0]).toBeNull();
  });
});
