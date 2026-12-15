import {
  attendanceCounts,
  buildUpHint,
  eventPeople,
  eventWhenLabel,
  partitionEventTasks,
  pendingInvitations,
  suggestedListName,
  type List,
  type Task,
  type User,
} from '@indy-kitty/shared';

const u = (id: string): User => ({ _id: id, name: id } as User);

describe('eventPeople', () => {
  const list = {
    owner: u('me'),
    members: [u('aoife'), u('sam'), u('old')],
    admins: [u('aoife')],
    attendance: [
      { user: 'aoife', status: 'maybe' as const },
      { user: 'sam', status: 'invited' as const },
      { user: u('ciaran'), status: 'declined' as const },
    ],
  } as Pick<List, 'owner' | 'members' | 'admins' | 'attendance'>;

  it('lists the organiser first, then by reply, keeping people who declined', () => {
    expect(eventPeople(list).map((p) => [p.id, p.status])).toEqual([
      ['me', 'going'],
      ['old', 'going'],
      ['aoife', 'maybe'],
      ['sam', 'invited'],
      ['ciaran', 'declined'],
    ]);
  });

  it('marks the organiser and admins', () => {
    const people = eventPeople(list);
    expect(people.find((p) => p.id === 'me')).toMatchObject({ isOrganiser: true, isAdmin: true });
    expect(people.find((p) => p.id === 'aoife')).toMatchObject({ isOrganiser: false, isAdmin: true });
    expect(people.find((p) => p.id === 'sam')?.isAdmin).toBe(false);
  });

  it('counts replies', () => {
    expect(attendanceCounts(eventPeople(list))).toEqual({ going: 2, maybe: 1, invited: 1, declined: 1 });
  });
});

describe('partitionEventTasks', () => {
  it('splits lists the event opens, build-up (recurring) tasks and one-off tasks', () => {
    const shop = { subList: { _id: 's', name: 'Shopping', type: 'shopping', done: 0, total: 3 } } as Task;
    const run = { recurrence: 'weekly' } as Task;
    const book = { title: 'Book table' } as Task;
    const parts = partitionEventTasks([shop, run, book]);
    expect(parts.lists.map((l) => l.list.name)).toEqual(['Shopping']);
    expect(parts.buildUp).toEqual([run]);
    expect(parts.tasks).toEqual([book]);
  });
});

describe('eventWhenLabel', () => {
  const at = (d: string) => new Date(d).toISOString();
  it('is null without a date', () => {
    expect(eventWhenLabel({ deadline: null })).toBeNull();
  });
  it('shows a same-day time range', () => {
    expect(eventWhenLabel({ deadline: at('2026-12-13T19:00:00'), endsAt: at('2026-12-13T23:00:00') }, 'en-GB')).toBe('Sun 13 Dec, 19:00 – 23:00');
  });
  it('shows all-day multi-day ranges without times', () => {
    expect(eventWhenLabel({ deadline: at('2026-12-13T00:00:00'), endsAt: at('2026-12-15T00:00:00'), allDay: true }, 'en-GB')).toBe('Sun 13 Dec – Tue 15 Dec');
  });
});

describe('pendingInvitations', () => {
  const event = (id: string, status: 'invited' | 'going', type: List['type'] = 'event') =>
    ({ _id: id, type, attendance: [{ user: 'me', status }] }) as Pick<List, '_id' | 'type' | 'attendance'>;

  it('only unanswered events for me', () => {
    const lists = [event('dinner', 'invited'), event('party', 'going'), event('odd', 'invited', 'shopping'), { _id: 'x', type: 'event' } as List];
    expect(pendingInvitations(lists, 'me').map((l) => l._id)).toEqual(['dinner']);
    expect(pendingInvitations(lists, 'someone')).toEqual([]);
    expect(pendingInvitations(lists, undefined)).toEqual([]);
  });
});

describe('suggestedListName', () => {
  it('names lists after the event', () => {
    expect(suggestedListName('Declan’s dinner', 'shopping', false)).toBe('Declan’s dinner shopping');
    expect(suggestedListName('Declan’s dinner', 'standard', false)).toBe('Declan’s dinner to-do');
    expect(suggestedListName('Declan’s dinner', 'shopping', true)).toBe('My to-do');
  });
});

describe('buildUpHint', () => {
  it('says how often build-up tasks repeat', () => {
    expect(buildUpHint([{ recurrence: 'weekly' }, { recurrence: 'weekly' }, { recurrence: 'daily' }])).toBe('Repeats weekly, daily until the event');
  });
});
