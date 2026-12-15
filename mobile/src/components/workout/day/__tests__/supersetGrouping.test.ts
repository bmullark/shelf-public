import type { Task } from '@indy-kitty/shared';
import { groupBySuperset } from '../supersetGrouping';

const ex = (id: string, setGroup?: string): Task =>
  ({ _id: id, title: id, metadata: setGroup ? { workout: { setGroup } } : {} } as Task);

const shape = (groups: ReturnType<typeof groupBySuperset>) =>
  groups.map((g) => ({ isSuperset: g.isSuperset, ids: g.exercises.map((e) => e._id) }));

describe('groupBySuperset', () => {
  it('returns one single-item group per exercise when none share a set group', () => {
    expect(shape(groupBySuperset([ex('a'), ex('b'), ex('c')]))).toEqual([
      { isSuperset: false, ids: ['a'] },
      { isSuperset: false, ids: ['b'] },
      { isSuperset: false, ids: ['c'] },
    ]);
  });

  it('groups a consecutive run sharing a set group into one superset block', () => {
    expect(shape(groupBySuperset([ex('a', 'A'), ex('b', 'A'), ex('c', 'A')]))).toEqual([
      { isSuperset: true, ids: ['a', 'b', 'c'] },
    ]);
  });

  it('does not treat a lone exercise carrying a set group as a superset', () => {
    expect(shape(groupBySuperset([ex('a', 'A'), ex('b'), ex('c', 'B')]))).toEqual([
      { isSuperset: false, ids: ['a'] },
      { isSuperset: false, ids: ['b'] },
      { isSuperset: false, ids: ['c'] },
    ]);
  });

  it('keeps separate runs of the same letter distinct when broken by a gap', () => {
    expect(shape(groupBySuperset([ex('a', 'A'), ex('b', 'A'), ex('c'), ex('d', 'A'), ex('e', 'A')]))).toEqual([
      { isSuperset: true, ids: ['a', 'b'] },
      { isSuperset: false, ids: ['c'] },
      { isSuperset: true, ids: ['d', 'e'] },
    ]);
  });

  it('groups adjacent supersets with different letters independently', () => {
    expect(shape(groupBySuperset([ex('a', 'A'), ex('b', 'A'), ex('c', 'B'), ex('d', 'B')]))).toEqual([
      { isSuperset: true, ids: ['a', 'b'] },
      { isSuperset: true, ids: ['c', 'd'] },
    ]);
  });

  it('returns an empty array for no exercises', () => {
    expect(groupBySuperset([])).toEqual([]);
  });
});
