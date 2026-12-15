import type { EventOccurrence, Group, List, Task } from '@indy-kitty/shared';
import { filterCalendar, groupSummaries, projectProgress, upcomingEvents, weekRange, weekStartOf } from './overviewModel';

const NOW = new Date(2026, 11, 10, 15, 0); // Thursday 10 Dec 2026, local
const list = (fields: Partial<List>) => ({ _id: fields.name, ...fields }) as List;

describe('week helpers', () => {
  it('starts weeks on Monday and builds seven day keys', () => {
    const start = weekStartOf(NOW);
    expect(start.getDay()).toBe(1);
    expect(start.getDate()).toBe(7);
    expect(weekStartOf(NOW, 1).getDate()).toBe(14);
    const { keys } = weekRange(start);
    expect(keys).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
  });
});

describe('filterCalendar', () => {
  const data = {
    lists: [list({ name: 'a' }), list({ name: 'b' })],
    tasks: [{ _id: 't1', list: 'a' }, { _id: 't2', list: { _id: 'b' } }, { _id: 't3', list: 'c' }] as unknown as Task[],
    occurrences: [{ event: { list: { _id: 'a' } } }, { event: { list: null } }] as unknown as EventOccurrence[],
  };

  it('keeps everything without a filter', () => {
    expect(filterCalendar(data, null)).toBe(data);
  });

  it('keeps only items on the given lists', () => {
    const out = filterCalendar(data, new Set(['a']));
    expect(out.lists.map((l) => l._id)).toEqual(['a']);
    expect(out.tasks.map((t) => t._id)).toEqual(['t1']);
    expect(out.occurrences).toHaveLength(1);
  });
});

describe('projectProgress', () => {
  it('orders by deadline (undated last) with done counts and days left', () => {
    const out = projectProgress(
      [
        list({ name: 'Undated', type: 'project', taskCount: 4, incompleteCount: 4 }),
        list({ name: 'Soon', type: 'project', taskCount: 5, incompleteCount: 2, deadline: new Date(2026, 11, 13, 18).toISOString() }),
        list({ name: 'Chores', type: 'household' }),
      ],
      NOW
    );
    expect(out.map((p) => p.list.name)).toEqual(['Soon', 'Undated']);
    expect(out[0]).toMatchObject({ done: 3, total: 5, daysLeft: 3 });
    expect(out[1].daysLeft).toBeNull();
  });
});

describe('upcomingEvents', () => {
  it('includes running and upcoming events within the horizon, soonest first, with replies', () => {
    const out = upcomingEvents(
      [
        list({ name: 'Later', type: 'event', deadline: new Date(2026, 11, 24).toISOString(), attendance: [{ user: 'u', status: 'going' }, { user: 'v', status: 'invited' }] as List['attendance'] }),
        list({ name: 'Running', type: 'event', deadline: new Date(2026, 11, 9).toISOString(), endsAt: new Date(2026, 11, 11).toISOString() }),
        list({ name: 'Past', type: 'event', deadline: new Date(2026, 10, 1).toISOString() }),
        list({ name: 'Far', type: 'event', deadline: new Date(2027, 5, 1).toISOString() }),
      ],
      NOW
    );
    expect(out.map((e) => e.list.name)).toEqual(['Running', 'Later']);
    expect(out[1]).toMatchObject({ going: 1, invited: 2 });
  });
});

describe('groupSummaries', () => {
  it('sums open tasks across a group’s lists', () => {
    const g = { _id: 'g1', name: 'Flat' } as Group;
    const out = groupSummaries([g], new Map([['g1', [list({ name: 'x', incompleteCount: 2 }), list({ name: 'y', incompleteCount: 3 })]]]));
    expect(out[0]).toMatchObject({ openTasks: 5 });
    expect(out[0].lists).toHaveLength(2);
  });
});
