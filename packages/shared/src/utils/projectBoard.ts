import type { ProjectSummary, SubListSummary, Task, TaskState } from '../types';
import { subListOf } from './subLists';
import { deadlineTime } from './deadline';

export const BOARD_COLUMNS: { state: TaskState; label: string }[] = [
  { state: 'todo', label: 'To do' },
  { state: 'in_progress', label: 'In progress' },
  { state: 'done', label: 'Done' },
];

const DAY_MS = 86400000;

const taskDeadline = (t: Task) => deadlineTime(t.deadline);

/** Where a list's items put it: done when all are, in progress once any is done, in progress or planned today. */
export const subListState = ({ done, total, active = 0 }: Pick<SubListSummary, 'done' | 'total' | 'active'>): TaskState =>
  total > 0 && done === total ? 'done' : done > 0 || active > 0 ? 'in_progress' : 'todo';

/** A card's column: its state, or for a row that opens a list, its items' state until it's dragged. */
export const boardStateOf = (task: Pick<Task, 'state' | 'subList' | 'boardPinned'>): TaskState => {
  const list = subListOf(task);
  return list && !task.boardPinned ? subListState(list) : task.state;
};

/** Board cards per state: soonest deadline first, then higher priority. Recurring events are left out. */
export function tasksByState(tasks: Task[]): Record<TaskState, Task[]> {
  const out: Record<TaskState, Task[]> = { todo: [], in_progress: [], done: [] };
  for (const t of tasks) if (!t.eventSchedule) out[boardStateOf(t)].push(t);
  const order = (a: Task, b: Task) => taskDeadline(a) - taskDeadline(b) || (b.priority ?? 0) - (a.priority ?? 0);
  out.todo.sort(order);
  out.in_progress.sort(order);
  return out;
}

export function projectSummary(tasks: Task[], now: Date = new Date()): ProjectSummary {
  const { todo, in_progress: inProgress, done } = tasksByState(tasks);
  const open = [...todo, ...inProgress].sort((a, b) => taskDeadline(a) - taskDeadline(b));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekEnd = today + 7 * DAY_MS;
  const total = todo.length + inProgress.length + done.length;
  return {
    total,
    done: done.length,
    inProgress: inProgress.length,
    percent: total ? Math.round((done.length / total) * 100) : 0,
    overdue: open.filter((t) => taskDeadline(t) < today).length,
    dueThisWeek: open.filter((t) => taskDeadline(t) >= today && taskDeadline(t) < weekEnd).length,
    next: open.find((t) => t.deadline && taskDeadline(t) >= today) ?? null,
  };
}
