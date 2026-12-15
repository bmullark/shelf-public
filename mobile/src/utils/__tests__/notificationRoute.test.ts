import { formatNotificationTime, type AppNotification } from '@indy-kitty/shared';
import { notificationTarget } from '../notificationRoute';

const n = (over: Partial<AppNotification>) => ({ _id: 'n', title: '', message: '', data: {}, ...over }) as AppNotification;

describe('notificationTarget', () => {
  it('opens programmes, lists, tasks and coaching invites', () => {
    expect(notificationTarget(n({ actionType: 'view_list', type: 'programme_assigned', data: { listId: 'p1' } }))).toEqual({
      name: 'WorkoutPhase',
      params: { phaseId: 'p1' },
    });
    expect(notificationTarget(n({ actionType: 'view_list', type: 'list_shared', data: { listId: 'l1' } }))?.name).toBe('ListDetail');
    expect(notificationTarget(n({ actionType: 'view_task', data: { taskId: 't1' } }))?.name).toBe('TaskDetail');
    expect(notificationTarget(n({ actionType: 'view_invitation', type: 'trainer_invitation', data: { token: 'tok' } }))).toEqual({
      name: 'InviteAccept',
      params: { token: 'tok' },
    });
  });

  it('opens the plan wizard for tomorrow after an evening reminder', () => {
    const now = new Date('2026-12-01T19:00:00Z');
    const route = notificationTarget(
      n({ actionType: 'create_plan', type: 'daily_plan_reminder', data: { reminderTime: 'evening' } }),
      now
    );
    expect(route).toEqual({
      name: 'Tabs',
      params: { screen: 'TodayTab', params: { openPlanWizard: true, planDate: '2026-12-02' } },
    });
  });

  it('opens the circle for an invitation, and Today for cheers, notes and nudges', () => {
    expect(notificationTarget(n({ actionType: 'view_circle', type: 'circle_invitation' }))).toEqual({ name: 'Circle', params: undefined });
    expect(notificationTarget(n({ type: 'nudge_received' }))).toEqual({ name: 'Tabs', params: { screen: 'TodayTab' } });
    expect(notificationTarget(n({ type: 'cheer_received' }))).toEqual({ name: 'Tabs', params: { screen: 'TodayTab' } });
  });

  it('returns null without the id it needs', () => {
    expect(notificationTarget(n({ actionType: 'view_invitation', data: {} }))).toBeNull();
    expect(notificationTarget(n({ actionType: 'none' }))).toBeNull();
  });
});

describe('formatNotificationTime', () => {
  const now = new Date('2026-12-01T12:00:00Z');
  it('formats relative times', () => {
    expect(formatNotificationTime('2026-12-01T11:59:40Z', now)).toBe('Just now');
    expect(formatNotificationTime('2026-12-01T11:55:00Z', now)).toBe('5m ago');
    expect(formatNotificationTime('2026-12-01T09:00:00Z', now)).toBe('3h ago');
    expect(formatNotificationTime('2026-11-29T12:00:00Z', now)).toBe('2d ago');
  });
});
