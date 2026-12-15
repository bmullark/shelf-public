import type { List, ProjectSections, SubListSummary, Task } from '../types';

/** The list a task opens, when the API returned it with progress (null if none or hidden). */
export const subListOf = (task: Pick<Task, 'subList'>): SubListSummary | null =>
  task.subList && typeof task.subList !== 'string' ? task.subList : null;

/** "3/7", or "Empty" for a list with nothing on it yet. */
export const subListProgressLabel = ({ done, total }: Pick<SubListSummary, 'done' | 'total'>): string =>
  total === 0 ? 'Empty' : `${done}/${total}`;

/**
 * The lists to show in a Lists tab: only top-level ones. A list made inside another
 * (`parentList`, an event's shopping list) or opened from a row on another of your
 * lists (`openedFrom`, a hobby's project) is reached from that parent's page. If you
 * can't see the parent any more, the list shows on its own so it's never lost, and
 * lists that only open each other (A opens B, B opens A) both stay visible.
 */
export const topLevelLists = <T extends Pick<List, '_id' | 'parentList' | 'openedFrom'>>(lists: T[]): T[] => {
  const ids = new Set(lists.map((l) => l._id));
  const parentsOf = (l: T) =>
    [l.parentList, ...(l.openedFrom ?? [])].filter((p): p is string => Boolean(p) && p !== l._id && ids.has(p as string));

  const children = new Map<string, string[]>();
  for (const l of lists) for (const p of parentsOf(l)) children.set(p, [...(children.get(p) ?? []), l._id]);

  const roots = lists.filter((l) => parentsOf(l).length === 0).map((l) => l._id);
  const reached = new Set(roots);
  const queue = [...roots];
  while (queue.length) {
    for (const child of children.get(queue.shift() as string) ?? []) {
      if (!reached.has(child)) {
        reached.add(child);
        queue.push(child);
      }
    }
  }
  return lists.filter((l) => parentsOf(l).length === 0 || !reached.has(l._id));
};

const isFinished = ({ done, total }: SubListSummary) => total > 0 && done === total;

/** A project's page: its lists, its events, then the tasks that stand on their own. */
export const partitionProjectTasks = <T extends Pick<Task, 'subList' | 'eventSchedule' | 'state'>>(tasks: T[]): ProjectSections<T> => {
  const out: ProjectSections<T> = { lists: [], events: [], recurring: [], open: [], done: [] };
  for (const task of tasks) {
    const list = subListOf(task);
    if (list) (list.type === 'event' ? out.events : out.lists).push({ task, list });
    else if (task.eventSchedule) out.recurring.push(task);
    else (task.state === 'done' ? out.done : out.open).push(task);
  }
  out.lists.sort((a, b) => Number(isFinished(a.list)) - Number(isFinished(b.list)));
  return out;
};

/** "3 lists · 5 open tasks": what's in a project at a glance. */
export const projectSummaryLabel = ({ lists, events, open }: Pick<ProjectSections<unknown>, 'lists' | 'events' | 'open'>): string => {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const parts = [
    lists.length ? plural(lists.length, 'list') : null,
    events.length ? plural(events.length, 'event') : null,
    open.length ? plural(open.length, 'open task') : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Nothing here yet';
};
