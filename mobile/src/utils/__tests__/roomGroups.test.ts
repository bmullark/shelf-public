import { groupByRoom, partitionListTasks, linkedCountsByEvent, type Task } from '@indy-kitty/shared';

const task = (overrides: Partial<Task>): Task => ({ _id: 'x', title: 'x', state: 'todo', ...overrides }) as Task;

describe('partitionListTasks', () => {
  it('separates recurring events from open and completed tasks', () => {
    const lesson = task({ _id: 'e1', eventSchedule: { daysOfWeek: [3] } as Task['eventSchedule'] });
    const practice = task({ _id: 't1', linkedEvent: 'e1' });
    const done = task({ _id: 't2', state: 'done' });
    const { events, incomplete, completed } = partitionListTasks([lesson, practice, done]);
    expect(events.map((t) => t._id)).toEqual(['e1']);
    expect(incomplete.map((t) => t._id)).toEqual(['t1']);
    expect(completed.map((t) => t._id)).toEqual(['t2']);
  });
});

describe('linkedCountsByEvent', () => {
  it('counts tasks per linked event', () => {
    expect(linkedCountsByEvent([
      task({ _id: 'a', linkedEvent: 'e1' }),
      task({ _id: 'b', linkedEvent: 'e1' }),
      task({ _id: 'c', linkedEvent: null }),
    ])).toEqual({ e1: 2 });
  });
});

describe('groupByRoom', () => {
  it('groups by template room in room order and collects the rest as general', () => {
    const template = {
      rooms: [{ key: 'kitchen', name: 'Kitchen', icon: 'K' }, { key: 'bath', name: 'Bathroom', icon: 'B' }],
      suggestedTasks: [{ key: 'dishes', room: 'kitchen' }, { key: 'tub', room: 'bath' }],
    } as unknown as Parameters<typeof groupByRoom>[1];
    const { rooms, general } = groupByRoom(
      [task({ _id: 't', listTemplateTaskKey: 'tub' }), task({ _id: 'd', listTemplateTaskKey: 'dishes' }), task({ _id: 'g' })],
      template
    );
    expect(rooms.map((r) => [r.key, r.tasks.map((t) => t._id)])).toEqual([['kitchen', ['d']], ['bath', ['t']]]);
    expect(general.map((t) => t._id)).toEqual(['g']);
  });
});
