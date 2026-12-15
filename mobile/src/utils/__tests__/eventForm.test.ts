import {
  initialEventForm,
  eventFormReducer,
  validateEventForm,
  toOneOffEventPayload,
  toEventPayload,
  occurrenceEditChanges,
  needsEditScope,
  eventEditWrites,
  type Task,
} from '@indy-kitty/shared';

const today = new Date(2026, 10, 25); // Wednesday

describe('eventFormModel', () => {
  it('defaults to a weekly slot on today', () => {
    const state = initialEventForm({ listId: 'l1', today });
    expect(state).toMatchObject({ listId: 'l1', daysOfWeek: [3], startDate: '2026-11-25', intervalWeeks: 1, durationMinutes: 60 });
  });

  it('toggles weekdays', () => {
    let state = initialEventForm({ today });
    state = eventFormReducer(state, { type: 'toggleDay', day: 5 });
    expect(state.daysOfWeek).toEqual([3, 5]);
    state = eventFormReducer(state, { type: 'toggleDay', day: 3 });
    expect(state.daysOfWeek).toEqual([5]);
  });

  it('hydrates from an existing event task', () => {
    const task = {
      _id: 'e1',
      title: 'Piano lesson',
      description: 'Bring books',
      list: { _id: 'piano', name: 'Piano' },
      eventSchedule: {
        daysOfWeek: [3], intervalWeeks: 2, startTime: '11:00', durationMinutes: 45,
        timezone: 'Europe/Amsterdam', startDate: '2026-11-04', endDate: null, location: 'Studio', exceptions: [],
      },
    } as unknown as Task;
    const state = eventFormReducer(initialEventForm({ today }), { type: 'hydrate', task });
    expect(state).toMatchObject({
      title: 'Piano lesson', listId: 'piano', intervalWeeks: 2, startTime: '11:00',
      durationMinutes: 45, startDate: '2026-11-04', location: 'Studio', timezone: 'Europe/Amsterdam',
    });
  });

  it('validates name, days and date order', () => {
    const base = { ...initialEventForm({ today, recurring: true }), title: 'Lesson' };
    expect(validateEventForm(base)).toBeNull();
    expect(validateEventForm({ ...base, title: '  ' })).toMatch(/name/);
    expect(validateEventForm({ ...base, daysOfWeek: [] })).toMatch(/day/);
    expect(validateEventForm({ ...base, endDate: '2026-01-01' })).toMatch(/before/);
  });

  it('builds the API payload', () => {
    const state = { ...initialEventForm({ today }), title: ' Piano lesson ', daysOfWeek: [5, 3], location: ' Studio ', timezone: 'Europe/Amsterdam' };
    expect(toEventPayload(state)).toEqual({
      title: 'Piano lesson',
      description: undefined,
      list: null,
      eventSchedule: {
        daysOfWeek: [3, 5], startTime: '09:00', durationMinutes: 60, intervalWeeks: 1,
        startDate: '2026-11-25', endDate: null, location: 'Studio', timezone: 'Europe/Amsterdam',
      },
    });
  });
});

describe('occurrenceEditChanges', () => {
  const saved = { ...initialEventForm({ today }), title: 'Piano lesson', startTime: '11:00' };

  it('flags a time-only change', () => {
    expect(occurrenceEditChanges(saved, { ...saved, startTime: '12:00' })).toEqual({ timeChanged: true, otherChanged: false });
  });

  it('flags other changes separately from the time', () => {
    expect(occurrenceEditChanges(saved, { ...saved, location: 'Studio 2' })).toEqual({ timeChanged: false, otherChanged: true });
    expect(occurrenceEditChanges(saved, { ...saved, startTime: '12:00', title: 'Piano' })).toEqual({ timeChanged: true, otherChanged: true });
  });

  it('ignores UI-only state', () => {
    expect(occurrenceEditChanges(saved, { ...saved, due: { deadline: null, time: '' } })).toEqual({ timeChanged: false, otherChanged: false });
  });
});

describe('editing one occurrence vs the series', () => {
  const saved = { ...initialEventForm({ today }), title: 'Piano lesson', startTime: '11:00' };
  const occurrence = { occurrenceDate: '2026-12-09', date: '2026-12-09', startTime: '11:00' };

  it('asks only when opened from an occurrence and the time changed', () => {
    expect(needsEditScope(saved, occurrence, { ...saved, startTime: '12:00' })).toBe(true);
    expect(needsEditScope(saved, occurrence, { ...saved, location: 'Studio 2' })).toBe(false);
    expect(needsEditScope(saved, undefined, { ...saved, startTime: '12:00' })).toBe(false);
  });

  it('compares against the occurrence time, not the series time', () => {
    const moved = { ...occurrence, startTime: '14:00' };
    expect(needsEditScope(saved, moved, { ...saved, startTime: '14:00' })).toBe(false);
  });

  it('"This event" moves only that occurrence', () => {
    const { move, update } = eventEditWrites({ eventId: 'e1', saved, occurrence, draft: { ...saved, startTime: '12:00' }, scope: 'this' });
    expect(move).toEqual({ id: 'e1', date: '2026-12-09', status: 'moved', newDate: '2026-12-09', newStartTime: '12:00' });
    expect(update).toBeNull();
  });

  it('"This event" still saves other changes to the series at its own time', () => {
    const { update } = eventEditWrites({ eventId: 'e1', saved, occurrence, draft: { ...saved, startTime: '12:00', location: 'Studio 2' }, scope: 'this' });
    expect(update).toMatchObject({ id: 'e1', eventSchedule: expect.objectContaining({ startTime: '11:00', location: 'Studio 2' }) });
  });

  it('"All events" updates the series', () => {
    const { move, update } = eventEditWrites({ eventId: 'e1', saved, occurrence, draft: { ...saved, startTime: '12:00' }, scope: 'all' });
    expect(move).toBeNull();
    expect(update).toMatchObject({ id: 'e1', eventSchedule: expect.objectContaining({ startTime: '12:00' }) });
  });
});

describe('one-off events', () => {
  it('start one-off, on the given day, and save as a dated event list', () => {
    const state = { ...initialEventForm({ date: '2026-12-20' }), title: ' Moving day ' };
    expect(state.kind).toBe('once');
    expect(state.once.deadline).toBe('2026-12-20');
    expect(state.startDate).toBe('2026-12-20');
    expect(state.daysOfWeek).toEqual([0]);
    expect(validateEventForm(state)).toBeNull();
    expect(validateEventForm({ ...state, once: { ...state.once, deadline: null } })).toMatch(/date/);
    expect(toOneOffEventPayload(state)).toEqual({
      name: 'Moving day',
      description: '',
      type: 'event',
      deadline: new Date(2026, 11, 20, 19, 0).toISOString(),
      endsAt: null,
      allDay: false,
    });
  });

  it('opening a saved series is recurring', () => {
    expect(initialEventForm({ recurring: true }).kind).toBe('recurring');
  });

  it('takes the name and description from the list wizard', () => {
    expect(initialEventForm({ title: 'Garden party', description: 'Bring a chair' })).toMatchObject({ title: 'Garden party', description: 'Bring a chair' });
  });
});
