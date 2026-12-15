# Consolidate the two daily-plan suggestion endpoints

> Status: planned tech-debt cleanup. Low risk, medium effort.

## The problem

Daily-plan suggestions are served by **two divergent endpoints** that grew apart
(the split appears to have originated from a bad prompt / hallucination rather than
a deliberate design choice — there is no product reason for two):

| | Endpoint | Response shape | Consumed by |
|---|---|---|---|
| Web | `GET /daily-plan/suggestions` (`planSuggestionController.getSuggestions`) | flat, ranked list of `{ task, list, daysSinceCompletion, daysUntilDeadline, intent, suggestedOwner, fromWeeklyPlan }`, capped at 20 | web `PlanDayWizard` / `PlanDayModal` / `Today` |
| Mobile | `GET /tasks/chore-suggestion` (`choreSuggestionController.getChoreSuggestions`) | effort-bucketed `{ suggestions: [{ task, effortBucket, … }], longChore }` | mobile daily wizard `ChoreSuggestionsSection` |

Both now share the **same ranking core** (`utils/suggestionRanking.js`) and the same
**enrichment** (`utils/suggestionEnrichment.js` — weekly-intent status + turn-taking
owner), so they are kept in feature parity by hand. That hand-syncing is the debt.

## Goal

One canonical suggestions endpoint both platforms consume, with the ranking +
enrichment applied once. Web may later present a richer visual planning UI, but it
should consume the **same** endpoint (presentation diverges, data does not). **Mobile
is the primary surface** and its ergonomics (effort buckets, the single "overdue long
chore" nudge) must survive the merge.

## Approach (sketch)

1. Make `/daily-plan/suggestions` the canonical read. Have it return the flat ranked
   list **plus** the derived views mobile needs — e.g. an `effortBuckets` grouping and
   a `longChore` pick — computed from the same ranked set, so no second query path.
2. Point mobile `ChoreSuggestionsSection` at the canonical endpoint; drop
   `choreSuggestionController.getChoreSuggestions` (and its `/tasks/chore-suggestion` route) once
   nothing consumes it.
3. Fold `fetchTasksWithCompletion` / `RECURRENCE_DAYS` logic into the shared path.
4. Keep `ChoreSuggestionsResponse` as a typed *view* over the canonical response, or
   retire it in favour of the richer suggestion item.

## Decisions to settle first

- Does the canonical endpoint return one list with grouping metadata, or named
  sub-collections (`ranked`, `effortBuckets`, `longChore`)? (Prefer the former —
  clients group.)
- Recurrence-period "overdue" filtering currently only exists on the chore endpoint;
  decide whether it becomes a first-class ranking signal for everyone.
- Migration order so neither client breaks mid-flight (add fields to the canonical
  endpoint → move mobile → delete the old endpoint).

## Related
- [Planning → Suggestion ranking](../features/planning.md#suggestion-ranking)
- [Calendar, Events & Projects](calendar-events.md)
