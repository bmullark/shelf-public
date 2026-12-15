// Pure: seed fields for a chore rota (`Task.rotation`, see utils/rotation.js).
// Chore `i` starts with person `i`, so on day one everyone has a different job.

/** Task fields for a rota over `people` (docs or ids) whose turn is `start` (wraps). */
function rota(people, start = 0) {
  const ids = people.map((p) => (p && p._id ? p._id : p));
  const turn = start % ids.length;
  return {
    rotation: { members: ids, turn },
    assignees: [ids[turn]],
    assigneeStatus: { [String(ids[turn])]: 'accepted' },
  };
}

module.exports = { rota };
