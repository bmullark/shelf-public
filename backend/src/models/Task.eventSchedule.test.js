const mongoose = require('mongoose');
const Task = require('./Task');

const baseTask = (overrides) =>
  new Task({ title: 'Piano lesson', owner: new mongoose.Types.ObjectId(), ...overrides });

const schedule = (overrides = {}) => ({
  daysOfWeek: [3],
  startTime: '11:00',
  timezone: 'Europe/Amsterdam',
  startDate: '2026-11-04',
  ...overrides,
});

describe('Task.eventSchedule', () => {
  it('defaults to null (a regular task) with no linked event', () => {
    const task = baseTask({});
    expect(task.eventSchedule).toBeNull();
    expect(task.linkedEvent).toBeNull();
  });

  it('accepts a valid schedule and applies defaults', () => {
    const task = baseTask({ eventSchedule: schedule() });
    expect(task.validateSync()).toBeUndefined();
    expect(task.eventSchedule.intervalWeeks).toBe(1);
    expect(task.eventSchedule.durationMinutes).toBe(60);
    expect(task.eventSchedule.exceptions).toEqual([]);
  });

  it('rejects malformed times, dates and weekdays', () => {
    expect(baseTask({ eventSchedule: schedule({ startTime: '9am' }) }).validateSync()).toBeDefined();
    expect(baseTask({ eventSchedule: schedule({ startDate: '04/11/2026' }) }).validateSync()).toBeDefined();
    expect(baseTask({ eventSchedule: schedule({ daysOfWeek: [] }) }).validateSync()).toBeDefined();
    expect(baseTask({ eventSchedule: schedule({ daysOfWeek: [7] }) }).validateSync()).toBeDefined();
  });

  it('validates occurrence exceptions', () => {
    const ok = baseTask({
      eventSchedule: schedule({ exceptions: [{ date: '2026-11-25', status: 'moved', newDate: '2026-11-26', newStartTime: '16:00' }] }),
    });
    expect(ok.validateSync()).toBeUndefined();
    const bad = baseTask({ eventSchedule: schedule({ exceptions: [{ date: '2026-11-25', status: 'postponed' }] }) });
    expect(bad.validateSync()).toBeDefined();
  });
});
