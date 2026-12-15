const mongoose = require('mongoose');
const List = require('../models/List');
const Task = require('../models/Task');
const DailyPlan = require('../models/DailyPlan');

const idOf = (v) => (v ? String(v._id || v) : null);

// A task may open another list (Task.subList). The target must exist, be one the
// user can access, and not be the task's own list.
const subListError = async (subListId, userId, ownListId) => {
  if (!subListId) return null;
  if (ownListId && idOf(subListId) === idOf(ownListId)) return 'A task cannot open its own list';
  const list = await List.findById(subListId).select('owner members');
  if (!list || !list.hasAccess(userId)) return 'Sub-list not found or access denied';
  return null;
};

// Aggregate rows ({ _id: listId, total, done, active }) → Map(listId → { done, total, active }).
const progressByList = (rows) =>
  new Map(rows.map((r) => [String(r._id), { done: r.done, total: r.total, active: r.active || 0 }]));

// Ids of the tasks on the user's plan for today.
const plannedTodayIds = async (userId) => {
  if (!userId) return [];
  const plan = await DailyPlan.findOne({ user: userId, date: DailyPlan.normalizeDate(new Date()) }).select('items.task').lean();
  return (plan?.items || []).map((i) => i.task).filter(Boolean);
};

// Per list: total, done, and active (open tasks in progress or on the user's plan today),
// so a list can sit in a board's To do / In progress / Done column.
const listProgress = async (listIds, userId) => {
  if (listIds.length === 0) return new Map();
  const planned = (await plannedTodayIds(userId)).map((id) => new mongoose.Types.ObjectId(String(id)));
  const isOpen = { $ne: ['$state', 'done'] };
  const isActive = { $or: [{ $eq: ['$state', 'in_progress'] }, { $in: ['$_id', planned] }] };
  const rows = await Task.aggregate([
    {
      $match: {
        list: { $in: listIds.map((id) => new mongoose.Types.ObjectId(id)) },
        parent: { $exists: false },
        archivedAt: null,
      },
    },
    {
      $group: {
        _id: '$list',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ['$state', 'done'] }, 1, 0] } },
        active: { $sum: { $cond: [{ $and: [isOpen, isActive] }, 1, 0] } },
      },
    },
  ]);
  return progressByList(rows);
};

// Replace each task's subList id with { _id, name, type, color, done, total, active },
// or null when the viewer can't see that list. Returns plain objects.
const attachSubLists = async (tasks, userId) => {
  const plain = tasks.map((t) => (t && typeof t.toObject === 'function' ? t.toObject() : t));
  const ids = [...new Set(plain.map((t) => idOf(t.subList)).filter(Boolean))];
  if (ids.length === 0) return plain;

  const lists = await List.find({ _id: { $in: ids } }).select('name type color owner members');
  const visible = new Map(lists.filter((l) => l.hasAccess(userId)).map((l) => [String(l._id), l]));
  const progress = await listProgress([...visible.keys()], userId);

  return plain.map((t) => {
    const id = idOf(t.subList);
    if (!id) return t;
    const list = visible.get(id);
    if (!list) return { ...t, subList: null };
    const { done, total, active } = progress.get(id) || { done: 0, total: 0, active: 0 };
    return { ...t, subList: { _id: list._id, name: list.name, type: list.type, color: list.color, done, total, active } };
  });
};

// Rows ({ list, subList }) → Map(parentListId → Set(openedListIds)).
const groupOpenedLists = (rows) => {
  const out = new Map();
  for (const row of rows) {
    const parent = idOf(row.list);
    const child = idOf(row.subList);
    if (!parent || !child || parent === child) continue;
    if (!out.has(parent)) out.set(parent, new Set());
    out.get(parent).add(child);
  }
  return out;
};

// The lists each parent's items open (one level deep).
const openedListsFor = async (parentIds) => {
  if (parentIds.length === 0) return new Map();
  const rows = await Task.find({ list: { $in: parentIds }, subList: { $ne: null }, archivedAt: null }).select('list subList');
  return groupOpenedLists(rows);
};

module.exports = { subListError, attachSubLists, progressByList, groupOpenedLists, openedListsFor };
