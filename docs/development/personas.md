# Personas

Seeded people for designing and reviewing the [web dashboard](../features/web-dashboard.md)
(and the mobile app) against realistic, overlapping lives. All invented; every
address is `@example.com`.

```bash
cd backend
PERSONA_PASSWORD='choose-one' node src/scripts/seedPersonas.js
```

Idempotent: it removes the persona accounts and everything they own, then
re-creates them with dates relative to today (Christmas is pinned to the next
24 December). It does not touch the [showcase](../deployment/local-setup.md#showcase-data-seedshowcasejs)
accounts or anyone else. Code: `backend/src/scripts/seedPersonas.js` +
`backend/src/scripts/personas/` (pure data in `cast.js`, `trainerData.js`,
`rota.js`, unit-tested in `personas.test.js`).

## Impersonation

Admins (`User.isAdmin`, granted by `scripts/setAdmin.js`) get a **View as** picker in the
web sidebar's user menu (click your avatar) listing every persona. Picking one swaps the session to that
persona; a banner ("Viewing as … Back to <you>") stays on screen until you return.
You can hop straight from one persona to another.

- **Scope:** only accounts with `User.isPersona` (set by this seed, by no API) can be
  impersonated, so real customers are out of reach even for admins.
- **Audit:** every switch writes `AuditLog { action: 'user.impersonate', actor: <admin> }`.
- **Tokens:** the persona session's tokens carry `impersonatedBy: <admin id>` (it survives
  refresh), which is what lets `/api/impersonation/*` accept a persona session. If the
  admin loses `isAdmin`, the persona session can no longer switch.
- **Client:** the web store parks the admin's own tokens (`localStorage.impersonator`)
  and restores them on *Back*; logout forgets both. The RTK Query cache is reset on every
  identity change so no data carries across.
- Changes you make while viewing as a persona are saved as that persona.

API: [Impersonation](../architecture/api-reference.md#impersonation-view-as-persona).

## Who overlaps with whom

| Person | Trainer client | Housemates | Brennans | Hughes | Weekenders | 5-a-side | Creative |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Owen Hughes (31) | ✓ | ✓ | | ✓ | | ✓ | |
| Claire Brennan (39) | ✓ | | admin | ✓ | | | |
| Mark Brennan (41) | ✓ | | admin | ✓ | | ✓ | |
| Kate Hughes (35) | ✓ | | | ✓ | admin | | |
| Leo Park (29) | | ✓ | | | ✓ | ✓ | podcast |
| Ana Ruiz (27) | | ✓ | | | ✓ | | zine |
| Tom Becker (31) | ✓ | ✓ | | | | admin | |
| Kwame Mensah (33) | ✓ | | | | ✓ | ✓ | podcast |
| Sofia Marin (34) | ✓ | | | | admin | | zine |
| Peter Hughes (69) | ✓ (rehab) | | | admin | | | |

Best logins to start with: **dana** (coach), **claire** (family admin + daughter
in the older family), **owen** (the most overlaps), **leo** (housemates + friends),
**margaret** (older family admin), **tom** (football organiser).

## 1. Trainer: Dana Kerr

`dana@example.com`, role `coach`. 15 clients (12 active, George invited, Inês
archived) across five programmes (Foundations, Hypertrophy, Run Strong, Knee
rehab, Mobility), each active client with an assigned copy, weekly session slots
(appointments two weeks back as done, two weeks ahead), goals and notes, coach
notes on the programme for several, and logged history for five. Also a "Studio
admin" project. Overlap: clients include Owen, the Brennan parents, Kate and
Peter Hughes, the footballers.

## 2. Housemates: 12 Elm Street

Leo, Ana, Tom, Nadia, Owen. `household` group, everyone an admin. **House chores**
as [rotas](../features/family-lens.md#rotas) (each chore starts with a different person and passes on when done; `rota.js`),
**House shopping**, **Bills & kitty** (monthly bill reminders), a 4-weekly house
meeting, and the house Christmas dinner event. The group page's **kitty** holds a month
of shared costs (energy, broadband, shopping, a pizza night for four) and two
payments back, leaving everyone owing Tom. Data: `personas/kitty.js`.

## 3. The Brennans

Claire and Mark are `family` group **admins**; Mia (13) and Finn (10) are members.
Per-child activity lists with recurring events and a parent driver assigned
(piano, swimming squad, football training + matches, violin), linked prep tasks,
daily practice. **Homework** with a matching [check](../features/family-lens.md#checks) task for a
parent on the same due date (`checkOf`). **Family admin** (parents only, weekly jobs
on Claire/Mark rotas), **Kids' jobs** (child-friendly chores, plus Mia/Finn rotas for
the dishwasher and the bins), groceries, Mia's winter concert. Claire's group page
shows the [family lens](../features/family-lens.md).
Children holding accounts raises legal questions: see
[child-accounts-compliance.md](../future/child-accounts-compliance.md).

## 4. The Hughes family

Margaret (68) and Peter (69), retired, admins; Claire, Kate, Owen (30s) and
son-in-law Mark. **Christmas at Mum & Dad's** (who brings what, Secret Santa,
food shop sub-list; grandchildren invited), **Algarve villa, May** (vote, deposit,
flights), **Peter's 70th (surprise!)** project without Peter on it, the Sunday
video call, and the parents' own Home & garden list with bridge and golf.

## 5. Friend groups

- **The Weekenders** (Kate, Leo, Ana, Sofia, Kwame, Rachel): Peak District
  cottage weekend (Rachel declined, Kwame maybe), dinner at Sofia's, pooled
  birthday gifts list (birthday person left off). Their kitty splits the cottage
  deposit and train tickets four ways, plus an exact-split dinner shop.
- **Thursday 5-a-side** (Tom organises; Mark, Kwame, Owen, Leo, Jamal, Ben,
  Luca, Sven): one event per coming Thursday with availability replies, so you
  can see who's in; Football admin list.
- **Creative:** Sofia + Ana's riso zine (project), Leo + Kwame's podcast.

## 6. Circle

Shared through the [circle](../features/circle.md) (`personas/circleData.js` data,
`personas/circle.js` writer): today's plans, Kate's week, two lists, and what's passed between them.

| Who shares | What | With | Detail | Followers |
|---|---|---|---|---|
| Leo | day | 12 Elm Street | titles | Ana, Tom; Nadia muted; Owen invited |
| Leo | podcast list | 12 Elm Street | progress | Ana, Tom |
| Ana | day | 12 Elm Street | progress | Leo, Tom; Nadia said not now; Owen invited |
| Kate | day 🎉, week 🎉 | Sofia | titles | accountability buddies |
| Sofia | day; zine list 🎉 | Kate | titles | |
| Claire ↔ Mark | day | each other | titles | the couple |
| Margaret | day | Hughes family | progress | Peter, Claire, Kate; Owen and Mark invited |
| Owen | day | Kate | titles | his sister |
| Tom | day 🎉 | Leo | progress | |

🎉 = celebrations on. Tom has finished his day and Kate has met her "Cottage train tickets"
goal (Swim is 1 of 3), so Leo and Sofia each have a celebration to cheer. Cheers, notes and
nudges today: Leo has cheers from Ana (on his run) and Tom; Kate has Sofia's cheer on her swim
and a note ("Drinks after?"); Claire has Mark's note about the pickup; Margaret has Kate's
cheer and Claire's note; Sofia and Owen each have a nudge from Kate. Leo's "Sort out the
rent transfer" is hidden from his circle and Owen's dentist is skipped, so neither counts.

Best logins for the circle: **owen** (three invitations to accept), **leo** (cheers, Tom's
celebration, the strip of housemates), **kate** (note, cheers, follows four people, Sofia's
zine), **sofia** (Kate's week and celebration), **margaret** (the gentle end of it).

## What the personas should let you judge

- Dana's week: ~30 appointments, 12 programmes: does the coach dashboard scale?
- Claire's Overview: her family's week, her parents' Christmas, her own training,
  her to-dos. Does the sidebar keep that legible?
- Owen: five contexts at once. Is it clear which group each item belongs to?
- Margaret: a lighter user. Is the web app approachable without the power features?
