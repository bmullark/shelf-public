import { partitionProjectTasks, projectSummaryLabel, subListOf, subListProgressLabel, topLevelLists, type Task } from '@indy-kitty/shared';

describe('sub-lists', () => {
  const summary = { _id: 'web', name: 'Wedding website', done: 3, total: 7 };

  it('reads the summary the API returns, not a bare id', () => {
    expect(subListOf({ subList: summary } as Task)).toEqual(summary);
    expect(subListOf({ subList: 'web' } as Task)).toBeNull();
    expect(subListOf({ subList: null } as Task)).toBeNull();
    expect(subListOf({} as Task)).toBeNull();
  });

  it('labels progress, or an empty list', () => {
    expect(subListProgressLabel(summary)).toBe('3/7');
    expect(subListProgressLabel({ done: 0, total: 0 })).toBe('Empty');
  });

  it('keeps lists made inside an event off the Lists tab while the event is there', () => {
    const dinner = { _id: 'dinner', parentList: null };
    const shopping = { _id: 'shop', parentList: 'dinner' };
    const groceries = { _id: 'groceries' };
    expect(topLevelLists([dinner, shopping, groceries])).toEqual([dinner, groceries]);
  });

  it('shows a nested list on its own when its event isn’t visible (e.g. you left it)', () => {
    const mine = { _id: 'mine', parentList: 'dinner' };
    expect(topLevelLists([mine])).toEqual([mine]);
  });

  it('hides lists opened from a row on another of your lists', () => {
    const music = { _id: 'music' };
    const song = { _id: 'song', openedFrom: ['music'] };
    const deeper = { _id: 'deeper', openedFrom: ['song'] };
    expect(topLevelLists([music, song, deeper])).toEqual([music]);
  });

  it('keeps lists that only open each other visible', () => {
    const a = { _id: 'a', openedFrom: ['b'] };
    const b = { _id: 'b', openedFrom: ['a'] };
    expect(topLevelLists([a, b])).toEqual([a, b]);
  });
});

describe('project sections', () => {
  const sub = (id: string, done: number, total: number, type?: string) => ({ _id: id, name: id, type, done, total });
  const tasks = [
    { _id: 'a', state: 'todo', subList: sub('finished', 2, 2) },
    { _id: 'b', state: 'todo', subList: sub('website', 1, 4) },
    { _id: 'c', state: 'todo', subList: sub('launch', 0, 1, 'event') },
    { _id: 'd', state: 'todo', eventSchedule: { frequency: 'weekly' } },
    { _id: 'e', state: 'todo' },
    { _id: 'f', state: 'done' },
  ] as unknown as Task[];

  it('splits lists (unfinished first), events, recurring events and standalone tasks', () => {
    const s = partitionProjectTasks(tasks);
    expect(s.lists.map((l) => l.list._id)).toEqual(['website', 'finished']);
    expect(s.events.map((l) => l.list._id)).toEqual(['launch']);
    expect(s.recurring.map((t) => t._id)).toEqual(['d']);
    expect(s.open.map((t) => t._id)).toEqual(['e']);
    expect(s.done.map((t) => t._id)).toEqual(['f']);
  });

  it('summarises what is in the project', () => {
    expect(projectSummaryLabel(partitionProjectTasks(tasks))).toBe('2 lists · 1 event · 1 open task');
    expect(projectSummaryLabel(partitionProjectTasks([]))).toBe('Nothing here yet');
  });
});
