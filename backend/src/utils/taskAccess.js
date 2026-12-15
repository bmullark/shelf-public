const Group = require('../models/Group');
const List = require('../models/List');
const { programmeEditAllowed } = require('./programmeAccess');

const getId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

const isListMember = async (task, userIdStr) => {
  if (!task.list) return false;
  const list = await List.findById(getId(task.list)).select('owner members');
  return !!list && list.hasAccess(userIdStr);
};

const isGroupMember = async (task, userIdStr) => {
  if (!task.group) return false;
  const group = await Group.findById(getId(task.group));
  return !!group && group.users.some(u => getId(u) === userIdStr);
};

// Read and update share the same rule: owner, assignee, member of the task's
// list, or member of its legacy group.
const canAccessTask = async (task, userId) => {
  const userIdStr = userId.toString();
  if (getId(task.owner) === userIdStr) return true;
  if ((task.assignees || []).some(a => getId(a) === userIdStr)) return true;
  if (await isListMember(task, userIdStr)) return true;
  return isGroupMember(task, userIdStr);
};

// Archiving removes the item for everyone on the list. On a workout programme
// the programme edit rule decides (see programmeAccess.js); everywhere else
// the update rule applies.
const canArchiveTask = async (task, userId) => {
  const programmeRule = await programmeEditAllowed(task.list, userId);
  if (programmeRule !== null) return programmeRule;
  return canAccessTask(task, userId);
};

// Where a task may be put: a list the user is on, under a task the user can
// read. Returns an error message, or null when the placement is allowed.
const taskPlacementError = async ({ list, parent }, userId) => {
  if (list) {
    const target = await List.findById(getId(list)).select('owner members');
    if (!target || !target.hasAccess(userId)) return 'List not found or access denied';
  }
  if (parent) {
    const Task = require('../models/Task');
    const parentTask = await Task.findById(getId(parent)).select('owner assignees list group');
    if (!parentTask || !(await canAccessTask(parentTask, userId))) return 'Parent task not found or access denied';
  }
  return null;
};

// A check task (`checkOf`) may only point at a task the user can read.
const checkOfError = async (checkOf, userId) => {
  if (!checkOf) return null;
  const Task = require('../models/Task');
  const target = await Task.findById(getId(checkOf)).select('owner assignees list group');
  if (!target || !(await canAccessTask(target, userId))) return 'Task to check not found or access denied';
  return null;
};

module.exports = {
  taskPlacementError,
  checkOfError,
  canReadTask: canAccessTask,
  canUpdateTask: canAccessTask,
  canArchiveTask,
};
