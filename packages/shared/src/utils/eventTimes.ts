import type { DeadlineDraft, EventTimesDraft, List } from '../types';
import { dayKey } from './calendar';

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** 'YYYY-MM-DD' + 'HH:mm' (local) → ISO. */
const atTime = (key: string, time: string): string => {
  const [y, m, d] = key.split('-').map(Number);
  const [h, min] = (time || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, min || 0).toISOString();
};

export const DEFAULT_EVENT_START = '19:00';

/** A saved event's start/end as a form edits them. */
export const eventTimesFromList = (list: Pick<List, 'deadline' | 'endsAt' | 'allDay'>): EventTimesDraft => ({
  deadline: list.deadline ? dayKey(new Date(list.deadline)) : null,
  endsAt: list.endsAt ? dayKey(new Date(list.endsAt)) : null,
  startTime: list.deadline ? hhmm(new Date(list.deadline)) : DEFAULT_EVENT_START,
  endTime: list.endsAt ? hhmm(new Date(list.endsAt)) : '',
  allDay: Boolean(list.allDay),
});

/**
 * An event's start/end as the API stores them (`deadline` / `endsAt`). All-day
 * events sit at local midnight. An end time with no end date ends the same day.
 * An end before the start is pulled up to the start.
 */
export const eventTimesToIso = (draft: EventTimesDraft): { deadline: string | null; endsAt: string | null; allDay: boolean } => {
  if (!draft.deadline) return { deadline: null, endsAt: null, allDay: draft.allDay };
  if (draft.allDay) {
    return { deadline: atTime(draft.deadline, '00:00'), endsAt: draft.endsAt ? atTime(draft.endsAt, '00:00') : null, allDay: true };
  }
  const deadline = atTime(draft.deadline, draft.startTime);
  if (!draft.endsAt && !draft.endTime) return { deadline, endsAt: null, allDay: false };
  const endsAt = atTime(draft.endsAt ?? draft.deadline, draft.endTime || draft.startTime);
  return { deadline, endsAt: endsAt < deadline ? deadline : endsAt, allDay: false };
};

/** A list's due date as a form edits it. The time is '' when it's due on the day: saved
 *  as all day, or (lists saved before deadlines had times) at local midnight. */
export const deadlineFromList = (list: Pick<List, 'deadline' | 'allDay'>): DeadlineDraft => {
  if (!list.deadline) return { deadline: null, time: '' };
  const d = new Date(list.deadline);
  const time = hhmm(d);
  return { deadline: dayKey(d), time: list.allDay || time === '00:00' ? '' : time };
};

/** A due date as the API stores it: at the time, or at local midnight with `allDay`. */
export const deadlineToIso = (draft: DeadlineDraft): { deadline: string | null; allDay: boolean } => {
  if (!draft.deadline) return { deadline: null, allDay: false };
  return draft.time ? { deadline: atTime(draft.deadline, draft.time), allDay: false } : { deadline: atTime(draft.deadline, '00:00'), allDay: true };
};
