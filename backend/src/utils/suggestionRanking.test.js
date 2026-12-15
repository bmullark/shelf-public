const {
  intentionStatusByList,
  suggestionTier,
  urgencyDays,
  compareSuggestions,
  isTurnTakingCandidate,
  pickTurnOwner,
  computeRunUpPrompts,
} = require('./suggestionRanking');

describe('intentionStatusByList', () => {
  it('computes remaining for list-linked intentions, ignoring free-text ones', () => {
    const intentions = [
      { list: 'jj', targetCount: 3 },
      { list: 'gym', targetCount: 2 },
      { label: 'call mum', targetCount: 1 }, // no list → ignored
      { list: 'zero', targetCount: 0 }, // no target → ignored
    ];
    const status = intentionStatusByList(intentions, { jj: 1, gym: 2 });
    expect(status.get('jj')).toEqual({ targetCount: 3, completedThisWeek: 1, remaining: 2 });
    expect(status.get('gym')).toEqual({ targetCount: 2, completedThisWeek: 2, remaining: 0 });
    expect(status.has('zero')).toBe(false);
    expect(status.size).toBe(2);
  });
});

describe('suggestionTier', () => {
  it('orders urgent-deadline < unmet-intention < never-done < overdue', () => {
    expect(suggestionTier({ daysUntilDeadline: 5 })).toBe(0);
    expect(suggestionTier({ daysUntilDeadline: null, intent: { remaining: 2 } })).toBe(1);
    expect(suggestionTier({ daysUntilDeadline: null, daysSinceCompletion: null })).toBe(2);
    expect(suggestionTier({ daysUntilDeadline: null, daysSinceCompletion: 9 })).toBe(3);
  });

  it('treats a met intention (remaining 0) as not boosted', () => {
    expect(suggestionTier({ daysUntilDeadline: null, intent: { remaining: 0 }, daysSinceCompletion: 4 })).toBe(3);
  });
});

describe('event prep urgency', () => {
  it('puts a task prepping for an upcoming event in the urgent tier', () => {
    expect(suggestionTier({ daysUntilDeadline: null, eventPrep: { daysUntil: 2 }, daysSinceCompletion: 1 })).toBe(0);
    expect(urgencyDays({ daysUntilDeadline: 10, eventPrep: { daysUntil: 2 } })).toBe(2);
    expect(urgencyDays({ daysUntilDeadline: 30 })).toBeNull();
  });

  it('orders deadlines and event prep together, soonest first', () => {
    const lessonTomorrow = { daysUntilDeadline: null, eventPrep: { daysUntil: 1 } };
    const deadlineIn4 = { daysUntilDeadline: 4 };
    const intent = { daysUntilDeadline: null, intent: { remaining: 2 }, daysSinceCompletion: 1 };
    expect([intent, deadlineIn4, lessonTomorrow].sort(compareSuggestions))
      .toEqual([lessonTomorrow, deadlineIn4, intent]);
  });
});

describe('compareSuggestions', () => {
  it('ranks an unmet intention above never-done and overdue, below an urgent deadline', () => {
    const urgent = { daysUntilDeadline: 3, daysSinceCompletion: 0 };
    const intent = { daysUntilDeadline: null, intent: { remaining: 2 }, daysSinceCompletion: 1 };
    const neverDone = { daysUntilDeadline: null, daysSinceCompletion: null };
    const overdue = { daysUntilDeadline: null, daysSinceCompletion: 30 };

    const sorted = [overdue, neverDone, intent, urgent].sort(compareSuggestions);
    expect(sorted).toEqual([urgent, intent, neverDone, overdue]);
  });

  it('within the intention tier, surfaces the most-behind intent first', () => {
    const behind1 = { daysUntilDeadline: null, intent: { remaining: 1 }, daysSinceCompletion: 2 };
    const behind3 = { daysUntilDeadline: null, intent: { remaining: 3 }, daysSinceCompletion: 0 };
    expect([behind1, behind3].sort(compareSuggestions)).toEqual([behind3, behind1]);
  });
});

describe('isTurnTakingCandidate', () => {
  it('accepts household-chore-template tasks', () => {
    expect(isTurnTakingCandidate({ listTemplateType: 'household-chores' })).toBe(true);
  });

  it('accepts any recurring task (chore-like)', () => {
    expect(isTurnTakingCandidate({ recurrence: 'weekly' })).toBe(true);
  });

  it('rejects one-off, non-chore tasks', () => {
    expect(isTurnTakingCandidate({ recurrence: null })).toBe(false);
    expect(isTurnTakingCandidate({ listTemplateType: 'project' })).toBe(false);
    expect(isTurnTakingCandidate(null)).toBe(false);
  });
});

describe('pickTurnOwner', () => {
  it('returns null when the chore is not shared', () => {
    expect(pickTurnOwner(['a'], { a: 100 })).toBeNull();
    expect(pickTurnOwner([], {})).toBeNull();
  });

  it('suggests the member who has gone longest without doing it', () => {
    expect(pickTurnOwner(['a', 'b'], { a: 5000, b: 1000 })).toBe('b');
  });

  it('prefers a member who has never done it', () => {
    expect(pickTurnOwner(['a', 'b'], { a: 5000 })).toBe('b');
  });
});

describe('computeRunUpPrompts', () => {
  const now = new Date('2026-08-25T00:00:00Z');
  const inDays = (n) => new Date(now.getTime() + n * 86400000).toISOString();

  it('includes dated lists in the lead window, soonest first', () => {
    const lists = [
      { _id: 'wedding', deadline: inDays(42), taskCount: 0, incompleteCount: 0 },
      { _id: 'trip', deadline: inDays(10), taskCount: 3, incompleteCount: 2 },
      { _id: 'far', deadline: inDays(120) }, // beyond lead window
      { _id: 'undated' },
    ];
    const prompts = computeRunUpPrompts(lists, now);
    expect(prompts.map((p) => p.list._id)).toEqual(['trip', 'wedding']);
    expect(prompts[0]).toMatchObject({ daysUntil: 10, hasRunUpTasks: true, incompleteCount: 2 });
    expect(prompts[1]).toMatchObject({ weeksUntil: 6, hasRunUpTasks: false });
  });

  it('respects custom lead bounds', () => {
    const lists = [{ _id: 'x', deadline: inDays(20) }];
    expect(computeRunUpPrompts(lists, now, { leadMaxDays: 14 })).toHaveLength(0);
  });
});
