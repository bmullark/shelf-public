// Shared DB-backed enrichment for suggestion endpoints so the web
// (`/daily-plan/suggestions`) and mobile (`/tasks/chore-suggestion`) surfaces
// stay in feature parity. The two endpoints are slated to consolidate (see
// docs/future/suggestion-endpoint-consolidation.md); until then both call these.

const TaskCompletion = require('../models/TaskCompletion');
const WeeklyPlan = require('../models/WeeklyPlan');
const { intentionStatusByList, isTurnTakingCandidate, pickTurnOwner } = require('./suggestionRanking');

// Weekly-intent status for the user's current week, keyed by list id: how many
// completions each intended list still needs to hit its "do X ×N" target.
const getIntentionStatus = async (userId, now = new Date()) => {
  const weeklyPlan = await WeeklyPlan.getOrCreateForWeek(userId);
  const weekStart = WeeklyPlan.getWeekStart(now);
  const weekEnd = WeeklyPlan.getWeekEnd(weekStart);

  const byListAgg = await TaskCompletion.aggregate([
    {
      $match: {
        user: userId,
        skipped: { $ne: true },
        completedAt: { $gte: weekStart, $lt: weekEnd },
      },
    },
    { $group: { _id: '$list', count: { $sum: 1 } } },
  ]);
  const completedByList = {};
  for (const row of byListAgg) {
    if (row._id) completedByList[row._id.toString()] = row.count;
  }
  return intentionStatusByList(weeklyPlan.intentions, completedByList);
};

// Look up a per-list intent from a status Map, given a (possibly populated) list.
const intentForList = (intentionStatus, list) => {
  const id = list?._id?.toString();
  return id && intentionStatus.has(id) ? intentionStatus.get(id) : null;
};

// Turn-taking owner for a shared chore. Returns { _id, name } or null. Only
// applies to turn-taking-eligible task types (household chores / recurring),
// and only when the task's list has more than one member. Requires the task's
// `list.members` to be populated with at least `name`.
const computeSuggestedOwner = async (task) => {
  if (!isTurnTakingCandidate(task)) return null;
  const members = task.list?.members || [];
  if (members.length <= 1) return null;

  const perMember = await TaskCompletion.aggregate([
    { $match: { task: task._id, skipped: { $ne: true } } },
    { $group: { _id: '$user', last: { $max: '$completedAt' } } },
  ]);
  const lastByMember = {};
  for (const row of perMember) {
    if (row._id) lastByMember[row._id.toString()] = new Date(row.last).getTime();
  }
  const memberIds = members.map((m) => (m._id ? m._id.toString() : m.toString()));
  const ownerId = pickTurnOwner(memberIds, lastByMember);
  const ownerMember = members.find(
    (m) => (m._id ? m._id.toString() : m.toString()) === ownerId
  );
  return ownerMember ? { _id: ownerId, name: ownerMember.name } : null;
};

module.exports = { getIntentionStatus, intentForList, computeSuggestedOwner };
