// Pure, timezone-aware expansion of a recurring event Task (`task.eventSchedule`)
// into concrete occurrences. Occurrences are never stored — they are computed
// for a window on read. Per-occurrence cancel / move overrides live in
// `eventSchedule.exceptions`, keyed by the occurrence's *original* local date.
//
// Wall-clock times ("Wed 11:00") are interpreted in the event's IANA timezone,
// so an 11:00 lesson stays at 11:00 across DST changes.

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_WINDOW_DAYS = 400;

const pad = (n) => String(n).padStart(2, '0');

const isValidTimeZone = (tz) => {
  if (!tz || typeof tz !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const formatters = new Map();
const formatterFor = (tz) => {
  if (!formatters.has(tz)) {
    formatters.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }));
  }
  return formatters.get(tz);
};

const partsInZone = (ms, tz) => {
  const parts = {};
  for (const p of formatterFor(tz).formatToParts(new Date(ms))) parts[p.type] = p.value;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
};

const zoneOffsetMs = (ms, tz) => {
  const p = partsInZone(ms, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
};

// Local wall-clock (date key + HH:mm) in `tz` → UTC epoch ms.
const zonedToUtcMs = (dateKey, time, tz) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const naive = Date.UTC(y, m - 1, d, h, mi);
  const first = naive - zoneOffsetMs(naive, tz);
  return naive - zoneOffsetMs(first, tz);
};

const dateKeyInZone = (ms, tz) => {
  const p = partsInZone(ms, tz);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
};

const addDays = (key, n) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

const dayOfWeekOfKey = (key) => new Date(`${key}T00:00:00Z`).getUTCDay();

const mondayOfKey = (key) => addDays(key, -((dayOfWeekOfKey(key) + 6) % 7));

const weeksBetween = (fromKey, toKey) =>
  Math.round((Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`)) / (7 * DAY_MS));

const plain = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject() : doc);

// Occurrences of `task` whose start falls in [fromMs, toMs]. Cancelled
// occurrences are included (status 'cancelled') so planners can show/restore them.
const expandOccurrences = (task, fromMs, toMs) => {
  const schedule = plain(task && task.eventSchedule);
  if (!schedule || !schedule.startTime || !schedule.startDate) return [];
  const days = schedule.daysOfWeek || [];
  if (days.length === 0) return [];

  const tz = isValidTimeZone(schedule.timezone) ? schedule.timezone : 'UTC';
  const interval = Math.max(1, schedule.intervalWeeks || 1);
  const duration = schedule.durationMinutes || 60;
  const exceptions = new Map((schedule.exceptions || []).map((e) => [e.date, e]));
  const anchorMonday = mondayOfKey(schedule.startDate);

  // Pad the scan by a week either side so occurrences *moved into* the window
  // from an adjacent original date are still found.
  let key = addDays(dateKeyInZone(fromMs, tz), -7);
  if (key < schedule.startDate) key = schedule.startDate;
  const lastKey = addDays(dateKeyInZone(toMs, tz), 7);

  const out = [];
  for (let i = 0; key <= lastKey && i < MAX_WINDOW_DAYS + 14; i += 1, key = addDays(key, 1)) {
    if (schedule.endDate && key > schedule.endDate) break;
    if (!days.includes(dayOfWeekOfKey(key))) continue;
    if (weeksBetween(anchorMonday, mondayOfKey(key)) % interval !== 0) continue;

    const ex = exceptions.get(key);
    const status = ex ? ex.status : 'scheduled';
    const moved = status === 'moved';
    const date = moved && ex.newDate ? ex.newDate : key;
    const startTime = moved && ex.newStartTime ? ex.newStartTime : schedule.startTime;
    const startMs = zonedToUtcMs(date, startTime, tz);
    if (startMs < fromMs || startMs > toMs) continue;

    out.push({
      occurrenceDate: key,
      date,
      startTime,
      durationMinutes: duration,
      start: new Date(startMs).toISOString(),
      end: new Date(startMs + duration * 60 * 1000).toISOString(),
      status,
    });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
};

// The most recent non-cancelled occurrence starting strictly before `beforeMs`
// (bounded look-back), or null. Used for "practised N× since the last lesson".
const previousOccurrence = (task, beforeMs) => {
  const schedule = plain(task && task.eventSchedule);
  if (!schedule) return null;
  const lookBackDays = 7 * Math.max(1, schedule.intervalWeeks || 1) + 7;
  const prior = expandOccurrences(task, beforeMs - lookBackDays * DAY_MS, beforeMs - 1)
    .filter((o) => o.status !== 'cancelled');
  return prior.length > 0 ? prior[prior.length - 1] : null;
};

// Apply a cancel / move / restore to an occurrence. Returns a new exceptions
// array; restoring ('scheduled') removes the override.
const applyOccurrenceException = (exceptions = [], { date, status, newDate, newStartTime }) => {
  const rest = exceptions.map(plain).filter((e) => e.date !== date);
  if (status === 'scheduled') return rest;
  if (status === 'cancelled') return [...rest, { date, status }];
  return [...rest, { date, status: 'moved', newDate: newDate || date, newStartTime: newStartTime || undefined }];
};

module.exports = {
  DATE_KEY_RE,
  TIME_RE,
  MAX_WINDOW_DAYS,
  isValidTimeZone,
  zonedToUtcMs,
  dateKeyInZone,
  addDays,
  expandOccurrences,
  previousOccurrence,
  applyOccurrenceException,
};
