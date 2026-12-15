/**
 * Mongo query for GET /tasks: tasks the user owns, is assigned or shares via
 * a group, minus rows that live in hidden lists. Guest lists hold people
 * (RSVPs), not things to do, so their rows are hidden (UX audit F8).
 * Archived tasks are left out, unless `archived` asks for only those (the Archive page).
 */
const buildTaskListQuery = ({ userId, groupIds = [], state, type, hiddenListIds = [], archived = false }) => {
  const query = {
    $or: [{ owner: userId }, { assignees: userId }, { group: { $in: groupIds } }],
    archivedAt: archived ? { $ne: null } : null,
  };
  if (state) query.state = state;
  if (type) query.type = type;
  if (hiddenListIds.length) query.list = { $nin: hiddenListIds };
  return query;
};

module.exports = { buildTaskListQuery };
