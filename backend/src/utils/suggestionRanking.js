// Pure ranking helpers for the "decide on the day" loop (Phase 2 of the
// planning philosophy). Kept side-effect-free so they can be unit tested; the
// controller does the DB reads and hands plain objects here.
//
// Concepts:
//  - Weekly intents ("do X ×N per week") boost a list's tasks until the count
//    is met — they produce *suggestions*, never fixed weekday entries.
//  - Turn-taking suggests (not enforces) an owner for a shared chore.

const URGENT_DEADLINE_DAYS = 14;

// Lead window for run-up prompts: far enough out that deadline-urgency ranking
// hasn't surfaced the work yet, but close enough to start planning.
const RUN_UP_LEAD_MIN_DAYS = 1;
const RUN_UP_LEAD_MAX_DAYS = 56; // ~8 weeks

// Build a per-list intention status from the week's intentions and a map of
// completions-this-week keyed by list id. Only list-linked intentions with a
// positive target are included (free-text intents have no list to rank against).
const intentionStatusByList = (intentions = [], completedByList = {}) => {
  const status = new Map();
  for (const intent of intentions) {
    if (!intent || !intent.list) continue;
    const listId = intent.list.toString();
    const targetCount = intent.targetCount || 0;
    if (targetCount <= 0) continue;
    const completedThisWeek = completedByList[listId] || 0;
    status.set(listId, {
      targetCount,
      completedThisWeek,
      remaining: Math.max(targetCount - completedThisWeek, 0),
    });
  }
  return status;
};

const isUrgentDeadline = (d) => d !== null && d !== undefined && d <= URGENT_DEADLINE_DAYS;

// Days until whichever dated thing makes this suggestion urgent: its list's
// near deadline, or the next occurrence of the recurring event it preps for
// (`eventPrep`, e.g. practice before Wednesday's lesson). Null when neither.
const urgencyDays = (s) => {
  const candidates = [];
  if (isUrgentDeadline(s.daysUntilDeadline)) candidates.push(s.daysUntilDeadline);
  if (s.eventPrep && Number.isFinite(s.eventPrep.daysUntil)) candidates.push(s.eventPrep.daysUntil);
  return candidates.length > 0 ? Math.min(...candidates) : null;
};

// Tier for a non-weekly-plan suggestion (lower = surfaced first):
//   0 urgent deadline or upcoming linked event · 1 active intention still short
//   2 never done · 3 overdue
const suggestionTier = (s) => {
  if (urgencyDays(s) !== null) return 0;
  if (s.intent && s.intent.remaining > 0) return 1;
  if (s.daysSinceCompletion === null || s.daysSinceCompletion === undefined) return 2;
  return 3;
};

// Comparator for the "other" suggestions (weekly-plan-for-today items are
// prepended separately by the caller). Stable within a tier.
const compareSuggestions = (a, b) => {
  const ta = suggestionTier(a);
  const tb = suggestionTier(b);
  if (ta !== tb) return ta - tb;

  switch (ta) {
    case 0: // closest deadline / event first
      return urgencyDays(a) - urgencyDays(b);
    case 1: {
      // Most-behind intent first, then most overdue.
      if (b.intent.remaining !== a.intent.remaining) {
        return b.intent.remaining - a.intent.remaining;
      }
      return (b.daysSinceCompletion ?? Infinity) - (a.daysSinceCompletion ?? Infinity);
    }
    case 2: // never completed — keep incoming order
      return 0;
    default: // most overdue first
      return b.daysSinceCompletion - a.daysSinceCompletion;
  }
};

// Task types eligible for turn-taking. Turn-taking only makes sense for chores
// that recur and are shared — "whose turn is it" is meaningless for a one-off.
// Household chores are the canonical case; any recurring task qualifies as the
// general chore signal. (List-template keys that opt in.)
const TURN_TAKING_LIST_TEMPLATES = ['household-chores'];

const isTurnTakingCandidate = (task) => {
  if (!task) return false;
  if (task.listTemplateType && TURN_TAKING_LIST_TEMPLATES.includes(task.listTemplateType)) {
    return true;
  }
  // Recurring tasks are chore-like — you take turns across repetitions.
  return Boolean(task.recurrence);
};

// Turn-taking: suggest the member who should take a shared chore today — the one
// who has gone longest without doing it (never done wins outright). `members` is
// an ordered list of ids; `lastCompletionByMember` maps id → epoch ms of their
// most recent completion. Returns a member id, or null when not shared.
const pickTurnOwner = (members = [], lastCompletionByMember = {}) => {
  if (members.length <= 1) return null;
  let best = null;
  let bestMs = Infinity;
  for (const raw of members) {
    const id = raw.toString();
    const ms = lastCompletionByMember[id];
    const effective = ms === undefined || ms === null ? -Infinity : ms;
    if (effective < bestMs) {
      bestMs = effective;
      best = id;
    }
  }
  return best;
};

// Lead-time run-up prompts: dated lists whose deadline falls in the lead window,
// nudging the user to plan the run-up. `lists` carry { deadline, taskCount,
// incompleteCount }. Returns prompts sorted soonest-first.
const computeRunUpPrompts = (lists = [], now = new Date(), opts = {}) => {
  const leadMin = opts.leadMinDays ?? RUN_UP_LEAD_MIN_DAYS;
  const leadMax = opts.leadMaxDays ?? RUN_UP_LEAD_MAX_DAYS;
  const nowMs = now.getTime();
  const dayMs = 1000 * 60 * 60 * 24;

  const prompts = [];
  for (const list of lists) {
    if (!list.deadline) continue;
    const deadlineMs = new Date(list.deadline).getTime();
    if (Number.isNaN(deadlineMs)) continue;
    const daysUntil = Math.ceil((deadlineMs - nowMs) / dayMs);
    if (daysUntil < leadMin || daysUntil > leadMax) continue;
    const taskCount = list.taskCount || 0;
    prompts.push({
      list,
      daysUntil,
      weeksUntil: Math.round(daysUntil / 7),
      taskCount,
      incompleteCount: list.incompleteCount || 0,
      // No run-up tasks captured yet — the strongest nudge to sit and plan.
      hasRunUpTasks: taskCount > 0,
    });
  }
  prompts.sort((a, b) => a.daysUntil - b.daysUntil);
  return prompts;
};

module.exports = {
  URGENT_DEADLINE_DAYS,
  RUN_UP_LEAD_MIN_DAYS,
  RUN_UP_LEAD_MAX_DAYS,
  TURN_TAKING_LIST_TEMPLATES,
  intentionStatusByList,
  isUrgentDeadline,
  urgencyDays,
  suggestionTier,
  compareSuggestions,
  isTurnTakingCandidate,
  pickTurnOwner,
  computeRunUpPrompts,
};
