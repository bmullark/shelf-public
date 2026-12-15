import { act, render, renderHook, screen } from '@testing-library/react';
import { dayDelta, listMovePatch, shiftDays, taskDeadlineOnDay, taskMovePatch, type List, type Task } from '@indy-kitty/shared';
import { CalendarChip, CalendarDnd } from './CalendarDnd';
import { useMovableCalendar } from './useMovableCalendar';
import { occurrenceChip, taskChip } from './chipModel';

const mockUpdateTask = jest.fn();
const mockUpdateList = jest.fn();
let mockCalendar: { lists: List[]; tasks: Task[]; occurrences: [] } = { lists: [], tasks: [], occurrences: [] };
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetCalendarQuery: () => ({ data: mockCalendar, isFetching: false }),
  useUpdateTaskMutation: () => [mockUpdateTask],
  useUpdateListMutation: () => [mockUpdateList],
}));

const at = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min);

describe('calendar move helpers', () => {
  it('shifts epoch-ms and ISO values by local days, keeping time and format', () => {
    const epoch = String(at(2026, 12, 10, 18, 30).getTime());
    expect(shiftDays(epoch, 2)).toBe(String(at(2026, 12, 12, 18, 30).getTime()));
    const iso = at(2026, 12, 10, 9).toISOString();
    expect(shiftDays(iso, -3)).toBe(at(2026, 12, 7, 9).toISOString());
  });

  it('keeps the wall-clock time across a DST change', () => {
    const before = at(2027, 3, 27, 9).toISOString();
    expect(new Date(shiftDays(before, 2)).getHours()).toBe(9);
  });

  it('counts days between keys across months', () => {
    expect(dayDelta('2026-12-30', '2027-01-02')).toBe(3);
    expect(dayDelta('2026-12-10', '2026-12-08')).toBe(-2);
  });

  it('sets a task deadline to a day: keeps its time, starts a new one at midnight, clears on empty', () => {
    const due = String(at(2026, 12, 10, 17, 0).getTime());
    expect(taskDeadlineOnDay(due, '2026-12-15')).toBe(String(at(2026, 12, 15, 17, 0).getTime()));
    expect(taskDeadlineOnDay(undefined, '2026-12-15')).toBe(String(at(2026, 12, 15).getTime()));
    expect(taskDeadlineOnDay(due, '')).toBeNull();
  });

  it('moves a task’s start with its deadline and an event’s end with its start', () => {
    const task = { deadline: String(at(2026, 12, 10).getTime()), startTime: String(at(2026, 12, 9).getTime()) };
    expect(taskMovePatch(task, 1)).toEqual({ deadline: String(at(2026, 12, 11).getTime()), startTime: String(at(2026, 12, 10).getTime()) });
    expect(taskMovePatch({}, 1)).toEqual({});
    const trip = { deadline: at(2026, 12, 12).toISOString(), endsAt: at(2026, 12, 14).toISOString() };
    expect(listMovePatch(trip, 7)).toEqual({ deadline: at(2026, 12, 19).toISOString(), endsAt: at(2026, 12, 21).toISOString() });
  });
});

describe('useMovableCalendar', () => {
  const task = { _id: 't1', title: 'Dentist', deadline: String(at(2026, 12, 10, 9).getTime()) } as Task;
  const range = { from: '2026-12-01', to: '2026-12-31' };

  beforeEach(() => {
    mockCalendar = { lists: [], tasks: [task], occurrences: [] };
  });

  it('shows the move straight away and saves it', async () => {
    mockUpdateTask.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    const { result } = renderHook(() => useMovableCalendar(range));
    await act(async () => result.current.move({ kind: 'task', task }, 2));
    expect(result.current.calendar.tasks[0].deadline).toBe(String(at(2026, 12, 12, 9).getTime()));
    expect(mockUpdateTask).toHaveBeenCalledWith({ id: 't1', data: { deadline: String(at(2026, 12, 12, 9).getTime()) } });
  });

  it('rolls back when the server refuses', async () => {
    mockUpdateTask.mockReturnValue({ unwrap: () => Promise.reject(new Error('403')) });
    const { result } = renderHook(() => useMovableCalendar(range));
    await act(async () => result.current.move({ kind: 'task', task }, 2));
    expect(result.current.calendar.tasks[0].deadline).toBe(task.deadline);
  });
});

describe('CalendarChip', () => {
  const task = { _id: 't1', title: 'Dentist', deadline: String(at(2026, 12, 10, 9).getTime()) } as Task;
  const occurrence = {
    occurrenceDate: '2026-12-10',
    start: at(2026, 12, 10, 11).toISOString(),
    event: { _id: 'e1', title: 'Piano lesson' },
  } as Parameters<typeof occurrenceChip>[0];

  it('is draggable only inside CalendarDnd, and never for a recurring occurrence', () => {
    const { rerender } = render(<CalendarChip chip={taskChip(task)} dayKey="2026-12-10" onOpen={jest.fn()} />);
    expect(screen.getByRole('button', { name: /Dentist/ })).not.toHaveAttribute('aria-roledescription');

    rerender(
      <CalendarDnd onMove={jest.fn()}>
        <CalendarChip chip={taskChip(task)} dayKey="2026-12-10" onOpen={jest.fn()} />
        <CalendarChip chip={occurrenceChip(occurrence)} dayKey="2026-12-10" onOpen={jest.fn()} />
      </CalendarDnd>,
    );
    expect(screen.getByRole('button', { name: /Dentist/ })).toHaveAttribute('aria-roledescription', 'draggable');
    expect(screen.getByRole('button', { name: /Piano lesson/ })).not.toHaveAttribute('aria-roledescription');
  });

  it('still opens on click', () => {
    const onOpen = jest.fn();
    render(
      <CalendarDnd onMove={jest.fn()}>
        <CalendarChip chip={taskChip(task)} dayKey="2026-12-10" onOpen={onOpen} />
      </CalendarDnd>,
    );
    screen.getByRole('button', { name: /Dentist/ }).click();
    expect(onOpen).toHaveBeenCalled();
  });
});
