import type { DailyPlanItem, Task } from '@indy-kitty/shared';
import { groupPlanItems, otherUsersOn, visiblePlanItems } from './planItems';

const task = (id: string, list?: { _id: string; name: string }, extra: Partial<Task> = {}): Task =>
  ({ _id: id, title: id, list, owner: 'me', assignees: [], ...extra }) as unknown as Task;

const item = (t: Task, status: DailyPlanItem['status'] = 'planned'): DailyPlanItem => ({
  _id: `i-${t._id}`,
  task: t,
  order: 0,
  status,
});

describe('groupPlanItems', () => {
  it('groups several items from one list and keeps singles as rows', () => {
    const home = { _id: 'home', name: 'Home' };
    const { groups, singles } = groupPlanItems([
      item(task('hoover', home)),
      item(task('bins', home)),
      item(task('call mum', { _id: 'todo', name: 'To Do' })),
      item(task('loose')),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ listId: 'home', listName: 'Home' });
    expect(groups[0].items.map((i) => (i.task as Task)._id)).toEqual(['hoover', 'bins']);
    expect(singles.map((i) => (i.task as Task)._id).sort()).toEqual(['call mum', 'loose']);
  });

  it('skips unpopulated tasks', () => {
    expect(groupPlanItems([{ _id: 'x', task: 'id-only', order: 0, status: 'planned' }])).toEqual({ groups: [], singles: [] });
  });
});

describe('visiblePlanItems', () => {
  it('keeps planned, in-progress and completed items', () => {
    const items = [item(task('a')), item(task('b'), 'completed'), item(task('c'), 'skipped')];
    expect(visiblePlanItems(items).map((i) => (i.task as Task)._id)).toEqual(['a', 'b']);
  });
});

describe('otherUsersOn', () => {
  it('lists the owner and assignees other than me, once each', () => {
    const chiara = { _id: 'c', name: 'Chiara' };
    const t = task('t', undefined, { owner: chiara, assignees: [{ _id: 'me', name: 'Me' }, chiara] } as unknown as Partial<Task>);
    expect(otherUsersOn(t, 'me')).toEqual([{ _id: 'c', name: 'Chiara', image_url: undefined }]);
  });
});
