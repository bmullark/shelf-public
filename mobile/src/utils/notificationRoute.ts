import type { AppNotification } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { weekStartForReminder } from './week';

type Route = { [K in keyof RootStackParamList]: { name: K; params: RootStackParamList[K] } }[keyof RootStackParamList];

const str = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);
const isoDay = (d: Date) => d.toISOString().split('T')[0];

/** Cheers, notes and nudges land on Today, where they show. */
const CIRCLE_TODAY_TYPES = ['cheer_received', 'plan_note_received', 'nudge_received'];

/** Where tapping an in-app notification goes, or null when it has no destination. */
export function notificationTarget(notification: AppNotification, now: Date = new Date()): Route | null {
  const data = notification.data ?? {};
  if (CIRCLE_TODAY_TYPES.includes(notification.type)) return { name: 'Tabs', params: { screen: 'TodayTab' } };
  switch (notification.actionType) {
    case 'view_circle':
      return { name: 'Circle', params: undefined };
    case 'view_task': {
      const taskId = str(data.taskId);
      return taskId ? { name: 'TaskDetail', params: { taskId } } : null;
    }
    case 'view_list': {
      const listId = str(data.listId);
      if (!listId) return null;
      return notification.type === 'programme_assigned'
        ? { name: 'WorkoutPhase', params: { phaseId: listId } }
        : { name: 'ListDetail', params: { listId } };
    }
    case 'view_invitation': {
      const token = str(data.token);
      return token ? { name: 'InviteAccept', params: { token } } : null;
    }
    case 'create_plan': {
      if (notification.type === 'daily_plan_reminder') {
        const d = new Date(now);
        if (!data.targetDate && data.reminderTime === 'evening') d.setDate(d.getDate() + 1);
        const planDate = str(data.targetDate) ?? isoDay(d);
        return { name: 'Tabs', params: { screen: 'TodayTab', params: { openPlanWizard: true, planDate } } };
      }
      if (notification.type === 'weekly_plan_reminder' || notification.type === 'weekend_plan_reminder') {
        const weekStartDate =
          str(data.targetWeekStartDate) ?? weekStartForReminder(notification.type, str(data.reminderTime), now);
        return { name: 'Tabs', params: { screen: 'TodayTab', params: { openWeeklyWizard: true, weekStartDate } } };
      }
      return { name: 'Tabs', params: undefined };
    }
    default:
      return null;
  }
}

