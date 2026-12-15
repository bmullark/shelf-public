const List = require('../models/List');
const Task = require('../models/Task');

const COPIED_TASK_FIELDS = ['title', 'description', 'type', 'state', 'sortOrder', 'metadata'];

const pick = (doc, fields) =>
  Object.fromEntries(fields.filter((f) => doc[f] !== undefined).map((f) => [f, doc[f]]));

// Deep-copies a trainer's programme (List → session Tasks → exercise Tasks) into
// a per-client List, so per-client tweaks never mutate the template. The client
// becomes a member and an assignee of every copied task (needed to add a session
// to their daily plan). See docs/features/trainer-portal.md.
async function cloneProgrammeForClient({ sourceList, trainerId, trainerClient }) {
  const clientId = trainerClient.clientUser;
  const source = sourceList.toObject();

  const list = await List.create({
    name: source.name,
    type: 'workout',
    color: source.color,
    owner: trainerId,
    members: [trainerId, clientId],
    admins: [trainerId],
    settings: { ...source.settings, allowMemberAdd: false },
    assignment: {
      sourceList: source._id,
      trainerClient: trainerClient._id,
      client: clientId,
      assignedAt: new Date(),
    },
  });

  const tasks = await Task.find({ list: source._id, archivedAt: null, isTemplate: { $ne: true } }).lean();
  const sessions = tasks.filter((t) => !t.parent);
  const childrenOf = (id) => tasks.filter((t) => t.parent && String(t.parent) === String(id));

  for (const session of sessions) {
    const base = {
      owner: trainerId,
      assignees: [clientId],
      assigneeStatus: { [String(clientId)]: 'accepted' },
      list: list._id,
    };
    const day = await Task.create({ ...pick(session, COPIED_TASK_FIELDS), ...base, state: 'todo' });
    const children = childrenOf(session._id).map((ex) => ({
      ...pick(ex, COPIED_TASK_FIELDS),
      ...base,
      state: 'todo',
      parent: day._id,
    }));
    if (children.length) await Task.insertMany(children);
  }

  return list;
}

module.exports = { cloneProgrammeForClient };
