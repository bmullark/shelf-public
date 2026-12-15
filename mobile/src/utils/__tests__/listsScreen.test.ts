import type { List } from '@indy-kitty/shared';
import { LIST_CATEGORY_ORDER } from '../listCategories';
import { filterLists, isShared, sectionOrder } from '../listsScreen';

const list = (over: Partial<List>) => ({ _id: 'l', type: 'standard', owner: 'me', members: ['me'], ...over }) as List;
const coachCopy = list({
  type: 'workout',
  owner: { _id: 'coach', name: 'Jordan' } as List['owner'],
  assignment: { sourceList: 's', trainerClient: 'tc', client: 'me', assignedAt: '2026-11-01' },
});

describe('lists screen helpers', () => {
  it('detects shared lists and filters by shared / mine / type', () => {
    const shared = list({ _id: 's', members: ['me', 'sam'] });
    const mine = list({ _id: 'm', type: 'shopping' });
    expect(isShared(shared)).toBe(true);
    expect(filterLists([shared, mine], 'shared')).toEqual([shared]);
    expect(filterLists([shared, mine], 'mine')).toEqual([mine]);
    expect(filterLists([shared, mine], 'shopping')).toEqual([mine]);
  });

  it('puts Workouts first only when a coach has assigned a programme', () => {
    expect(sectionOrder([list({})], 'me')).toEqual(LIST_CATEGORY_ORDER);
    const order = sectionOrder([coachCopy], 'me');
    expect(order[0]).toBe('workout');
    expect(order).toHaveLength(LIST_CATEGORY_ORDER.length);
    expect(sectionOrder([coachCopy], 'coach')).toEqual(LIST_CATEGORY_ORDER);
  });
});
