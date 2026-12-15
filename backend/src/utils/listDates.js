// An event list runs from `deadline` (start) to an optional `endsAt`.
// Returns an error message, or null when the pair is valid.
const listDatesError = (deadline, endsAt) => {
  if (!endsAt) return null;
  if (!deadline) return 'An end needs a start date';
  if (new Date(endsAt).getTime() < new Date(deadline).getTime()) return 'The end must be after the start';
  return null;
};

// Lists that overlap [from, to]: they start inside it, or started before and end inside or after it.
const overlapQuery = (from, to) => ({
  deadline: { $ne: null, $lte: to },
  $or: [{ deadline: { $gte: from } }, { endsAt: { $gte: from } }],
});

module.exports = { listDatesError, overlapQuery };
