const List = require('../models/List');
const Task = require('../models/Task');
const { finishedEventFilter, visibleTaskFilter } = require('./eventPeople');

const idOf = (v) => (v ? String(v._id || v) : null);

/**
 * Archives the user's events that are over, with the lists made inside them.
 * Past events leave the Lists tab this way but stay in the calendar and the archive.
 * Returns how many events were archived.
 */
const archiveFinishedEvents = async (userId, now = new Date()) => {
  const finished = await List.find({
    $and: [finishedEventFilter(now), { archivedAt: null }, { $or: [{ owner: userId }, { members: userId }] }],
  }).select('_id');
  if (finished.length === 0) return 0;
  const ids = finished.map((l) => l._id);
  await List.updateMany({ _id: { $in: ids } }, { archivedAt: now });
  await List.updateMany({ parentList: { $in: ids }, archivedAt: null }, { archivedAt: now });
  return ids.length;
};

/**
 * Map(listId → ids of the lists among `listIds` that open it from a row). Lets the
 * Lists tab show only top-level lists; sub-lists are reached from their parent.
 */
const openedFromMap = async (listIds, userId) => {
  if (listIds.length === 0) return new Map();
  const links = await Task.find({
    $and: [{ list: { $in: listIds }, subList: { $in: listIds }, archivedAt: null }, visibleTaskFilter(userId)],
  }).select('list subList');
  const out = new Map();
  for (const { list, subList } of links) {
    const child = idOf(subList);
    const parent = idOf(list);
    if (child === parent) continue;
    if (!out.has(child)) out.set(child, new Set());
    out.get(child).add(parent);
  }
  return new Map([...out].map(([child, parents]) => [child, [...parents]]));
};

module.exports = { archiveFinishedEvents, openedFromMap };
