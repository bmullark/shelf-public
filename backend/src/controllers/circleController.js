const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const Group = require('../models/Group');
const List = require('../models/List');
const User = require('../models/User');
const Encouragement = require('../models/Encouragement');
const Notification = require('../models/Notification');
const { syncFollowsForShare, syncFollowsForViewer, projectFor, subjectOf, PERSON_FIELDS } = require('../utils/circleService');
const { momentsFor } = require('../utils/circleCelebrations');
const { idOf, todayIn } = require('../utils/circleProjection');

// Circle: share how your day, week or a list is going with a contact or a
// group, and follow theirs. See docs/features/circle.md.

class CircleError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error instanceof CircleError) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
};

const dayParam = (req) => req.query.date || todayIn(req.user.circlePreferences?.timezone || 'UTC');

const ownShare = async (id, userId) => {
  const share = await CircleShare.findById(id);
  if (!share || idOf(share.owner) !== idOf(userId)) throw new CircleError(404, 'Share not found');
  return share;
};

const ownFollow = async (id, userId) => {
  const follow = await CircleFollow.findById(id);
  if (!follow || idOf(follow.follower) !== idOf(userId)) throw new CircleError(404, 'Invitation not found');
  return follow;
};

const listRef = (list) => (list && list.name ? { _id: list._id, name: list.name } : null);

const shareView = (share, follows) => ({
  _id: share._id,
  subject: subjectOf(share),
  list: listRef(share.list),
  detail: share.detail,
  celebrate: Boolean(share.celebrate),
  pausedUntil: share.pausedUntil,
  audience: {
    group: share.audience.group ? { _id: share.audience.group._id, name: share.audience.group.name, type: share.audience.group.type } : null,
    user: share.audience.user ? { _id: share.audience.user._id, name: share.audience.user.name, image_url: share.audience.user.image_url } : null,
  },
  followers: follows
    .filter((f) => idOf(f.share) === idOf(share._id) && f.status !== 'declined')
    .map((f) => ({ _id: f.follower._id, name: f.follower.name, image_url: f.follower.image_url, accepted: f.status !== 'pending' })),
});

// GET /api/circle?date= — my shares, the people I follow (with that day's progress), pending invitations.
const getCircle = handle(async (req, res) => {
  const userId = req.user._id;
  await syncFollowsForViewer(userId);
  const date = dayParam(req);

  const shares = await CircleShare.find({ owner: userId })
    .populate('audience.group', 'name type')
    .populate('audience.user', PERSON_FIELDS)
    .populate('list', 'name')
    .sort({ createdAt: 1 });
  const shareFollows = await CircleFollow.find({ share: { $in: shares.map((s) => s._id) } }).populate('follower', PERSON_FIELDS);

  const follows = await CircleFollow.find({ follower: userId, status: { $ne: 'declined' } })
    .populate('owner', PERSON_FIELDS)
    .populate({ path: 'share', select: 'detail audience subject list', populate: { path: 'list', select: 'name' } });
  const invitations = follows
    .filter((f) => f.status === 'pending' && f.owner && f.share)
    .map((f) => ({ _id: f._id, owner: f.owner, detail: f.share.detail, subject: subjectOf(f.share), list: listRef(f.share.list) }));

  const people = new Map();
  follows.filter((f) => f.status !== 'pending' && f.owner).forEach((f) => {
    const key = idOf(f.owner);
    const entry = people.get(key) || { person: f.owner, follows: [] };
    entry.follows.push({ _id: f._id, status: f.status });
    people.set(key, entry);
  });
  const following = (await Promise.all([...people.values()].map(async ({ person, follows: mine }) => {
    const day = await projectFor(person._id, userId, date);
    return day ? { person, follows: mine, muted: mine.every((f) => f.status === 'muted'), day } : null;
  }))).filter(Boolean);

  res.json({
    date,
    shares: shares.map((s) => shareView(s, shareFollows)),
    following,
    invitations,
    moments: await momentsFor(userId),
    preferences: req.user.circlePreferences || {},
  });
});

// POST /api/circle/shares — share my day, my week or a list with a contact or a group I'm in.
const createShare = handle(async (req, res) => {
  const userId = req.user._id;
  const { audience = {}, detail = 'progress', subject = 'daily_plan', list = null, celebrate } = req.body;
  if ((subject === 'list') !== Boolean(list)) throw new CircleError(400, 'Pick the list to share');
  if (list) {
    const found = await List.findById(list).select('owner members');
    if (!found || !found.hasAccess(userId)) throw new CircleError(404, 'List not found');
  }
  if (Boolean(audience.group) === Boolean(audience.user)) throw new CircleError(400, 'Share with either a group or a person');

  if (audience.user) {
    if (idOf(audience.user) === idOf(userId)) throw new CircleError(400, 'You can’t share with yourself');
    const contacts = (req.user.contacts || []).map(idOf);
    if (!contacts.includes(idOf(audience.user))) throw new CircleError(404, 'Contact not found');
  } else {
    const group = await Group.findById(audience.group).select('users');
    if (!group || !group.users.map(idOf).includes(idOf(userId))) throw new CircleError(404, 'Group not found');
  }

  const key = audience.user ? { 'audience.user': audience.user } : { 'audience.group': audience.group };
  let share = await CircleShare.findOne({ owner: userId, subject, ...(list ? { list } : {}), ...key });
  let status = 200;
  if (share) {
    share.detail = detail;
    if (celebrate !== undefined) share.celebrate = celebrate;
    await share.save();
  } else {
    share = await CircleShare.create({
      owner: userId,
      subject,
      list,
      audience: { group: audience.group || null, user: audience.user || null },
      detail,
      celebrate: Boolean(celebrate),
    });
    status = 201;
  }
  await syncFollowsForShare(share, req.user);
  res.status(status).json({ share });
});

// PATCH /api/circle/shares/:id — detail, celebrations or pause.
const updateShare = handle(async (req, res) => {
  const share = await ownShare(req.params.id, req.user._id);
  if (req.body.detail !== undefined) share.detail = req.body.detail;
  if (req.body.celebrate !== undefined) share.celebrate = req.body.celebrate;
  if (req.body.pausedUntil !== undefined) share.pausedUntil = req.body.pausedUntil;
  await share.save();
  res.json({ share });
});

// DELETE /api/circle/shares/:id — stop sharing; followers lose access at once.
const deleteShare = handle(async (req, res) => {
  const share = await ownShare(req.params.id, req.user._id);
  await CircleFollow.deleteMany({ share: share._id });
  await share.deleteOne();
  res.json({ message: 'Stopped sharing' });
});

const FOLLOW_ACTIONS = { accept: 'following', decline: 'declined', mute: 'muted' };

// POST /api/circle/follows/:id/:action — accept, decline (also "stop following") or mute.
const setFollowStatus = handle(async (req, res) => {
  const status = FOLLOW_ACTIONS[req.params.action];
  if (!status) throw new CircleError(400, 'Unknown action');
  const follow = await ownFollow(req.params.id, req.user._id);
  follow.status = status;
  await follow.save();
  await Notification.updateMany(
    { recipient: req.user._id, type: 'circle_invitation', 'data.followId': String(follow._id) },
    { $set: { actionRequired: false, read: true } }
  );
  res.json({ follow });
});

// GET /api/circle/people/:userId/day?date= — the only way into someone else's day.
const getPersonDay = handle(async (req, res) => {
  const viewerId = req.user._id;
  const ownerId = req.params.userId;
  const date = dayParam(req);
  const day = await projectFor(ownerId, viewerId, date);
  if (!day) throw new CircleError(404, 'Nothing shared with you');

  const person = await User.findById(ownerId).select(PERSON_FIELDS);
  const mine = await Encouragement.find({ from: viewerId, to: ownerId, day: date }).select('kind targetKey emoji template createdAt');
  res.json({
    person,
    date,
    ...day,
    myCheers: mine.filter((e) => e.kind === 'cheer').map((e) => ({ targetKey: e.targetKey, emoji: e.emoji })),
    nudgedToday: mine.some((e) => e.kind === 'nudge'),
  });
});

// PATCH /api/circle/preferences — what the circle may send me and when pushes stay quiet.
const updatePreferences = handle(async (req, res) => {
  const user = await User.findById(req.user._id);
  const prefs = user.circlePreferences || {};
  const { receive, quietHours, timezone, pausedUntil, weeklyRecap } = req.body;
  if (receive) prefs.receive = { ...(prefs.receive?.toObject?.() ?? prefs.receive ?? {}), ...receive };
  if (quietHours) prefs.quietHours = { ...(prefs.quietHours?.toObject?.() ?? prefs.quietHours ?? {}), ...quietHours };
  if (timezone !== undefined) prefs.timezone = timezone;
  if (pausedUntil !== undefined) prefs.pausedUntil = pausedUntil;
  if (weeklyRecap !== undefined) prefs.weeklyRecap = weeklyRecap;
  user.circlePreferences = prefs;
  user.markModified('circlePreferences');
  await user.save();
  res.json({ preferences: user.circlePreferences });
});

module.exports = { getCircle, createShare, updateShare, deleteShare, setFollowStatus, getPersonDay, updatePreferences };
