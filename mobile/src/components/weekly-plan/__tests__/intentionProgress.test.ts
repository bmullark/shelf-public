import { intentionProgress } from '../intentionProgress';
import type { WeeklyIntent, WeeklyPlanItem } from '@indy-kitty/shared';

const item = (overrides: Partial<WeeklyPlanItem['task']> & { list?: string }): WeeklyPlanItem =>
  ({
    _id: Math.random().toString(36).slice(2),
    task: { _id: Math.random().toString(36).slice(2), title: 't', list: overrides.list } as never,
    estimatedDay: null,
    order: 0,
    status: 'planned',
  }) as WeeklyPlanItem;

const taskItem = (taskId: string): WeeklyPlanItem =>
  ({ _id: 'i', task: { _id: taskId, title: 't' } as never, estimatedDay: 2, order: 0, status: 'planned' }) as WeeklyPlanItem;

describe('intentionProgress', () => {
  it('counts a list-linked intention by list, flooring remaining at 0', () => {
    const intention: WeeklyIntent = { list: 'gym', targetCount: 3 };
    const items = [item({ list: 'gym' }), item({ list: 'gym' }), item({ list: 'other' })];
    expect(intentionProgress(intention, items)).toEqual({ assigned: 2, target: 3, remaining: 1 });
  });

  it('does not go negative when over target', () => {
    const intention: WeeklyIntent = { list: 'gym', targetCount: 1 };
    const items = [item({ list: 'gym' }), item({ list: 'gym' })];
    expect(intentionProgress(intention, items).remaining).toBe(0);
  });

  it('counts a free-text intention by its created task', () => {
    const intention: WeeklyIntent = { label: 'Call mum', targetCount: 1, task: 'task-1' };
    expect(intentionProgress(intention, [taskItem('task-1')])).toEqual({ assigned: 1, target: 1, remaining: 0 });
    expect(intentionProgress(intention, [taskItem('other')]).remaining).toBe(1);
  });

  it('defaults target to 1 when omitted', () => {
    const intention = { label: 'x', task: 'task-1' } as WeeklyIntent;
    expect(intentionProgress(intention, []).target).toBe(1);
  });
});
