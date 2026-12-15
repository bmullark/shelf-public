// Chore rotas (`Task.rotation`): one task whose assignee takes turns. Whoever's
// turn it is is the sole assignee; any completion passes the turn on, so a missed
// week stays with the same person until it's done. docs/features/family-lens.md.

const List = require('../models/List');

const idOf = (ref) => (ref && ref._id ? ref._id.toString() : String(ref));

const hasRota = (task) => !!(task.rotation && task.rotation.members && task.rotation.members.length >= 2);

/** Index of whoever's turn it is (turn wraps round the members). */
const turnIndex = (rotation) => {
  const n = rotation.members.length;
  return ((rotation.turn || 0) % n + n) % n;
};

const currentMember = (rotation) => rotation.members[turnIndex(rotation)];

/** The rotation with the turn passed to the next member. */
const advanced = (rotation) => ({ members: rotation.members, turn: (turnIndex(rotation) + 1) % rotation.members.length });

/** Make the current member the only assignee; rota members agreed to it, so it's accepted. */
const applyRotation = (task) => {
  if (!hasRota(task)) return task;
  const id = idOf(currentMember(task.rotation));
  task.rotation.turn = turnIndex(task.rotation);
  task.assignees = [id];
  task.assigneeStatus = new Map([[id, 'accepted']]);
  return task;
};

/**
 * Why a rotation can't be saved on a task in `listId`, or null. Members must be
 * distinct people on the list, at least two of them.
 */
const rotationError = async (rotation, listId) => {
  if (rotation === null || rotation === undefined) return null;
  const members = (rotation.members || []).map(idOf);
  if (members.length < 2 || new Set(members).size !== members.length) return 'A rota needs at least two different people';
  if (!listId) return 'A rota needs a list';
  const list = await List.findById(idOf(listId)).select('owner members');
  if (!list || members.some((m) => !list.hasAccess(m))) return 'Everyone on the rota must be on the list';
  return null;
};

module.exports = { hasRota, turnIndex, currentMember, advanced, applyRotation, rotationError };
