# Circle: share your day, cheer each other on

> Status: **P0–P2 built** (Dec 2026): sharing your day, your week's intentions and lists; celebrations;
> cheers, plan notes and nudges; the Sunday recap; mobile, and the web panel and Circle page. Circle goals (P3) are still to
> come. Design and reasoning: [Social encouragement](../future/social-encouragement.md).

Friends, a couple or a group can choose to see how each other's day, week or a list is going, cheer progress
and celebrations, leave a short note on someone's day and send a gentle nudge. Nothing is visible until its owner shares it **and** the other
person follows; each person controls what they receive.

Related: [Planning](planning.md) · [Notifications](notifications.md) · [Invitations, Contacts & Groups](invitations.md) ·
[API: Circle](../architecture/api-reference.md#circle)

## Rules the code keeps

- **Opt-in both sides.** A share creates *pending* follows. The follower sees nothing until they accept.
- **Projection only.** Someone else's day, week and shared lists are read only through
  `GET /circle/people/:userId/day` (`utils/circleService.projectFor` → `utils/circleProjection`
  `projectDay` / `projectWeek` / `projectList`). It never returns `Task` documents.
- **Nothing reads as missed.** Items marked *hidden from circle* and *skipped* items are left out of counts and
  titles. Labels are "3 of 5 done" / "All 3 done" / "Nothing planned yet".
- **People nudge, the app doesn't.** No automatic nudges or suggestions; one nudge per sender per recipient per
  day (unique index).
- **Seeing is not editing.** Following never makes anyone a list member.
- **Group ≠ List.** The audience is a contact or a `Group`; the subject is the owner's day (`DailyPlan`), week
  (`WeeklyPlan.intentions`) or one `List`. Sharing a list never adds anyone to it.
- **Celebrations are opt-in per share** and happen once each; nothing compares people.
- **Quietly dropped.** If the recipient has switched a kind off or paused, the send returns `202 { delivered: false }`
  and nothing is stored, so the sender can't tell.

## Model

| Model | File | Notes |
|---|---|---|
| `CircleShare` | `backend/src/models/CircleShare.js` | `owner`, `audience.group` **or** `audience.user`, `subject` (`daily_plan` \| `weekly_intentions` \| `list`), `list` (list shares only), `detail` (`progress` default, `titles`), `celebrate`, `pausedUntil` |
| `CircleFollow` | `backend/src/models/CircleFollow.js` | `share`, `follower`, `owner` (denormalised), `status` `pending | following | muted | declined`; unique `{ share, follower }` |
| `CircleMoment` | `backend/src/models/CircleMoment.js` | A celebration: `owner`, `kind` `day_done \| intention_met \| list_done`, `subject`, `list`, `label`, `day`; unique `{ owner, key }` (`day:<date>`, `intention:<weekStart>:<id>`, `list:<id>`) so each happens once |
| `Encouragement` | `backend/src/models/Encouragement.js` | `from`, `to`, `kind` `cheer | plan_note | nudge`, `day` (owner's plan date), `task`, `targetKey` (`date:YYYY-MM-DD` / `task:<id>` / `moment:<id>`), `emoji`, `template`, `text` ≤ 280, `seenAt`, `expiresAt` (TTL: notes and nudges 7 days; cheers kept) |
| `Task.hiddenFromCircle` | `backend/src/models/Task.js` | Set from Today's long-press menu |
| `User.circlePreferences` | `backend/src/models/User.js` | `receive.{cheers, planNotes, nudges, celebrations}`, `weeklyRecap`, `quietHours.{start,end}` (default 22:00–07:00), `timezone` (set from the phone), `pausedUntil` |

**Who can see a day** (`canView`): the follow is `following` or `muted`, the share isn't paused, and the viewer is
still the share's user or still in its group. Leaving a group or being removed as a contact ends access at once;
removing a contact also deletes direct shares both ways and pending notes/nudges (`endCircleBetween`).

**Group shares** create pending follows for current members when made. Members who join later get theirs (and an
invitation) the next time they load their circle (`syncFollowsForViewer`).

**Detail**: when someone follows several of your shares of the same thing (say you share your day with them
directly and with their group), they see the widest detail.

## Weeks and lists

- **Week**: the intentions on the owner's `WeeklyPlan` for the Monday–Sunday week, each as "done of target".
  `done` counts days an item for that intention was done on the owner's daily plans (a list intention counts items
  from that list; a free-text one counts its own task). Labels only at `titles`; otherwise "Goal 2 · 1 of 3".
- **List**: the list's name and progress bar (top-level, unarchived items), plus open-then-done titles (up to 50) at
  `titles`. The share drops out if the owner loses access to the list. Shared from the list's long-press menu or
  from Circle.

## Celebrations

`utils/circleCelebrations.js`. After an item is completed (`PUT /tasks/:id` to `done`, a daily-plan item set to
`completed`, or `POST /completions/tasks/:id`), `celebrateAfterDone` checks, without failing the request:

- the owner's day shares with `celebrate`: everything on today's plan done → `day_done`;
- their week shares with `celebrate`: each intention that's met → `intention_met` (named only if every week share
  is at `titles`);
- every `celebrate` share of the item's list: the list finished → `list_done` for each owner sharing it.

Each new moment notifies followers who can see that share, aren't muted and haven't switched celebrations off
(`circle_celebration`, in-app; push off by default). `GET /circle` returns the last 48 hours' `moments`, which can be
cheered (`moment:<id>`).

## Sunday recap

`utils/circleRecap.js`, run by `scripts/sendScheduledNotifications.js` on Sunday at 20:00 with the weekly plan
reminder. Everyone with circle activity that week (who hasn't switched `weeklyRecap` off) gets one private
`circle_recap`: "Your circle cheered you 7 times; you cheered others 4 times; …". It is only about them.

## Notifications

`circle_invitation`, `circle_celebration` and `circle_recap` (→ Circle), `cheer_received` (digested hourly, push off
by default), `plan_note_received` and `nudge_received` (→ Today). Inside the recipient's quiet hours they're in-app only. See
[Notifications](notifications.md#trigger-types).

## Mobile

| Where | What |
|---|---|
| Today (`CircleTodaySection`) | Strip of people you follow, each ringed by their progress (`CircleAvatar`, SVG ring), plus a Circle button with invitation count; celebration cards with cheers (`CircleMomentCards`); note and nudge cards with **Thanks** (marks seen); "Your day:" cheer chips. Hidden until you share, follow or receive something. |
| Today plan items | Cheer chips under items someone cheered (`PlanItemsList` → `PlanItemCard.cheers`). Long-press → **Hide from my circle** / **Show to my circle**. |
| `PersonDayScreen` | Read-only: their day if shared (ring, "3 of 5 done", cheer the day; at titles the items, done ones cheerable), **This week** bars (`PersonWeekSection`), shared lists (`PersonListCard`). **+** → Leave a note / Nudge (disabled once sent today). |
| `CircleScreen` (More → Circle) | Celebrations, Invitations (Follow / Not now), Following (open, Manage → mute/unmute/stop; they aren't told), What I share (each share's subject, detail, celebrate switch, Pause today / Resume, Stop sharing; **Share** → `CircleShareSheet`: My day / My week / A list, a group or contact, detail, celebrate), What I receive (switches incl. celebrations and the Sunday recap) and quiet-hours presets. Syncs `timezone` from the phone. |
| List page long-press (`ListActionsSheet`) | **Share progress with my circle** → `CircleShareSheet` on that list (any member). |

Components live in `mobile/src/components/circle/`.

## Web

Encouragement is mainly a phone moment, but everything can be managed from the web too. The one thing the web
doesn't do is set the circle timezone; that follows the phone.

| Where | What |
|---|---|
| Overview (`pages/Overview/CirclePanel.tsx`) | A **Circle** card: celebrations to cheer (`MomentList`), invitations (Follow / Not now), and each person you follow with their progress bar, linking to their page. **Manage** → `/circle`. Hidden until you share or follow someone. |
| `/circle` (`pages/Circle/`, sidebar **Circle**, `g i`) | **New**: celebrations and invitations; **Following** (open their page, Mute / Unmute, Stop following; they aren't told); **What I share** (`ShareRow`: detail, celebrate, Pause today / Resume, Stop sharing); **What I receive** (kinds, Sunday recap, quiet-hours presets). **Share…** opens `ShareModal`: My day / My week / A list, a group or contact, detail and celebrate. `?share=` opens it, `&list=<id>` picks a list. |
| List actions (`ListActionsModal`) | **Share progress with my circle** → `/circle?share=&list=<id>`. |
| `/circle/:userId` (`pages/PersonDay/`) | Their day (cheer it and done items), **This week** bars, shared lists, and **Encourage**: leave a note or send a nudge. |

Web building blocks (`CircleBar`, `CheerButtons`, `MomentList`, `InvitationRow`) are in `frontend/src/components/circle/`.
Helpers both apps use are in `packages/shared/src/utils/circle.ts` (`cheersByTarget`, `circleProgressLabel`,
`intentionLabel`, `momentLabel`, `NUDGE_TEMPLATES`, `CHEER_EMOJIS`…) and `utils/circleShare.ts` (share-management
wording and options: `CIRCLE_SUBJECT_OPTIONS`, `CIRCLE_DETAIL_OPTIONS`, `circleDetailHint`, `circleCelebrateLabel`,
`shareFollowerSummary`, `CIRCLE_RECEIVE_OPTIONS`, `QUIET_HOUR_PRESETS`, `endOfToday`, `isPausedNow`).

## Dates

Plan dates are UTC-midnight `YYYY-MM-DD` keys, as elsewhere in planning; Today and Circle pass the same key the
plan uses. Nudges use the recipient's today in their circle timezone. Quiet hours wrap past midnight.

## Still to build

- **P3**: circle goals (one shared weekly bar per group, no ranking).
- Invite-link shares for people without the app, and a per-share "children share only with family" rule
  ([open questions](../future/social-encouragement.md#open-questions)).
