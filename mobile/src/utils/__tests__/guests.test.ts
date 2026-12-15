import {
  guestStatus,
  summariseGuests,
  filterGuests,
  sortGuests,
  guestFilterOptions,
  guestSummaryLine,
  partyNotes,
  splitGuestListLinks,
  tokenLastUsedLabel,
  type Task,
  type TaskRsvp,
} from '@indy-kitty/shared';

const guest = (title: string, rsvp?: Partial<TaskRsvp>): Pick<Task, 'title' | 'rsvp'> => ({
  title,
  rsvp: rsvp ? { status: 'pending', ...rsvp } : undefined,
});

const GUESTS = [
  guest('Ciarán Murphy', { status: 'no', party: 'The Murphys', dietary: 'Coeliac' }),
  guest('Aoife Murphy', { status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: 'Can’t wait!', respondedAt: '2026-12-01T10:00:00Z' }),
  guest('Sam Taylor', { status: 'yes', party: 'Sam Taylor', dietary: '  ' }),
  guest('Nonna'),
];

describe('guest lists', () => {
  it('treats a row with no RSVP as unanswered', () => {
    expect(guestStatus(guest('Nonna'))).toBe('pending');
  });

  it('counts replies, day-after and dietary needs of attending guests only', () => {
    expect(summariseGuests(GUESTS)).toEqual({ total: 4, yes: 2, no: 1, pending: 1, dayAfter: 1, dietary: 1 });
  });

  it('filters by reply and by dietary need', () => {
    expect(filterGuests(GUESTS, 'yes').map((g) => g.title)).toEqual(['Aoife Murphy', 'Sam Taylor']);
    expect(filterGuests(GUESTS, 'pending').map((g) => g.title)).toEqual(['Nonna']);
    expect(filterGuests(GUESTS, 'dietary').map((g) => g.title)).toEqual(['Aoife Murphy']);
    expect(filterGuests(GUESTS, 'all')).toHaveLength(4);
  });

  it('keeps parties together, guests with no party last', () => {
    expect(sortGuests(GUESTS).map((g) => g.title)).toEqual(['Sam Taylor', 'Aoife Murphy', 'Ciarán Murphy', 'Nonna']);
  });

  it('labels the filters and the summary', () => {
    const summary = summariseGuests(GUESTS);
    expect(guestFilterOptions(summary).map((o) => `${o.label} ${o.count}`)).toEqual(['All 4', 'Yes 2', 'No 1', 'Unanswered 1', 'Dietary 1']);
    expect(guestSummaryLine(summary)).toBe('2 yes · 1 no · 1 unanswered');
    expect(guestSummaryLine(summariseGuests([]))).toBe('No guests yet');
  });

  it('shows each party’s message once', () => {
    expect(partyNotes(GUESTS)).toEqual([{ party: 'The Murphys', note: 'Can’t wait!' }]);
  });

  it('separates guest list rows from an event’s other tasks', () => {
    const guestsLink = { _id: 't1', subList: { _id: 'g', name: 'Guests', type: 'guests' as const, done: 3, total: 4 } };
    const website = { _id: 't2', subList: { _id: 'w', name: 'Website', type: 'project' as const, done: 0, total: 7 } };
    const plain = { _id: 't3', subList: null };
    const { guestLists, rest } = splitGuestListLinks([guestsLink, website, plain]);
    expect(guestLists.map((l) => l._id)).toEqual(['g']);
    expect(rest.map((t) => t._id)).toEqual(['t2', 't3']);
  });

  it('describes when a token was last used', () => {
    const now = new Date('2026-12-04T12:00:00Z');
    expect(tokenLastUsedLabel(null, now)).toBe('Never used');
    expect(tokenLastUsedLabel('2026-12-04T11:59:40Z', now)).toBe('Used just now');
    expect(tokenLastUsedLabel('2026-12-04T11:45:00Z', now)).toBe('Used 15 min ago');
    expect(tokenLastUsedLabel('2026-12-04T09:00:00Z', now)).toBe('Used 3 h ago');
    expect(tokenLastUsedLabel('2026-12-02T09:00:00Z', now)).toBe('Used 2 Dec');
  });
});
