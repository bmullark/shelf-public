const Group = require('../models/Group');

// Helper to get ID from populated or unpopulated field
const getId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

// Returns true if the assigner and assignee share a group with autoAcceptAssignments=true
async function checkAutoAccept(assignerId, assigneeId) {
  try {
    const count = await Group.countDocuments({
      users: { $all: [assignerId, assigneeId] },
      autoAcceptAssignments: true,
    });
    return count > 0;
  } catch {
    return false;
  }
}

module.exports = { getId, checkAutoAccept };
