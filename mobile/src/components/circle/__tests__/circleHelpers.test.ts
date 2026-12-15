import {
  cheersByTarget,
  circleProgressLabel,
  endOfToday,
  isPausedNow,
  nudgeLabel,
  pendingCircleMessages,
  type Encouragement,
} from '@indy-kitty/shared';

const e = (over: Partial<Encouragement>): Encouragement =>
  ({ _id: 'x', from: { _id: 'u', name: 'Sam' }, to: 'me', kind: 'cheer', day: '2026-12-13', task: null, targetKey: 'date:2026-12-13', emoji: null, template: null, text: '', seenAt: null, createdAt: '', ...over }) as Encouragement;

describe('circle helpers', () => {
  it('labels progress without ever saying "missed"', () => {
    expect(circleProgressLabel({ done: 0, inProgress: 0, total: 0 })).toBe('Nothing planned yet');
    expect(circleProgressLabel({ done: 2, inProgress: 1, total: 5 })).toBe('2 of 5 done');
    expect(circleProgressLabel({ done: 3, inProgress: 0, total: 3 })).toBe('All 3 done');
  });

  it('groups cheers by target and emoji', () => {
    const map = cheersByTarget([
      e({ emoji: '👏', from: { _id: 'a', name: 'Sam' } }),
      e({ emoji: '👏', from: { _id: 'b', name: 'Alex' } }),
      e({ emoji: '🔥', targetKey: 'task:t1' }),
      e({ kind: 'plan_note', text: 'hi' }),
    ]);
    expect(map.get('date:2026-12-13')).toEqual([{ emoji: '👏', names: ['Sam', 'Alex'] }]);
    expect(map.get('task:t1')).toEqual([{ emoji: '🔥', names: ['Sam'] }]);
  });

  it('keeps unseen notes and nudges only', () => {
    const msgs = pendingCircleMessages([e({}), e({ kind: 'plan_note' }), e({ kind: 'nudge', seenAt: '2026-12-13' })]);
    expect(msgs.map((m) => m.kind)).toEqual(['plan_note']);
    expect(nudgeLabel('walk_later')).toBe('Fancy a walk later?');
  });

  it('pauses until local midnight', () => {
    const now = new Date(2026, 11, 13, 15, 0);
    const until = endOfToday(now);
    expect(new Date(until).getDate()).toBe(14);
    expect(isPausedNow(until, now)).toBe(true);
    expect(isPausedNow(null, now)).toBe(false);
  });
});

describe('week, list and moment labels', () => {
  const {
    intentionLabel,
    invitationSubjectLabel,
    momentLabel,
    shareSubjectLabel,
    circleCelebrateLabel: celebrateLabel,
    circleDetailHint: detailHint,
    shareFollowerSummary,
  } = jest.requireActual('@indy-kitty/shared') as typeof import('@indy-kitty/shared');

  it('names what a share is of', () => {
    expect(shareSubjectLabel('daily_plan')).toBe('My day');
    expect(shareSubjectLabel('weekly_intentions')).toBe('My week');
    expect(shareSubjectLabel('list', { name: 'Wedding' })).toBe('Wedding');
    expect(invitationSubjectLabel('list', { name: 'Wedding' })).toBe('progress on Wedding');
    expect(invitationSubjectLabel('weekly_intentions')).toBe('how their week is going');
  });

  it('keeps private intention labels private and caps at the target', () => {
    expect(intentionLabel({ _id: 'i', label: 'Gym', done: 2, target: 3, met: false }, 0)).toBe('Gym · 2 of 3');
    expect(intentionLabel({ _id: 'i', label: null, done: 4, target: 3, met: true }, 1)).toBe('Goal 2 · 3 of 3');
  });

  it('words celebrations warmly', () => {
    expect(momentLabel({ kind: 'day_done', label: '' })).toBe('finished their day');
    expect(momentLabel({ kind: 'intention_met', label: 'Gym' })).toBe('met their weekly goal: Gym');
    expect(momentLabel({ kind: 'list_done', label: 'Wedding' })).toBe('finished Wedding');
  });

  it('explains detail and celebrations per subject', () => {
    expect(detailHint('weekly_intentions', 'progress')).toMatch(/not what your goals are/);
    expect(detailHint('list', 'titles')).toMatch(/can’t edit/);
    expect(celebrateLabel('daily_plan')).toBe('Tell them when I finish my day');
    expect(celebrateLabel('list')).toBe('Tell them when the list is finished');
  });

  it('summarises who follows a share by first name', () => {
    const share = {
      _id: 's', subject: 'daily_plan', list: null, detail: 'progress', celebrate: false, pausedUntil: null,
      audience: { group: null, user: null },
      followers: [{ _id: 'a', name: 'Sam Lee', accepted: true }, { _id: 'b', name: 'Alex', accepted: false }],
    } as const;
    expect(shareFollowerSummary({ ...share, followers: [...share.followers] })).toBe('Following: Sam · 1 invited');
    expect(shareFollowerSummary({ ...share, followers: [] })).toBe('Nobody following yet');
  });
});
