# Syncing Programme Changes Across Client Copies

> Status: **to consider** — not scheduled.
> Builds on: [Trainer Portal → Programme assignment](../features/trainer-portal.md#programme-assignment--per-client-copy).

## Current behaviour (decided)

Assigning a programme deep-copies it per client (`List.assignment.sourceList`
points back at the template). Each copy is its **own branch**: editing the
template never changes a client's copy, and per-client tweaks never touch the
template or other clients. This stays the default.

## Idea

When a trainer edits a template that has copies, offer to push the change out:

> "Knee – Phase 2 is assigned to 4 clients. Apply these changes to: ☐ Brian ☐ Ana ☐ …"

## Considerations

- **Granularity:** whole-programme overwrite is simple but destroys per-client
  tweaks. Better: apply the *diff* (the builder already computes one via
  `planProgrammeSave`) and skip any exercise the client copy has modified.
- **Detecting divergence:** record `sourceTask` on copied session/exercise Tasks
  at assign time, plus a hash of the copied metadata. A copy row whose hash no
  longer matches was tweaked for that client → show as a conflict, default "keep
  client's version".
- **History safety:** never delete exercise Tasks with completion history —
  archive them (same rule as the builder save).
- **Preview:** per client, show added / changed / removed / conflicting
  exercises before applying.
- **Alternative:** "Re-assign" = archive the old copy and create a fresh copy
  (history kept on the archived one). Simplest; loses tweaks. Could ship first.
- **Reverse direction:** "Promote this client's tweak to the template" — later.

## Rough phases

1. Store `sourceTask` + metadata hash on copies (cheap, do early so future syncs
   have the data).
2. "Re-assign fresh copy" action on the client page.
3. Diff-based sync with conflict preview from the builder save dialog.
