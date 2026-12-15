# Social encouragement: circles, cheers and nudges

> Status: **P0–P2 built** (Dec 2026); see [Circle](../features/circle.md) for what exists. P3 still design. With this layer, friends, a couple or a group can choose to see each
> other's daily plans or chosen lists. They can cheer progress, leave a short note on someone's day and send a
> gentle nudge. Everything is opt-in, on both sides, per thing shared.

Related: [Planning](../features/planning.md) · [Notes](../features/notes.md) ·
[Notifications](../features/notifications.md) · [Invitations](../features/invitations.md) ·
[Encrypted calendars](encrypted-calendars.md)

## Principles

1. **Opt-in on both sides.**
   - Nothing is visible until its owner shares it, and only with the people they pick.
   - Nothing reaches someone who hasn't accepted the share.
   - Each person controls what they receive: cheers, notes, nudges, or nothing.
2. **Reward, never pressure.**
   - The app celebrates what got done.
   - It never broadcasts what didn't: no "missed" states, no public streak breaks, no leaderboards by default.
3. **People send nudges, not the app.**
   - The [planning loop](../features/planning.md) stays the only reminder system, and there are still no deadline pushes.
   - A nudge is always one person choosing to encourage another, and it is rate-limited.
4. **Seeing is not editing.**
   - Sharing a list for encouragement does **not** make someone a list member.
   - Members can edit a list; followers can only watch and react. This keeps List membership meaning what it means today.
5. **Group ≠ List.**
   - The audience is a `Group` (people) or a single contact. The content is a plan or a `List`.
   - A share links the two and merges neither.
6. **Easy to switch off.** Pause, mute, stop sharing and leave all work in one tap and take effect at once.

## Vocabulary

| Term | Meaning |
|---|---|
| **Circle** | The people you share with: one contact or a `Group` (`friends`, `family`, `household`). In the UI it is "your circle". It reuses existing Groups and is not a new people container. |
| **Share** | One grant: *what* (today's plan, weekly intentions, a list), *with whom* (contact or group) and *how much* (progress or titles). |
| **Follow** | Accepting someone's share. Until you follow, you see nothing and receive nothing. |
| **Cheer** | A one-tap acknowledgement on a done item, a whole day or a weekly target, such as 👏 🔥 💪 ❤️. |
| **Plan note** | A short message (≤ 280 characters) dropped onto someone's day, such as "Good luck with the interview!". |
| **Nudge** | A gentle prompt to someone in your circle. It is picked from kind templates, with optional text, and limited to one per person per day. |

## What can be shared

| Subject | `progress` detail | `titles` detail |
|---|---|---|
| **Today's plan** | "3 of 5 done", a ring, what's in progress (as a count) | The item titles and their done/in-progress state, in plan order |
| **Weekly intentions** | "Gym 2 of 3 this week" style bars, from `WeeklyPlan.intentions` | The same, plus the intention labels |
| **A list** | The progress bar (reuses `SubListSummary` `done/total/active`) | The open and done item titles, read-only |

- **Default detail.** The default is `progress`, so sharing your day shows how it's going but not what's on it.
- **Upgrading.** Titles is a deliberate upgrade.
- **Hiding items.** Any item can be marked *hidden from circle* (a per-task flag), and it is left out of counts and titles everywhere. Health appointments and surprise gifts are the obvious cases.
- **Notes.** List notes are never shared through this layer; they keep following list membership ([Notes](../features/notes.md)).

## Interactions

### Cheers

- **Where to cheer.**
  - On any item a follower can see as done.
  - On the day as a whole ("Nice day!").
  - On a weekly intention when it is met.
- **Limits.** One cheer per person per target; tapping again changes the emoji.
- **What the owner sees.** The cheers sit on the item ("👏 Sam, Alex") and are bundled in a digest.

### Plan notes

- **Where it lands.** A follower drops a note on someone's *date*, not on an item. It shows at the top of that person's Today as a soft card ("From Sam: you've got this today").
- **The recipient's options.** Reply with a cheer, or dismiss it. Notes are not threaded chat; this is not a messenger.
- **Why notes need a new model.** Notes on plans are a new target, because the existing `Note` requires a `list` and its visibility follows list membership. They use their own small model (below) rather than bending `Note`.

### Nudges

- **Templates.** A follower picks one:
  - "Thinking of you today"
  - "You've got this 💪"
  - "Fancy a walk later?"
  - "How's the {intention} going?"
- **Optional text.** A line of their own can be added.
- **Limits.**
  - One nudge per sender → recipient per day.
  - Not at all while the recipient has paused or set do-not-disturb.
  - Delivery respects the recipient's quiet hours.
- **No automatic nudges.** The app never suggests "Sam hasn't done anything today, nudge them?", because that turns visibility into surveillance. A later phase may offer positive prompts only, such as "Sam finished their week's gym target, cheer them?".

### Celebrations (the reward part)

- **Moments.** Some moments become a small, cheerable card in followers' circle feed:
  - finishing the whole day's plan
  - hitting a weekly target
  - finishing a shared list
- **Owner opt-in.** The owner opts in to these per share ("Tell my circle when I finish my day").
- **Weekly recap.** Each user gets a private Sunday recap with the weekly plan reminder: "Your circle cheered you 7 times; you cheered others 4 times". It is warm and never comparative.
- **Later (P3):** *Circle goals*, a shared weekly target summed across members ("Household: 10 chores this week"), shown as one bar with no per-person ranking.

## Surfaces

### Mobile (primary)

- **Today:**
  - **Circle strip:** a row of avatars at the top, each with a progress ring for that person's shared day. Tapping one opens their day.
  - **Plan notes:** shown as cards above the plan.
- **Friend's day (read-only):**
  - Their shared plan in the same `TaskGroupCard` style, with cheer buttons on done items.
  - "Leave a note" and "Nudge" in a `+` menu, consistent with the list pages.
- **Item rows on your own plan and lists:** small cheer chips when someone cheered.
- **Share sheet:** from Today ("Share my day…"), from a list's settings ("Share progress…") and from a Group's page ("Share with this group…"). It sets the subject, audience, detail and celebration opt-in.
- **More → Circle:** who you share with, who you follow, pending invites, and controls for pause, mute and receive preferences.

### Web

- **Overview:** a circle panel in the dashboard sidebar.
- **Friend's day:** the same read-only view.
- **Lower priority:** encouragement is mainly a phone moment.

## Data model (sketch)

All types go in `packages/shared/src/types.ts` and all hooks in `api.ts`, per CLAUDE.md.

```text
CircleShare
  owner          User
  audience       { group: Group } | { user: User }
  subject        'daily_plan' | 'weekly_intentions' | 'list'
  list           List            (subject = list only)
  detail         'progress' | 'titles'        default 'progress'
  celebrate      Boolean                       default false
  pausedUntil    Date | null
  createdAt / updatedAt
  index: { owner, subject, list }, { 'audience.group' }, { 'audience.user' }

CircleFollow                       // the viewer's acceptance, one per (share, follower)
  share          CircleShare
  follower       User
  status         'pending' | 'following' | 'muted' | 'declined'
  index unique: { share, follower }

Encouragement                      // cheers, plan notes and nudges in one feed
  from, to       User
  kind           'cheer' | 'plan_note' | 'nudge'
  target         { date } | { task } | { list } | { intention }
  emoji          String            (cheer)
  template       String            (nudge)
  text           String ≤ 280      (plan_note / nudge)
  seenAt         Date | null
  createdAt      (TTL: 90 days for nudges and notes; cheers are kept with the task)
  index: { to, createdAt: -1 }, unique partial { from, kind:'cheer', target } and
         { from, to, kind:'nudge', day } for rate limits

Task.hiddenFromCircle   Boolean    default false
User.circlePreferences  { receive: { cheers, planNotes, nudges }: Boolean,
                          quietHours: { start, end }, pausedUntil: Date | null }
```

- **Group audiences.** A share with a group creates a pending `CircleFollow` for each current member when it is made, and for new members when they join. Leaving the group removes their follows.
- **Visibility check.** A viewer may read the projection only while the share isn't paused, their follow is `following` and they are still in the audience.

## API (sketch)

| Method & path | Purpose |
|---|---|
| `GET /api/circle` | Shares I own, shares I follow (with today's progress for each), pending invites |
| `POST /api/circle/shares` · `PATCH /:id` · `DELETE /:id` | Create, change (detail, celebrate, pause) or stop a share |
| `POST /api/circle/follows/:id/accept` · `/decline` · `/mute` | The viewer's side |
| `GET /api/circle/people/:userId/day?date=` | Read-only projection of everything they share with me for that date (plan + intentions + lists, at each share's detail) |
| `POST /api/encouragements` | Send a cheer, plan note or nudge; enforces follow, preferences, rate limit and quiet hours |
| `GET /api/encouragements?since=` | What I've received, for Today cards and cheer chips |
| `PATCH /api/encouragements/:id/seen` | Dismiss a plan note |

- **Projection only.** The projection endpoint is the *only* way into someone else's data. It never returns raw `Task` documents, only the fields allowed at the share's detail level, and it drops `hiddenFromCircle` items before counting.
- **Docs to update.** Each endpoint follows the CLAUDE.md new-endpoint chain and goes into `docs/architecture/api-reference.md`.

## Notifications

New `Notification.type` values, each with a `notificationPreferences` entry (in-app on; push on for notes and nudges and off for cheers by default):

| Type | When | Delivery |
|---|---|---|
| `circle_invitation` | Someone shared with you; accept to follow | Uses the existing accept/decline invitation flow |
| `cheer_received` | Cheers on your items or day | **Digested**, like `list_activity_digest`: at most one push per hour, "Sam and 2 others cheered your day" |
| `plan_note_received` | A note on your day | Immediate, outside quiet hours; otherwise queued for the morning |
| `nudge_received` | A nudge | Immediate, outside quiet hours, at most one per sender per day |
| `circle_celebration` | A followed person finished their day or met a target (only if they opted in to celebrate) | Digested, in-app only by default |

## Privacy and safety

- **Revoking.** It takes effect immediately: stop sharing, pause, decline, mute, or leave the group.
- **What other people see.** Neither side sees that the other muted or paused; the share just shows as quiet.
- **Blocking.** Blocking a contact removes every share and follow between the two people and drops pending encouragements.
- **Removing shared things.** Deleting a list deletes its shares; making a task hidden hides it at once.
- **Children.** Child accounts ([compliance notes](child-accounts-compliance.md)) can only share with their family group, and only receive cheers and notes from it.
- **Coaches.** Coach visibility of clients stays separate (trainer portal). A client could add their coach to a circle, but that never grants programme edit rights.
- **Timezones.** `DailyPlan.date` is UTC-midnight-normalised, so a follower in another timezone sees "their today" as labelled by the owner's date. Encouragement `target.date` uses the owner's plan date.

## E2EE compatibility

Following [encrypted calendars](encrypted-calendars.md), keep the design client-movable:

- **What the server does now.** Today the server computes the projection. Later the owner's device would encrypt the projection for its followers. Each share would be an MLS group or a sender key per audience, and the server would store and relay ciphertext plus counts-free metadata.
- **Encouragements.** These are small messages addressed to a person. They encrypt naturally the same way.
- **What to avoid.** Server-side features that *read* shared titles, for example "suggest who to cheer based on task names", would block this path.

## Phases

| Phase | Scope |
|---|---|
| **P0: share my day** | `CircleShare` (daily plan, progress detail, contact or group audience) and `CircleFollow` with the invite flow. Circle strip on mobile Today, a read-only friend's day, cheers, and the `circle_invitation` and `cheer_received` notifications. `Task.hiddenFromCircle`. |
| **P1: notes and nudges** | `plan_note` and `nudge` kinds, Today note cards, nudge templates, receive preferences, quiet hours, rate limits. Titles detail level. |
| **P2: lists and weeks** | List and weekly-intention subjects, celebrations, the weekly recap, the web circle panel. |
| **P3: circle goals** | Shared group targets summed across members, with no ranking. |

P0 alone answers "can a friend see how my day is going and cheer me on?". Each later phase is useful on its own.

## Open questions

1. **Separate opt-in for households?** Should a `household` group share default to *titles*, since chores are already shared there, or stay `progress` like everything else? The proposal is to keep `progress` as the default and make titles a one-tap change.
2. **Cheering assigned tasks.** Should a task assigned to two people be cheerable by each of them? Probably yes; it is still encouragement.
3. **Expiry.** Should a plan note expire at the end of the owner's day, or stay until dismissed? The proposal is to keep it until dismissed or for 7 days.
4. **Contacts without the app.** Can a share go to an invite link (the [invitations](../features/invitations.md) token flow), so a friend signs up straight into following? Likely yes in P1.
5. **Naming.** Should the user-facing name be "Circle" or something else ("Crew", "Cheer squad")? The name should not collide with *Groups* in the UI.
