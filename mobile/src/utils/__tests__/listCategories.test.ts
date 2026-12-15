import type { List, ListType, Task } from '@indy-kitty/shared';
import {
  LIST_CATEGORY_ORDER,
  LIST_CATEGORY_META,
  orderedCategories,
  resolveListId,
  listsForCategory,
  groupTasksByList,
  listCategory,
  offersPractice,
} from '../listCategories';

const list = (id: string, name: string, type: ListType): List =>
  ({ _id: id, name, type } as List);

const task = (id: string, title: string, listRef?: unknown, extra: Partial<Task> = {}): Task =>
  ({ _id: id, title, list: listRef, ...extra } as unknown as Task);

describe('taxonomy metadata', () => {
  it('has metadata for every ordered category and none missing', () => {
    for (const type of LIST_CATEGORY_ORDER) {
      expect(LIST_CATEGORY_META[type]).toBeDefined();
      expect(LIST_CATEGORY_META[type].type).toBe(type);
    }
    expect(orderedCategories().map((c) => c.type)).toEqual(LIST_CATEGORY_ORDER);
  });

  it('puts household first (central to the chore-splitting use case)', () => {
    expect(LIST_CATEGORY_ORDER[0]).toBe('household');
  });
});

describe('resolveListId', () => {
  it('handles populated lists, id strings, and missing lists', () => {
    expect(resolveListId({ _id: 'l1' } as List)).toBe('l1');
    expect(resolveListId('l2')).toBe('l2');
    expect(resolveListId(undefined)).toBeNull();
    expect(resolveListId(null as never)).toBeNull();
  });
});

describe('listsForCategory', () => {
  it('filters by type and sorts by name', () => {
    const lists = [
      list('b', 'Bathroom', 'household'),
      list('a', 'Attic', 'household'),
      list('s', 'Groceries', 'shopping'),
    ];
    expect(listsForCategory(lists, 'household').map((l) => l.name)).toEqual(['Attic', 'Bathroom']);
    expect(listsForCategory(lists, 'shopping').map((l) => l._id)).toEqual(['s']);
    expect(listsForCategory(lists, 'workout')).toEqual([]);
  });
});

describe('groupTasksByList', () => {
  const lists = [
    list('kitchen', 'Kitchen', 'household'),
    list('piano', 'Piano', 'hobby'),
  ];

  it('groups tasks under their list, excludes templates, and drops empty lists', () => {
    const tasks = [
      task('t1', 'Wash up', 'kitchen'),
      task('t2', 'Mop floor', { _id: 'kitchen' }),
      task('tmpl', 'Template', 'kitchen', { isTemplate: true }),
      task('t3', 'Practice scales', 'piano'),
    ];
    const groups = groupTasksByList(lists, tasks);
    // household ranks before hobby
    expect(groups.map((g) => g.label)).toEqual(['Kitchen', 'Piano']);
    expect(groups[0].tasks.map((t) => t._id)).toEqual(['t1', 't2']);
    expect(groups[1].tasks.map((t) => t._id)).toEqual(['t3']);
  });

  it('omits unlisted tasks by default', () => {
    const groups = groupTasksByList(lists, [task('x', 'Loose task')]);
    expect(groups).toEqual([]);
  });

  it('collects unlisted tasks into a trailing group when requested', () => {
    const tasks = [task('t1', 'Wash up', 'kitchen'), task('x', 'Loose task')];
    const groups = groupTasksByList(lists, tasks, { includeUnlisted: true });
    expect(groups.map((g) => g.label)).toEqual(['Kitchen', 'Unlisted']);
    expect(groups[1].list).toBeNull();
    expect(groups[1].tasks.map((t) => t._id)).toEqual(['x']);
  });

  it('treats tasks pointing at unknown lists as unlisted', () => {
    const groups = groupTasksByList(lists, [task('t1', 'Ghost', 'deleted-list')], {
      includeUnlisted: true,
    });
    expect(groups.map((g) => g.label)).toEqual(['Unlisted']);
  });
});

describe('learning folds into hobby', () => {
  it('is no longer offered as its own category', () => {
    expect(LIST_CATEGORY_ORDER).not.toContain('learning');
  });

  it('shows legacy learning lists under hobbies', () => {
    expect(listCategory('learning')).toBe('hobby');
    expect(listCategory('project')).toBe('project');
    const lists = [list('a', 'Piano', 'learning'), list('b', 'Music', 'hobby'), list('c', 'Wedding', 'event')];
    expect(listsForCategory(lists, 'hobby').map((l) => l.name)).toEqual(['Music', 'Piano']);
  });

  it('offers practice on hobby and legacy learning lists only', () => {
    expect(offersPractice('hobby')).toBe(true);
    expect(offersPractice('learning')).toBe(true);
    expect(offersPractice('project')).toBe(false);
    expect(offersPractice(undefined)).toBe(false);
  });
});
