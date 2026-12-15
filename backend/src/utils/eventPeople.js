const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');

const idOf = (v) => (v ? String(v._id || v) : null);

/** Mongo filter: tasks the viewer may see (everything except other people's private rows). */
const visibleTaskFilter = (userId) => ({ $or: [{ isPrivate: { $ne: true } }, { owner: userId }] });

/**
 * Mongo filter matching events that are over: past their end, or (with no end)
 * dated before today. Used to stop suggesting an event's build-up tasks.
 */
const finishedEventFilter = (now) => {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  return {
    type: 'event',
    $or: [{ endsAt: { $lt: now } }, { endsAt: null, deadline: { $lt: startOfToday } }],
  };
};

/** `attendance` with `userId`'s row set to `status` (added if missing). Pure. */
const withAttendance = (attendance, userId, status, now = new Date()) => {
  const id = idOf(userId);
  const respondedAt = status === 'invited' ? null : now;
  const rows = (attendance || []).map((a) => ({ user: a.user, status: a.status, respondedAt: a.respondedAt ?? null }));
  const row = rows.find((a) => idOf(a.user) === id);
  if (row) {
    row.status = status;
    row.respondedAt = respondedAt;
    return rows;
  }
  return [...rows, { user: userId, status, respondedAt }];
};

/** `attendance` without `userId`'s row. Pure. */
const withoutAttendance = (attendance, userId) => (attendance || []).filter((a) => idOf(a.user) !== idOf(userId));

/** The non-private lists an event's rows open: everyone on the event shares these. */
const sharedSubListIds = async (eventId) => {
  const links = await Task.find({ list: eventId, subList: { $ne: null }, isPrivate: { $ne: true }, archivedAt: null }).select('subList');
  return [...new Set(links.map((t) => idOf(t.subList)))];
};

/** Gives people access to lists (members + their own `lists` index). */
const grantLists = async (listIds, userIds) => {
  if (listIds.length === 0 || userIds.length === 0) return;
  await List.updateMany({ _id: { $in: listIds } }, { $addToSet: { members: { $each: userIds } } });
  await User.updateMany({ _id: { $in: userIds } }, { $addToSet: { lists: { $each: listIds } } });
};

/** Takes one person off lists they don't own. */
const revokeLists = async (listIds, userId) => {
  if (listIds.length === 0) return;
  await List.updateMany({ _id: { $in: listIds }, owner: { $ne: userId } }, { $pull: { members: userId, admins: userId } });
  await User.updateOne({ _id: userId }, { $pull: { lists: { $in: listIds }, pinnedLists: { $in: listIds } } });
};

/**
 * Records someone's reply to an event. "Can't go" takes them off the event and
 * its shared lists (so they stop getting its updates) but keeps their row so the
 * organisers see the answer. Saves `event`.
 */
const respondToEvent = async (event, userId, status) => {
  event.attendance = withAttendance(event.attendance, userId, status);
  if (status === 'declined') {
    event.members = event.members.filter((m) => idOf(m) !== idOf(userId));
    event.admins = event.admins.filter((a) => idOf(a) !== idOf(userId));
    await event.save();
    await revokeLists([idOf(event._id), ...(await sharedSubListIds(event._id))], userId);
    return event;
  }
  await event.save();
  return event;
};

module.exports = {
  idOf,
  visibleTaskFilter,
  finishedEventFilter,
  withAttendance,
  withoutAttendance,
  sharedSubListIds,
  grantLists,
  revokeLists,
  respondToEvent,
};
