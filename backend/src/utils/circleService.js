const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const Group = require('../models/Group');
const User = require('../models/User');
const DailyPlan = require('../models/DailyPlan');
const WeeklyPlan = require('../models/WeeklyPlan');
const List = require('../models/List');
const Task = require('../models/Task');
const Encouragement = require('../models/Encouragement');
const { createNotification } = require('./notificationService');
const { canView, widestDetail, projectDay, projectWeek, projectList, dateKey, idOf } = require('./circleProjection');

// Database side of the circle (docs/features/circle.md). Group shares reach
// whoever is in the group now: follows are created when the share is made and
// topped up for new members when they next open their circle.

const PERSON_FIELDS = 'name image_url';

const sendCircleInvitation = (recipientId, owner, followId) =>
  createNotification({
    recipientId,
    type: 'circle_invitation',
    title: 'Circle invitation',
    message: `${owner.name} wants to share how their day is going with you`,
    data: { followId: idOf(followId), ownerId: idOf(owner) },
    actionRequired: true,
    actionType: 'view_circle',
  }).catch((error) => console.error('circle invitation failed', error));

const audienceMembers = async (share) => {
  if (share.audience?.user) return [idOf(share.audience.user)];
  const group = await Group.findById(share.audience.group).select('users');
  return (group?.users || []).map(idOf).filter((id) => id !== idOf(share.owner));
};

/** Pending follows (and an invitation) for audience members who have none yet. */
async function syncFollowsForShare(share, owner) {
  const members = await audienceMembers(share);
  const existing = await CircleFollow.find({ share: share._id }).select('follower');
  const known = new Set(existing.map((f) => idOf(f.follower)));
  const fresh = members.filter((id) => !known.has(id));
  if (!fresh.length) return [];
  const created = await CircleFollow.insertMany(fresh.map((follower) => ({ share: share._id, follower, owner: share.owner })));
  await Promise.all(created.map((follow) => sendCircleInvitation(follow.follower, owner, follow._id)));
  return created;
}

/** Group shares that reached a group after the viewer joined it. */
async function syncFollowsForViewer(viewerId) {
  const groups = await Group.find({ users: viewerId }).select('_id');
  if (!groups.length) return;
  const shares = await CircleShare.find({ 'audience.group': { $in: groups.map((g) => g._id) }, owner: { $ne: viewerId } });
  if (!shares.length) return;
  const follows = await CircleFollow.find({ follower: viewerId, share: { $in: shares.map((s) => s._id) } }).select('share');
  const followed = new Set(follows.map((f) => idOf(f.share)));
  const missing = shares.filter((s) => !followed.has(idOf(s._id)));
  if (!missing.length) return;
  const owners = await User.find({ _id: { $in: missing.map((s) => s.owner) } }).select(PERSON_FIELDS);
  const ownerById = new Map(owners.map((o) => [idOf(o), o]));
  const created = await CircleFollow.insertMany(missing.map((s) => ({ share: s._id, follower: viewerId, owner: s.owner })));
  await Promise.all(created.map((follow) => {
    const owner = ownerById.get(idOf(follow.owner));
    return owner ? sendCircleInvitation(viewerId, owner, follow._id) : null;
  }));
}

/** Shares of `ownerId`'s that `viewerId` may see right now. */
async function viewableShares(ownerId, viewerId, now = new Date()) {
  const follows = await CircleFollow.find({ owner: ownerId, follower: viewerId }).populate('share');
  const groupIds = follows.map((f) => f.share?.audience?.group).filter(Boolean);
  const groups = groupIds.length ? await Group.find({ _id: { $in: groupIds } }).select('users') : [];
  const membersOf = new Map(groups.map((g) => [idOf(g), g.users]));
  return follows
    .filter((follow) => canView({
      share: follow.share,
      follow,
      viewerId,
      groupMemberIds: follow.share?.audience?.group ? membersOf.get(idOf(follow.share.audience.group)) || [] : [],
    }, now))
    .map((follow) => follow.share);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY_DAY = { detail: 'progress', progress: { done: 0, inProgress: 0, total: 0 }, items: [] };

const subjectOf = (share) => share.subject || 'daily_plan';

async function dayFor(ownerId, date, detail) {
  const plan = await DailyPlan.findOne({ user: ownerId, date: DailyPlan.normalizeDate(date) })
    .populate('items.task', 'title state hiddenFromCircle');
  return projectDay(plan, detail);
}

/** The week (Monday–Sunday) around `date`: intention progress from that week's daily plans. */
async function weekFor(ownerId, date, detail) {
  const weekStart = WeeklyPlan.getWeekStart(new Date(date));
  const [week, plans] = await Promise.all([
    WeeklyPlan.findOne({ user: ownerId, weekStartDate: weekStart })
      .populate('intentions.list', 'name')
      .populate('intentions.task', 'hiddenFromCircle'),
    DailyPlan.find({ user: ownerId, date: { $gte: weekStart, $lt: new Date(weekStart.getTime() + 7 * DAY_MS) } })
      .populate('items.task', 'list state hiddenFromCircle'),
  ]);
  return { detail, weekStart: dateKey(weekStart), intentions: projectWeek(week?.intentions, plans, detail) };
}

/** Each shared list the owner can still open, at the widest detail it's shared at. */
async function listsFor(ownerId, shares) {
  if (!shares.length) return [];
  const detailOf = new Map();
  for (const share of shares) {
    const id = idOf(share.list);
    detailOf.set(id, widestDetail([share, { detail: detailOf.get(id) || 'progress' }]));
  }
  const lists = (await List.find({ _id: { $in: [...detailOf.keys()] } }).select('name owner members'))
    .filter((l) => l.hasAccess(ownerId));
  if (!lists.length) return [];
  const tasks = await Task.find({ list: { $in: lists.map((l) => l._id) }, parent: { $exists: false }, archivedAt: null })
    .select('title state hiddenFromCircle list sortOrder')
    .sort({ sortOrder: 1 });
  return lists.map((list) => projectList(list, tasks.filter((t) => idOf(t.list) === idOf(list)), detailOf.get(idOf(list))));
}

/**
 * Everything `ownerId` shares with `viewerId`, as they may see it on `date`:
 * the day (counts and maybe titles), the week's intentions and any shared
 * lists. Null when nothing is shared with them.
 */
async function projectFor(ownerId, viewerId, date) {
  const shares = await viewableShares(ownerId, viewerId);
  if (!shares.length) return null;
  const of = (subject) => shares.filter((s) => subjectOf(s) === subject);
  const [dayShares, weekShares, listShares] = [of('daily_plan'), of('weekly_intentions'), of('list')];
  const [day, week, lists] = await Promise.all([
    dayShares.length ? dayFor(ownerId, date, widestDetail(dayShares)) : null,
    weekShares.length ? weekFor(ownerId, date, widestDetail(weekShares)) : null,
    listsFor(ownerId, listShares),
  ]);
  return { sharesDay: Boolean(day), ...(day || EMPTY_DAY), week, lists };
}

/** Removing a contact ends direct shares both ways and drops what's pending between the two. */
async function endCircleBetween(a, b) {
  const shares = await CircleShare.find({
    $or: [{ owner: a, 'audience.user': b }, { owner: b, 'audience.user': a }],
  }).select('_id');
  const ids = shares.map((s) => s._id);
  await CircleFollow.deleteMany({ share: { $in: ids } });
  await CircleShare.deleteMany({ _id: { $in: ids } });
  await Encouragement.deleteMany({ $or: [{ from: a, to: b }, { from: b, to: a }], kind: { $in: ['plan_note', 'nudge'] }, seenAt: null });
}

module.exports = { endCircleBetween, syncFollowsForShare, syncFollowsForViewer, viewableShares, projectFor, dayFor, weekFor, listsFor, audienceMembers, subjectOf, PERSON_FIELDS };
