/**
 * Week-boundary helpers for weekly/weekend plan reminders.
 *
 * Weeks run Monday -> Sunday, mirroring WeeklyPlan.getWeekStart, so the client
 * opens the same week the reminder targets. Kept free of side-effecting deps
 * (no Expo / DB) so they stay pure and unit-testable.
 */

/**
 * Start of the week (Monday, UTC) containing `date`, as YYYY-MM-DD.
 */
function getWeekStartDate(date = new Date()) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

/**
 * Which week a weekly reminder should open, given weeks run Monday -> Sunday.
 * - `sunday_evening` fires on the last day of the current week to plan the
 *   *upcoming* week (the Monday about to start) -> next week's Monday.
 * - `monday_morning` fires on the first day of the week it targets -> this week.
 * - weekend fires mid-week (Friday) for the current week's Sat/Sun tail.
 */
function computeTargetWeekStart(time, now = new Date()) {
  if (time === 'sunday_evening') {
    const next = new Date(now);
    next.setUTCDate(next.getUTCDate() + 1); // roll into the upcoming week
    return getWeekStartDate(next);
  }
  return getWeekStartDate(now);
}

module.exports = { getWeekStartDate, computeTargetWeekStart };
