const mongoose = require('mongoose');
const Task = require('./Task');

const baseTask = (overrides) =>
  new Task({ title: 'Practice bodhran', owner: new mongoose.Types.ObjectId(), ...overrides });

describe('Task.recurrence', () => {
  it('accepts every canonical recurrence value', () => {
    const values = [
      'daily',
      'every-other-day',
      'weekly',
      'bi-weekly',
      'monthly',
      'quarterly',
      'bi-annually',
      'annually',
    ];
    for (const recurrence of values) {
      const err = baseTask({ recurrence }).validateSync();
      expect(err?.errors?.recurrence).toBeUndefined();
    }
  });

  it('accepts null (no recurrence) and defaults to null', () => {
    expect(baseTask({}).recurrence).toBeNull();
    expect(baseTask({ recurrence: null }).validateSync()?.errors?.recurrence).toBeUndefined();
  });

  it('rejects an unknown recurrence value', () => {
    const err = baseTask({ recurrence: 'fortnightly' }).validateSync();
    expect(err?.errors?.recurrence).toBeDefined();
  });
});
