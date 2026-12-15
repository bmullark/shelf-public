const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const CircleMoment = require('../models/CircleMoment');
const Encouragement = require('../models/Encouragement');
const Group = require('../models/Group');
const User = require('../models/User');
const { createNotification } = require('./notificationService');
const { dayFor, weekFor, listsFor, viewableShares, subjectOf, PERSON_FIELDS } = require('./circleService');
const { canView, isDone, isQuietTime, todayIn, idOf } = require('./circleProjection');

// Celebrations (docs/features/circle.md): when an owner who opted in finishes
// their day, meets a weekly intention or finishes a shared list, followers get
// a cheerable moment. Each moment happens once (unique owner + key).

const MOMENT_WINDOW_MS = 48 * 60 * 60 * 1000;

const momentMessage = (name, { kind, label }) => {
  if (kind === 'day_done') return `${name} finished everything on their plan today 🎉`;
  if (kind === 'list_done') return `${name} finished ${label} 🎉`;
  return label ? `${name} met their weekly goal: ${label} 🎉` : `${name} met a weekly goal 🎉`;
};

/** Followers who can see one of `shares` right now and want celebrations (muted follows don't). */
async function celebrationAudience(shares) {
  const follows = await CircleFollow.find({ share: { $in: shares.map((s) => s._id) }, status: 'following' });
  const groupIds = shares.map((s) => s.audience?.group).filter(Boolean);
  const groups = groupIds.length ? await Group.find({ _id: { $in: groupIds } }).select('users') : [];
  const membersOf = new Map(groups.map((g) => [idOf(g), g.users]));
  const shareById = new Map(shares.map((s) => [idOf(s), s]));
  const ids = new Set(follows
    .filter((follow) => {
      const share = shareById.get(idOf(follow.share));
      return canView({ share, follow, viewerId: follow.follower, groupMemberIds: membersOf.get(idOf(share?.audience?.group)) || [] });
    })
    .map((f) => idOf(f.follower)));
  const users = await User.find({ _id: { $in: [...ids] } }).select('circlePreferences');
  return users.filter((u) => u.circlePreferences?.receive?.celebrations !== false);
}

async function recordMoment(owner, spec, shares) {
  let moment;
  try {
    moment = await CircleMoment.create({ owner: owner._id, ...spec });
  } catch (error) {
    if (error?.code === 11000) return null;
    throw error;
  }
  const audience = await celebrationAudience(shares);
  await Promise.all(audience.map((follower) => createNotification({
    recipientId: follower._id,
    type: 'circle_celebration',
    title: 'Celebrate',
    message: momentMessage(owner.name, moment),
    data: { momentId: idOf(moment), ownerId: idOf(owner) },
    actionType: 'view_circle',
    quiet: isQuietTime(follower.circlePreferences),
  }).catch((error) => console.error('celebration notification failed', error))));
  return moment;
}

/** Called after `owner` completes something: a finished day or a met weekly intention becomes a moment. */
async function celebrateMyProgress(owner) {
  const shares = await CircleShare.find({ owner: owner._id, celebrate: true, subject: { $in: ['daily_plan', 'weekly_intentions'] } });
  if (!shares.length) return [];
  const day = todayIn(owner.circlePreferences?.timezone || 'UTC');
  const created = [];

  const dayShares = shares.filter((s) => subjectOf(s) === 'daily_plan');
  if (dayShares.length) {
    const view = await dayFor(owner._id, day, 'progress');
    if (isDone(view.progress)) created.push(await recordMoment(owner, { kind: 'day_done', subject: 'daily_plan', key: `day:${day}`, day }, dayShares));
  }

  const weekShares = shares.filter((s) => s.subject === 'weekly_intentions');
  if (weekShares.length) {
    // Name the intention only when every audience it reaches sees titles.
    const detail = weekShares.every((s) => s.detail === 'titles') ? 'titles' : 'progress';
    const week = await weekFor(owner._id, day, detail);
    for (const intent of week.intentions.filter((i) => i.met)) {
      created.push(await recordMoment(owner, {
        kind: 'intention_met',
        subject: 'weekly_intentions',
        key: `intention:${week.weekStart}:${intent._id}`,
        label: intent.label || '',
        day,
      }, weekShares));
    }
  }
  return created.filter(Boolean);
}

/** Called after an item on `listId` is done: each owner sharing that list with celebrations gets a moment once it's finished. */
async function celebrateList(listId) {
  const shares = await CircleShare.find({ subject: 'list', list: listId, celebrate: true });
  if (!shares.length) return [];
  const owners = await User.find({ _id: { $in: [...new Set(shares.map((s) => idOf(s.owner)))] } }).select('name circlePreferences');
  const created = [];
  for (const owner of owners) {
    const mine = shares.filter((s) => idOf(s.owner) === idOf(owner));
    const [list] = await listsFor(owner._id, mine);
    if (list && isDone(list.progress)) {
      const day = todayIn(owner.circlePreferences?.timezone || 'UTC');
      created.push(await recordMoment(owner, { kind: 'list_done', subject: 'list', list: listId, key: `list:${idOf(listId)}`, label: list.name, day }, mine));
    }
  }
  return created.filter(Boolean);
}

/** Fire-and-forget wrapper for controllers: celebrations never fail a request. */
const celebrateAfterDone = (owner, listId) => {
  Promise.all([celebrateMyProgress(owner), listId ? celebrateList(listId) : []])
    .catch((error) => console.error('circle celebration failed', error));
};

const momentVisible = (moment, shares) => shares.some((s) =>
  subjectOf(s) === moment.subject && (moment.subject !== 'list' || idOf(s.list) === idOf(moment.list)));

/** Recent moments from people `viewerId` follows, through a share they can still see, with the viewer's own cheer. */
async function momentsFor(viewerId, now = new Date()) {
  const follows = await CircleFollow.find({ follower: viewerId, status: { $in: ['following', 'muted'] } }).select('owner');
  const ownerIds = [...new Set(follows.map((f) => idOf(f.owner)))];
  if (!ownerIds.length) return [];
  const moments = await CircleMoment.find({ owner: { $in: ownerIds }, createdAt: { $gte: new Date(now.getTime() - MOMENT_WINDOW_MS) } })
    .populate('owner', PERSON_FIELDS)
    .sort({ createdAt: -1 })
    .limit(30);
  if (!moments.length) return [];
  const sharesByOwner = new Map();
  for (const ownerId of new Set(moments.map((m) => idOf(m.owner)))) sharesByOwner.set(ownerId, await viewableShares(ownerId, viewerId, now));
  const visible = moments.filter((m) => momentVisible(m, sharesByOwner.get(idOf(m.owner)) || []));
  const cheers = await Encouragement.find({ from: viewerId, targetKey: { $in: visible.map((m) => `moment:${m._id}`) } }).select('targetKey emoji');
  const cheerOf = new Map(cheers.map((c) => [c.targetKey, c.emoji]));
  return visible.map((m) => ({
    _id: m._id,
    kind: m.kind,
    label: m.label,
    day: m.day,
    createdAt: m.createdAt,
    person: m.owner,
    myCheer: cheerOf.get(`moment:${m._id}`) || null,
  }));
}

module.exports = { celebrateMyProgress, celebrateList, celebrateAfterDone, momentsFor, momentMessage, momentVisible };
