const { DATE_KEY_RE, TIME_RE, isValidTimeZone } = require('./eventOccurrences');

// Pure: validate + normalise an incoming `eventSchedule` payload for
// create/update. `null` clears the schedule (the task stops being an event).
// Exceptions are server-owned (edited via the occurrence endpoint), so they are
// carried over from `existing` rather than accepted from the client.
const normalizeEventSchedule = (input, existing = null) => {
  if (input === null) return { value: null };
  if (typeof input !== 'object') return { error: 'eventSchedule must be an object' };

  const days = Array.isArray(input.daysOfWeek)
    ? [...new Set(input.daysOfWeek.map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort()
    : [];
  if (days.length === 0) return { error: 'eventSchedule.daysOfWeek needs at least one weekday (0-6)' };
  if (!TIME_RE.test(input.startTime || '')) return { error: 'eventSchedule.startTime must be HH:mm' };
  if (!DATE_KEY_RE.test(input.startDate || '')) return { error: 'eventSchedule.startDate must be YYYY-MM-DD' };
  if (input.endDate && !DATE_KEY_RE.test(input.endDate)) return { error: 'eventSchedule.endDate must be YYYY-MM-DD' };
  if (input.endDate && input.endDate < input.startDate) return { error: 'eventSchedule.endDate is before startDate' };
  if (!isValidTimeZone(input.timezone)) return { error: 'eventSchedule.timezone must be an IANA timezone' };

  const interval = input.intervalWeeks == null ? 1 : Number(input.intervalWeeks);
  if (!Number.isInteger(interval) || interval < 1 || interval > 4) {
    return { error: 'eventSchedule.intervalWeeks must be 1-4' };
  }
  const duration = input.durationMinutes == null ? 60 : Number(input.durationMinutes);
  if (!Number.isInteger(duration) || duration < 5 || duration > 1440) {
    return { error: 'eventSchedule.durationMinutes must be 5-1440' };
  }

  const prev = existing && typeof existing.toObject === 'function' ? existing.toObject() : existing;
  return {
    value: {
      daysOfWeek: days,
      intervalWeeks: interval,
      startTime: input.startTime,
      durationMinutes: duration,
      timezone: input.timezone,
      startDate: input.startDate,
      endDate: input.endDate || null,
      location: typeof input.location === 'string' ? input.location.trim().slice(0, 200) : '',
      exceptions: (prev && prev.exceptions) || [],
    },
  };
};

module.exports = { normalizeEventSchedule };
