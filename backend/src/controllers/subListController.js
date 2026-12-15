const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const { listDatesError } = require('../utils/listDates');
const { idOf } = require('../utils/eventPeople');

/** Who a new shared list inside `parent` goes to, besides its creator. */
const sharedWith = (parent, me) => {
  const others = (ids) => [...new Set(ids.map(idOf))].filter((id) => id !== idOf(me));
  return {
    members: others([parent.owner, ...parent.members]),
    // An event's admins run its lists too; elsewhere the creator (as owner) does.
    admins: parent.type === 'event' ? others([parent.owner, ...parent.admins]) : [],
  };
};

/**
 * POST /lists/:id/sub-lists: a list made inside another list (an event's shopping
 * list, a project's packing list, an event within an event, a project due inside a hobby), opened from a row on
 * the parent. Shared lists go to everyone on the parent; on an event that needs an
 * admin. A private one only its creator sees, row included.
 */
const createSubList = async (req, res, next) => {
  try {
    const parent = await List.findById(req.params.id);
    if (!parent || parent.archivedAt) return res.status(404).json({ error: 'List not found' });
    const me = req.user._id;
    if (!parent.hasAccess(me)) return res.status(403).json({ error: 'You’re not on this list' });

    const isPrivate = req.body.isPrivate === true;
    if (!isPrivate && parent.type === 'event' && !parent.isAdmin(me)) {
      return res.status(403).json({ error: 'Only the event’s admins can add shared lists' });
    }

    const type = req.body.type || 'standard';
    const { deadline, endsAt, allDay } = req.body;
    const datesProblem = listDatesError(deadline, endsAt);
    if (datesProblem) return res.status(400).json({ error: datesProblem });

    const people = isPrivate ? { members: [], admins: [] } : sharedWith(parent, me);
    const list = await List.create({
      name: req.body.name.trim(),
      description: req.body.description || '',
      type,
      color: parent.color,
      owner: me,
      members: people.members,
      admins: people.admins,
      parentList: parent._id,
      // Any list can be due (a project by Friday 17:00); only an event has an end.
      deadline: deadline ? new Date(deadline) : null,
      endsAt: type === 'event' && endsAt ? new Date(endsAt) : null,
      allDay: allDay === true,
    });
    await User.updateMany({ _id: { $in: [me, ...people.members] } }, { $addToSet: { lists: list._id } });
    const task = await Task.create({ title: list.name, list: parent._id, owner: me, subList: list._id, isPrivate });

    res.status(201).json({ list, task });
  } catch (error) {
    next(error);
  }
};

module.exports = { createSubList };
