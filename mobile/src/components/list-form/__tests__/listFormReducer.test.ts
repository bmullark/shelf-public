import { deadlineToIso, eventTimesToIso, type List, type Task } from '@indy-kitty/shared';
import { initialListForm, listFormReducer, quotaValue } from '../listFormReducer';

const start = initialListForm('household');

describe('listFormReducer', () => {
  it('adds trimmed items and clears the input; ignores blanks', () => {
    let s = listFormReducer({ ...start, newItemTitle: 'Bins' }, { type: 'addItem', title: '  Bins ' });
    expect(s.items.map((i) => i.title)).toEqual(['Bins']);
    expect(s.newItemTitle).toBe('');
    s = listFormReducer(s, { type: 'addItem', title: '   ' });
    expect(s.items).toHaveLength(1);
  });

  it('toggles assignees and mandatory per item', () => {
    let s = listFormReducer(start, { type: 'addItem', title: 'Hoover', id: 'a' });
    s = listFormReducer(s, { type: 'toggleAssignee', id: 'a', userId: 'u1' });
    s = listFormReducer(s, { type: 'toggleMandatory', id: 'a' });
    expect(s.items[0]).toMatchObject({ assignedTo: ['u1'], mandatory: true });
    s = listFormReducer(s, { type: 'toggleAssignee', id: 'a', userId: 'u1' });
    expect(s.items[0].assignedTo).toEqual([]);
  });

  it('walks the steps and stops at both ends', () => {
    let s = listFormReducer(start, { type: 'back' });
    expect(s.step).toBe('details');
    s = listFormReducer(listFormReducer(listFormReducer(s, { type: 'next' }), { type: 'next' }), { type: 'next' });
    expect(s.step).toBe('share');
  });

  it('loads an existing list, its group and its tasks', () => {
    const list = {
      _id: 'l',
      name: 'Chores',
      type: 'household',
      deadline: new Date(2026, 11, 24).toISOString(),
      endsAt: new Date(2026, 11, 27).toISOString(),
      group: { _id: 'g' },
      settings: { weeklyQuota: 3 },
    } as unknown as List;
    const tasks = [{ _id: 't', title: 'Bins', assignees: [{ _id: 'u1' }, 'u2'], sharedCompletion: true }] as unknown as Task[];
    const s = listFormReducer(start, { type: 'load', list, tasks });
    expect(s).toMatchObject({ name: 'Chores', deadline: '2026-12-24', endsAt: '2026-12-27', weeklyQuota: '3', groupId: 'g' });
    expect(s.items[0]).toMatchObject({ id: 't', assignedTo: ['u1', 'u2'], mandatory: true, isExisting: true });
  });
});

describe('helpers', () => {
  it('loads a non-event deadline’s time, or none when it’s due on the day', () => {
    const at = (h: number, allDay: boolean) =>
      listFormReducer(initialListForm(), { type: 'load', list: { name: 'Thesis', type: 'project', deadline: new Date(2026, 11, 24, h).toISOString(), allDay, members: [] } as unknown as List, tasks: [] });
    expect(at(17, false).deadlineTime).toBe('17:00');
    expect(at(0, false).deadlineTime).toBe('');
    expect(at(0, true).deadlineTime).toBe('');
  });

  it('clamps the weekly target', () => {
    expect(quotaValue('')).toBe(0);
    expect(quotaValue('3')).toBe(3);
    expect(quotaValue('99')).toBe(21);
  });
});

describe('deadlineToIso', () => {
  it('is all day without a time, at the time with one', () => {
    expect(deadlineToIso({ deadline: null, time: '' })).toEqual({ deadline: null, allDay: false });
    expect(deadlineToIso({ deadline: '2026-12-24', time: '' })).toEqual({ deadline: new Date(2026, 11, 24).toISOString(), allDay: true });
    expect(deadlineToIso({ deadline: '2026-12-24', time: '17:30' })).toEqual({ deadline: new Date(2026, 11, 24, 17, 30).toISOString(), allDay: false });
  });
});

describe('eventTimesToIso', () => {
  const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
  const base = { deadline: '2026-12-13', endsAt: null, startTime: '19:00', endTime: '', allDay: false };

  it('combines the start date and time', () => {
    expect(eventTimesToIso(base)).toEqual({ deadline: local(2026, 12, 13, 19), endsAt: null, allDay: false });
  });

  it('an end time with no end date ends the same day', () => {
    expect(eventTimesToIso({ ...base, endTime: '23:00' }).endsAt).toBe(local(2026, 12, 13, 23));
  });

  it('never ends before it starts', () => {
    expect(eventTimesToIso({ ...base, endTime: '18:00' }).endsAt).toBe(local(2026, 12, 13, 19));
  });

  it('all-day events sit at midnight and ignore times', () => {
    expect(eventTimesToIso({ ...base, allDay: true, endsAt: '2026-12-15' })).toEqual({
      deadline: local(2026, 12, 13),
      endsAt: local(2026, 12, 15),
      allDay: true,
    });
  });

  it('loads an event’s times back into the draft', () => {
    const list = { name: 'Dinner', type: 'event', deadline: local(2026, 12, 13, 19, 30), endsAt: local(2026, 12, 13, 23), allDay: false, settings: {} } as unknown as List;
    const s = listFormReducer(initialListForm('event'), { type: 'load', list, tasks: [] });
    expect(s).toMatchObject({ deadline: '2026-12-13', startTime: '19:30', endTime: '23:00', allDay: false });
  });
});
