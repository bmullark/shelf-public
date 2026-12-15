const DailyPlan = require('./DailyPlan');
const Task = require('./Task');

describe('Task list associations', () => {
  it('has a list it belongs to and an optional list it opens', () => {
    expect(Task.schema.path('list')).toBeDefined();
    expect(String(Task.schema.path('subList').instance)).toBe('ObjectId');
    expect(Task.schema.path('filedListId')).toBeUndefined();
  });
});


describe('DailyPlan schema', () => {
  it('tracks planned tasks via items', () => {
    expect(DailyPlan.schema.path('items')).toBeDefined();
  });

  it('no longer defines the removed quickItems concept', () => {
    // Quick-add now creates a real (minimal) Task added to items, so the plan
    // must not carry a separate quickItems subdocument array.
    expect(DailyPlan.schema.path('quickItems')).toBeUndefined();
  });

  it('does not expose quick-item instance helpers', () => {
    expect(DailyPlan.schema.methods.addQuickItem).toBeUndefined();
  });
});
