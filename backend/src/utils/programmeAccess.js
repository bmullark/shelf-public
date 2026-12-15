const List = require('../models/List');

const getId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

// Who may change a workout programme's structure: its name and description,
// and adding, removing, reordering or editing its sessions and exercises.
// Owners and admins always may. Members may too, except on a trainer's
// per-client copy whose assignment has clientCanEdit set to false. The copy is
// separate from the trainer's template, so a client's edits never reach it.
const canEditProgramme = (list, userId) => {
  const id = userId.toString();
  if (getId(list.owner) === id) return true;
  if ((list.admins || []).some((a) => getId(a) === id)) return true;
  if (!(list.members || []).some((m) => getId(m) === id)) return false;
  return list.assignment?.trainerClient ? list.assignment.clientCanEdit !== false : true;
};

// The programme rule for a write to a task on `listRef`: true or false when
// the list is a workout programme, null when it isn't (other rules apply).
const programmeEditAllowed = async (listRef, userId) => {
  if (!listRef) return null;
  const list = await List.findById(getId(listRef)).select('type owner admins members assignment');
  if (list?.type !== 'workout') return null;
  return canEditProgramme(list, userId);
};

// Task fields that make up a programme's structure. Changing state or
// assignees (planning, completing) isn't an edit to the programme.
const STRUCTURE_FIELDS = ['title', 'description', 'type', 'metadata', 'sortOrder', 'parent', 'list'];

const touchesStructure = (body = {}) => STRUCTURE_FIELDS.some((f) => body[f] !== undefined);

module.exports = { canEditProgramme, programmeEditAllowed, touchesStructure };
