import type { CircleDetail, CirclePreferences, CircleShareSummary, CircleSubject } from '../types';

// Wording and helpers for managing circle shares, used by the phone's Circle screen and the web /circle page (docs/features/circle.md).

export const CIRCLE_SUBJECT_OPTIONS: { label: string; value: CircleSubject }[] = [
  { label: 'My day', value: 'daily_plan' },
  { label: 'My week', value: 'weekly_intentions' },
  { label: 'A list', value: 'list' },
];

export const CIRCLE_DETAIL_OPTIONS: { label: string; value: CircleDetail }[] = [
  { label: 'Progress only', value: 'progress' },
  { label: 'Titles too', value: 'titles' },
];

/** What followers will see at this detail. */
export function circleDetailHint(subject: CircleSubject, detail: CircleDetail): string {
  if (subject === 'weekly_intentions') {
    return detail === 'progress' ? 'They see bars like “2 of 3”, not what your goals are.' : 'They see your weekly goals and how far along you are.';
  }
  if (subject === 'list') {
    return detail === 'progress' ? 'They see the list’s name and progress bar.' : 'They see its items and what’s done. They can’t edit it.';
  }
  return detail === 'progress' ? 'They see “3 of 5 done”, not what’s on your plan.' : 'They see your items and what’s done. You can hide an item from your circle.';
}

/** The opt-in for celebrations on this kind of share. */
export function circleCelebrateLabel(subject: CircleSubject): string {
  if (subject === 'weekly_intentions') return 'Tell them when I meet a weekly goal';
  if (subject === 'list') return 'Tell them when the list is finished';
  return 'Tell them when I finish my day';
}

export const shareAudienceName = (share: CircleShareSummary): string => share.audience.group?.name ?? share.audience.user?.name ?? 'Someone';

/** "Following: Sam, Alex · 2 invited", by first name. */
export function shareFollowerSummary(share: CircleShareSummary): string {
  const following = share.followers.filter((f) => f.accepted).map((f) => f.name.split(' ')[0]);
  const waiting = share.followers.length - following.length;
  const parts = [following.length ? `Following: ${following.join(', ')}` : 'Nobody following yet'];
  if (waiting) parts.push(`${waiting} invited`);
  return parts.join(' · ');
}

/** Midnight at the end of today, local time: "pause for today". */
export const endOfToday = (now: Date = new Date()): string => {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  return end.toISOString();
};

export const isPausedNow = (pausedUntil: string | null | undefined, now: Date = new Date()): boolean =>
  Boolean(pausedUntil) && new Date(pausedUntil as string) > now;

export type CircleReceiveKey = keyof NonNullable<CirclePreferences['receive']>;

export const CIRCLE_RECEIVE_OPTIONS: { key: CircleReceiveKey; label: string }[] = [
  { key: 'cheers', label: 'Cheers' },
  { key: 'planNotes', label: 'Notes on my day' },
  { key: 'nudges', label: 'Nudges' },
  { key: 'celebrations', label: 'Celebrations from people I follow' },
];

export const QUIET_HOUR_PRESETS: { label: string; start: string; end: string }[] = [
  { label: '22:00–07:00', start: '22:00', end: '07:00' },
  { label: '21:00–08:00', start: '21:00', end: '08:00' },
  { label: '23:00–09:00', start: '23:00', end: '09:00' },
  { label: 'Off', start: '00:00', end: '00:00' },
];

export const DEFAULT_QUIET_HOURS = { start: '22:00', end: '07:00' };
