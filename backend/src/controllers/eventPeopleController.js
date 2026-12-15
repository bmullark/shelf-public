const List = require('../models/List');
const User = require('../models/User');
const Group = require('../models/Group');
const Notification = require('../models/Notification');
const { sendListSharedNotification } = require('../utils/notificationService');
const {
  idOf,
  withAttendance,
  withoutAttendance,
  sharedSubListIds,
  grantLists,
  revokeLists,
  respondToEvent,
} = require('../utils/eventPeople');

const PEOPLE_FIELDS = 'name email';

const populated = (list) =>
  list.populate([
    { path: 'owner', select: PEOPLE_FIELDS },
    { path: 'members', select: PEOPLE_FIELDS },
    { path: 'admins', select: PEOPLE_FIELDS },
    { path: 'attendance.user', select: PEOPLE_FIELDS },
  ]);

/** Loads an event list. Sends the error response itself and returns null on failure. */
const loadEvent = async (req, res) => {
  const list = await List.findById(req.params.id);
  if (!list || list.archivedAt) {
    res.status(404).json({ error: 'Event not found' });
    return null;
  }
  if (list.type !== 'event') {
    res.status(400).json({ error: 'Only events have people and attendance' });
    return null;
  }
  return list;
};

/**
 * POST /lists/:id/people — invite people to an event, by id and/or a whole group.
 * New people join the event's shared lists and get an invitation to accept or decline.
 */
const addPeople = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    const me = req.user._id;
    if (!event.isAdmin(me)) return res.status(403).json({ error: 'Only the event’s admins can add people' });

    const requested = new Set((req.body.userIds || []).map(String));
    if (req.body.groupId) {
      const group = await Group.findById(req.body.groupId);
      if (!group) return res.status(404).json({ error: 'Group not found' });
      if (!group.users.some((u) => idOf(u) === idOf(me))) {
        return res.status(403).json({ error: 'You are not a member of this group' });
      }
      group.users.forEach((u) => requested.add(idOf(u)));
    }

    const already = new Set([idOf(event.owner), ...event.members.map(idOf)]);
    const candidates = [...requested].filter((id) => !already.has(id));
    const users = await User.find({ _id: { $in: candidates } }).select('_id');
    const newIds = users.map((u) => idOf(u._id));

    if (newIds.length > 0) {
      event.members.push(...newIds);
      newIds.forEach((id) => {
        event.attendance = withAttendance(event.attendance, id, 'invited');
      });
      await event.save();
      await grantLists([idOf(event._id), ...(await sharedSubListIds(event._id))], newIds);

      const inviter = await User.findById(me).select('name');
      await Promise.all(
        newIds.map((id) =>
          sendListSharedNotification(id, event, inviter).catch((err) => console.error('Event invite notification failed:', err))
        )
      );
    }

    await populated(event);
    res.json({ list: event, added: newIds.length });
  } catch (error) {
    next(error);
  }
};

/** DELETE /lists/:id/people/:userId — an admin removes someone, or someone leaves. */
const removePerson = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    const me = idOf(req.user._id);
    const target = req.params.userId;
    if (idOf(event.owner) === target) return res.status(400).json({ error: 'The organiser can’t be removed' });
    if (!event.isAdmin(me) && me !== target) return res.status(403).json({ error: 'Access denied' });

    event.members = event.members.filter((m) => idOf(m) !== target);
    event.admins = event.admins.filter((a) => idOf(a) !== target);
    event.attendance = withoutAttendance(event.attendance, target);
    await event.save();
    await revokeLists([idOf(event._id), ...(await sharedSubListIds(event._id))], target);

    await populated(event);
    res.json({ list: event });
  } catch (error) {
    next(error);
  }
};

/** PUT /lists/:id/people/:userId/admin — let someone edit the event and add shared lists. */
const setAdmin = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    const target = req.params.userId;
    if (!event.isAdmin(req.user._id)) return res.status(403).json({ error: 'Only admins can change admins' });
    if (idOf(event.owner) === target) return res.status(400).json({ error: 'The organiser is always an admin' });
    if (!event.members.some((m) => idOf(m) === target)) return res.status(404).json({ error: 'Not on this event' });

    event.admins = event.admins.filter((a) => idOf(a) !== target);
    if (req.body.admin) event.admins.push(target);
    await event.save();

    await populated(event);
    res.json({ list: event });
  } catch (error) {
    next(error);
  }
};

/** PUT /lists/:id/attendance — your own reply: going, maybe or declined. */
const respond = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    const me = req.user._id;
    const { status } = req.body;
    if (!event.hasAccess(me)) return res.status(403).json({ error: 'You’re not on this event' });
    if (status === 'declined' && idOf(event.owner) === idOf(me)) {
      return res.status(400).json({ error: 'The organiser can’t decline their own event' });
    }

    await respondToEvent(event, me, status);
    await Notification.updateMany(
      { recipient: me, type: 'list_shared', 'invitation.listId': event._id, 'invitation.status': 'pending' },
      { $set: { 'invitation.status': status === 'declined' ? 'declined' : 'accepted', actionRequired: false, read: true } }
    );

    if (status === 'declined') return res.json({ list: null, left: true });
    await populated(event);
    res.json({ list: event });
  } catch (error) {
    next(error);
  }
};

module.exports = { addPeople, removePerson, setAdmin, respond };
