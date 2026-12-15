// Pure helpers for the circle (docs/features/circle.md): what a follower may
// see of someone's day, and when pushes stay quiet. No database access here.

const DETAIL_RANK = { progress: 1, titles: 2 };
const VISIBLE_FOLLOW = ['following', 'muted'];

const idOf = (value) => String(value && value._id ? value._id : value);

/** YYYY-MM-DD of a UTC-midnight plan date. */
const dateKey = (date) => new Date(date).toISOString().slice(0, 10);

/** YYYY-MM-DD for `now` as seen in `timezone`. */
const todayIn = (timezone, now = new Date()) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return dateKey(now);
  }
};

const minutesIn = (timezone, now) => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return get('hour') * 60 + get('minute');
  } catch {
    return now.getUTCHours() * 60 + now.getUTCMinutes();
  }
};

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

/** True inside the recipient's quiet hours (a window may wrap past midnight). */
const isQuietTime = (prefs, now = new Date()) => {
  const start = toMinutes(prefs?.quietHours?.start);
  const end = toMinutes(prefs?.quietHours?.end);
  if (start === null || end === null || start === end) return false;
  const current = minutesIn(prefs?.timezone || 'UTC', now);
  return start < end ? current >= start && current < end : current >= start || current < end;
};

const isPaused = (pausedUntil, now = new Date()) => Boolean(pausedUntil) && new Date(pausedUntil) > now;

/** A follow lets its follower see the day while the share is live and they're still in its audience. */
const canView = ({ share, follow, viewerId, groupMemberIds = [] }, now = new Date()) => {
  if (!share || !follow || !VISIBLE_FOLLOW.includes(follow.status)) return false;
  if (isPaused(share.pausedUntil, now)) return false;
  if (share.audience?.user) return idOf(share.audience.user) === idOf(viewerId);
  return groupMemberIds.map(idOf).includes(idOf(viewerId));
};

/** The most detailed of several shares a viewer can see. */
const widestDetail = (shares) =>
  shares.reduce((best, s) => (DETAIL_RANK[s.detail] > DETAIL_RANK[best] ? s.detail : best), 'progress');

const itemStatus = (item) => {
  if (item.status === 'completed' || item.task?.state === 'done') return 'done';
  if (item.status === 'in_progress' || item.task?.state === 'in_progress') return 'in_progress';
  return item.status === 'skipped' ? 'skipped' : 'todo';
};

/**
 * What a follower sees of a plan. Hidden and skipped items are left out of the
 * counts too, so nothing reads as "missed". Titles only at `titles` detail.
 */
const projectDay = (plan, detail) => {
  const items = (plan?.items || [])
    .filter((item) => item.task && typeof item.task === 'object' && !item.task.hiddenFromCircle)
    .map((item) => ({ task: idOf(item.task), title: item.task.title, status: itemStatus(item), order: item.order ?? 0 }))
    .filter((item) => item.status !== 'skipped')
    .sort((a, b) => a.order - b.order);

  const progress = {
    done: items.filter((i) => i.status === 'done').length,
    inProgress: items.filter((i) => i.status === 'in_progress').length,
    total: items.length,
  };
  return {
    detail,
    progress,
    items: detail === 'titles' ? items.map(({ task, title, status }) => ({ task, title, status })) : [],
  };
};

const isDone = (progress) => progress.total > 0 && progress.done === progress.total;

const taskOf = (item) => (item.task && typeof item.task === 'object' ? item.task : null);

/**
 * A week's intentions ("gym 2 of 3"), counted from the days' plans: an item
 * counts once per day it was done. List intentions count items from that
 * list; free-text ones count their own task. Labels only at `titles` detail.
 */
const projectWeek = (intentions = [], plans = [], detail) => {
  const doneItems = plans.flatMap((plan) => (plan.items || [])
    .map(taskOf)
    .filter((task, i) => task && !task.hiddenFromCircle && itemStatus(plan.items[i]) === 'done'));
  return (intentions || [])
    .filter((intent) => !(intent.task && typeof intent.task === 'object' && intent.task.hiddenFromCircle))
    .map((intent) => {
      const listId = intent.list ? idOf(intent.list) : null;
      const taskId = intent.task ? idOf(intent.task) : null;
      const done = doneItems.filter((task) => (listId ? idOf(task.list) === listId : taskId && idOf(task) === taskId)).length;
      const target = intent.targetCount ?? 1;
      const label = intent.label || (intent.list && typeof intent.list === 'object' ? intent.list.name : '') || '';
      return { _id: idOf(intent), label: detail === 'titles' ? label : null, done, target, met: done >= target };
    });
};

const LIST_ITEM_CAP = 50;

/** A shared list: its progress bar, and its open then done titles at `titles` detail. */
const projectList = (list, tasks = [], detail) => {
  const visible = tasks.filter((t) => !t.hiddenFromCircle);
  const status = (t) => (t.state === 'done' ? 'done' : t.state === 'in_progress' ? 'in_progress' : 'todo');
  const progress = {
    done: visible.filter((t) => t.state === 'done').length,
    inProgress: visible.filter((t) => t.state === 'in_progress').length,
    total: visible.length,
  };
  const ordered = [...visible.filter((t) => t.state !== 'done'), ...visible.filter((t) => t.state === 'done')];
  return {
    _id: idOf(list),
    name: list.name,
    detail,
    progress,
    items: detail === 'titles' ? ordered.slice(0, LIST_ITEM_CAP).map((t) => ({ task: idOf(t), title: t.title, status: status(t) })) : [],
  };
};

module.exports = { dateKey, todayIn, isQuietTime, isPaused, canView, widestDetail, projectDay, projectWeek, projectList, isDone, idOf, VISIBLE_FOLLOW };
