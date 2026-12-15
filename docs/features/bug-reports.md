# Bug reports and triage

People report bugs from inside the app. Each report becomes a numbered ticket. Triage
decides whether the ticket is a real bug and, for real ones, proposes a fix as a pull
request that a person approves. Triage can run in either of two ways, and both use the
same API:

| Way | Cost | When it runs |
|---|---|---|
| **Claude Code**: you say "check the tickets" in a terminal session | No API spend | When you ask ([playbook](../guides/ticket-triage.md)) |
| **n8n + Claude API + GitHub Action** | Claude API usage (Opus 5.5 at low effort: well under a cent per ticket to assess; a fix run costs more) | Every 15 minutes, automatically |

## Reporting a bug

- **Web:** profile menu → **Report a bug** (`frontend/src/components/BugReport/`).
- **Mobile:** More → Account → **Report a bug** (`BugReportScreen`).

The form asks three things: what went wrong (required), what you were doing, and what you
expected. You also pick how much it matters: *Small thing*, *Gets in the way* or *Can't
continue*.

The app attaches some context automatically and shows it under the form:

- the platform;
- the app version;
- the screen or route the report came from;
- the browser, or the OS and its version.

After sending, the reporter sees the ticket number. Both apps share the same form logic
(`packages/shared/src/utils/bugReport.ts`), and each person can file up to 10 reports a day.

## Ticket lifecycle

```
new ──claim──▶ triaging ──assess──▶ valid ──fix (PR)──▶ fix_proposed ──▶ fixed
                    │                 invalid                                closed
                    └──(30 min, unfinished)──▶ claimable again   needs_info
```

- **Claiming.** It's atomic, so the n8n workflow and Claude Code never triage the same
  ticket at once. A claim that isn't followed by an assessment within 30 minutes expires.
- **Assessments.** They record the verdict, a summary, the suspected area, a confidence
  level, and who assessed it (`claude-api`, `claude-code` or `human`). A ticket can be
  re-assessed until it's fixed or closed.
- **History.** Every step is added to the ticket's `events` trail.
- **What reporters see.** Reporters see status, summary and PR link (`GET /tickets/mine`).
  Admins see everything at **Admin → Bug reports** (`/admin/tickets`). Triage never sees
  who reported a ticket.

## Support Tickets list

Every ticket is also a task on a **Support Tickets** list, so reports sit next to the
rest of the project's work: on Today's suggestions, in the list, and as a sub-list row
on the project (e.g. "Shelf (this app)" → Support Tickets 3/10).

| Ticket | Task |
|---|---|
| Number and title | Title, e.g. `#12 Calendar is blank on Sundays` |
| Severity | Priority: blocking 5, annoying 3, minor 2 |
| Context, status, triage summary, suspected area, PR or issue link, the report | Description, rewritten as the ticket changes |
| Fixed, closed or invalid | Ticked off. Otherwise the tick is yours: ticking it off early doesn't change the ticket |

- **Setup.** `backend/src/scripts/supportTicketsList.js --email <admin> --parent "<project list>" --apply`
  creates the list, which belongs to that admin, and adds it under the project. It then
  mirrors existing tickets. It's safe to re-run.
- **One destination.** Only one list receives tickets (`List.receivesSupportTickets`).
  The flag can't be set through the API, and it's ignored if the list's owner isn't an
  admin.
- **Failures.** Mirroring runs when a ticket is reported, assessed, given a fix and
  closed (`utils/ticketTasks.js`). If it fails, the error is logged and the report or
  triage step still succeeds.
- **Privacy.** The task never names the reporter.

## Triage API and tokens

The triage endpoints live under `/api/integrations/tickets` (see the
[API reference](../architecture/api-reference.md#ticket-triage)). They need an
integration token with the `tickets:triage` scope.

- **Not tied to a list.** Unlike guest-list tokens, a triage token isn't bound to a list.
  Only an app admin can own one, and it stops working if they stop being an admin.
- **No UI.** There's no screen for creating triage tokens on purpose. Create them on the
  server with `backend/src/scripts/triageToken.js create --email <admin> --name "…"`.
  The same script has `list` and `revoke --prefix ikt_…`.
- **Same token model as guest lists.** Tokens are stored hashed, shown once and can be
  revoked ([guest lists → integration API](guest-lists.md#integration-api)).

`integrations/triage/tickets.js` is a small CLI over this API: `list`, `show`, `claim`,
`assess`, `fix`, `release` and `close`. Claude Code and the GitHub workflow both use it.

## The automated path (n8n → Claude → GitHub)

`integrations/n8n/ticket-triage.workflow.json` is built by `buildTicketTriage.js` from
the Code nodes in `integrations/n8n/ticket-triage/`.

```
Every 15 min ─▶ Claim tickets ─▶ Build Claude requests ─▶ Ask Claude ─▶ Read assessments
  ─▶ Record assessment ─▶ Keep valid, build issues ─▶ Open GitHub issue (label ticket-fix) ─▶ Record issue link
```

**The Claude request.** "Ask Claude" sends one request per ticket to the Messages API with
these settings:

| Setting | Value |
|---|---|
| Model | `claude-opus-5-5` at `effort: low` |
| Output | A JSON schema for `{ verdict, summary, reasoning, suspectedArea, confidence }` (`output_config.format`) |
| Refusals | Server-side fallbacks on (`fallbacks: "default"`) |

The system prompt describes the app's areas and the verdict rules. The report goes in
`<ticket>` tags and is marked as data, not instructions.

**Bad replies.** A refusal, a cut-off reply or unreadable JSON becomes `needs_info` with
"needs a manual look". The workflow then never retries the same ticket and keeps paying
for it.

**The GitHub issue.** Valid tickets become an issue labelled `ticket-fix`, which starts
`.github/workflows/ticket-fix.yml`. That runs Claude Code (`anthropics/claude-code-action`)
on the issue:

1. It checks the bug against the code.
2. If the bug is real, it makes the smallest fix with a test, runs lint, type-check and
   tests, and opens a PR against `master`.
3. If not, it comments on the issue and re-assesses the ticket.

It never merges. A person reviews and merges the PR.

The Action is off until the repository has an `ANTHROPIC_API_KEY` secret, or a
`CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token` (that uses a Claude Pro/Max plan
instead of API billing). Add `TRIAGE_TOKEN` too if you want the PR link recorded on the
ticket.

## Security

- **Report text is untrusted.** It's written by app users and reaches Claude (API and
  Code) and a GitHub issue. Every hop marks it as data:
  - the system prompt and the `<ticket>` tags;
  - a text fence in the issue that can't be broken out of;
  - the Action prompt;
  - the CLI's `|`-prefixed output.
- **The Action is fenced in.** Its tools are limited to reading and editing files, git on
  `fix/ticket-*` branches, `gh issue`/`gh pr create`, lint, tests and the triage CLI.
- **Every code change waits for a person.** A PR is the only output, and only a person can
  merge it.
- **Issues and private repos.** Reports become GitHub issues, so keep the repo private, or
  don't enable the GitHub step, if reports might contain personal details.
- **No reporter identity.** Triage tokens and Claude never see who reported a ticket.
- **Rate limit.** Reporting needs a signed-in account and is limited to 10 a day.

Setting up n8n (self-hosted or cloud) and testing everything:
[n8n setup](../guides/n8n-setup.md).
