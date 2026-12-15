import type { List, Task, TaskSort, TaskState, TaskTableFilters, User } from '../types';
import { deadlineTime } from './deadline';

export const DEFAULT_TASK_FILTERS: TaskTableFilters = { q: '', state: 'open', list: null, mine: false };
export const DEFAULT_TASK_SORT: TaskSort = { key: 'deadline', dir: 'asc' };

export const TASK_STATE_LABELS: Record<TaskState, string> = { todo: 'To do', in_progress: 'In progress', done: 'Done' };
const STATE_ORDER: Record<TaskState, number> = { todo: 0, in_progress: 1, done: 2 };

const idOf = (ref: unknown): string | null =>
  !ref ? null : typeof ref === 'string' ? ref : ((ref as { _id?: string })._id ?? null);

export const taskListOf = (task: Task): Pick<List, '_id' | 'name'> | null =>
  task.list && typeof task.list === 'object' ? (task.list as List) : null;

export const taskAssigneeNames = (task: Task): string[] =>
  (task.assignees as (User | string)[]).filter((a): a is User => typeof a === 'object').map((a) => a.name);

export const taskAssigneeIds = (task: Task): string[] =>
  (task.assignees as (User | string)[]).map(idOf).filter((id): id is string => !!id);

/** People a task can be given to: the viewer first, then everyone already on it or in the viewer's contacts, by name. */
export function assigneeOptions(task: Task, me: User | null | undefined, contacts: User[]): User[] {
  const byId = new Map<string, User>();
  for (const a of task.assignees as (User | string)[]) if (typeof a === 'object') byId.set(a._id, a);
  for (const c of contacts) if (!byId.has(c._id)) byId.set(c._id, c);
  if (me) byId.delete(me._id);
  const others = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  return me ? [me, ...others] : others;
}

/** The lists the tasks belong to, by name, for the list filter. */
export function listsOfTasks(tasks: Task[]): Pick<List, '_id' | 'name'>[] {
  const byId = new Map<string, Pick<List, '_id' | 'name'>>();
  for (const t of tasks) {
    const list = taskListOf(t);
    if (list) byId.set(list._id, list);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Recurring events are left out: they live on the calendar, not in the task table. */
/** A programme's exercises are sub-tasks of its sessions; they're logged in the workout, not ticked off here. */
export const isWorkoutExercise = (t: Task) => !!t.parent && typeof t.list === 'object' && t.list?.type === 'workout';

export function filterTasks(tasks: Task[], f: TaskTableFilters, userId: string | undefined): Task[] {
  const q = f.q.trim().toLowerCase();
  return tasks.filter((t) => {
    if (t.eventSchedule || isWorkoutExercise(t)) return false;
    if (f.state === 'open' ? t.state === 'done' : f.state !== 'all' && t.state !== f.state) return false;
    if (f.list && idOf(t.list) !== f.list) return false;
    if (f.mine && !(t.assignees as unknown[]).some((a) => idOf(a) === userId)) return false;
    return !q || t.title.toLowerCase().includes(q) || (taskListOf(t)?.name.toLowerCase().includes(q) ?? false);
  });
}

const compareBy: Record<TaskSort['key'], (a: Task, b: Task) => number> = {
  title: (a, b) => a.title.localeCompare(b.title),
  list: (a, b) => (taskListOf(a)?.name ?? '').localeCompare(taskListOf(b)?.name ?? ''),
  state: (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state],
  deadline: (a, b) => deadlineTime(a.deadline) - deadlineTime(b.deadline),
};

/** Sorts a copy. Tasks without a deadline stay last in either direction. */
export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...tasks].sort((a, b) => {
    if (sort.key === 'deadline' && !a.deadline !== !b.deadline) return a.deadline ? -1 : 1;
    return sign * compareBy[sort.key](a, b) || a.title.localeCompare(b.title);
  });
}
