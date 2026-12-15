# Customisable tab bar (mobile)

**Status:** planned. Today the bottom nav is fixed: **Today · Lists · Calendar · More**
(`mobile/src/navigation/TabNavigator.tsx`). People moved into More when Calendar took
its tab (Dec 2026).

## Goal

Let people pin what they open most to the bottom nav: a category (Shopping, Workouts,
Events…) or one specific list (the household shopping list, the current programme).
**Today** and **More** stay fixed at either end so the app is always navigable.

## Shape

- **Slots:** two configurable slots between Today and More (four tabs total, five at
  most; more gets cramped on small phones).
- **Shortcut kinds:**
  - `screen`: a built-in screen (Lists, Calendar, People, Your week, Workout history).
  - `category`: the Lists screen filtered to one category (`ListType`), e.g. Shopping.
  - `list`: one list's `ListDetail` (an event opens its event overview).
- **Storage:** on the user, so it follows them across devices:
  `User.preferences.tabShortcuts: [{ kind, target }]` (`target` = screen name,
  `ListType`, or list id). Default `[{ kind: 'screen', target: 'Lists' }, { kind: 'screen', target: 'Calendar' }]`.
  Needs the usual chain: model → shared type → `PUT /users/me` → RTK → docs.
- **Rendering:** `TabNavigator` builds the middle tabs from the preference. A `list`
  tab renders `ListDetailScreen` with that `listId` (it already reads the id from
  route params, so the tab passes `initialParams`). Icon from the list's category, label
  from its name (truncated), colour dot from the list colour index.
- **Editing:** More → Settings → **Bottom bar**: pick each slot from a grouped picker
  (Screens · Categories · Lists). Long-pressing a tab could open the same picker later.
- **Dangling shortcuts:** if a pinned list is deleted, archived, or the user loses
  access, fall back to the default for that slot and show a one-time note.
- **Badges:** the More tab carries the pending contact-request badge today; a `list`
  tab could show its incomplete count.

## Open questions

- Should a shortcut be able to target a **group** (all lists shared with the household)?
- Should pinned lists here replace or complement `pinnedLists` on Today?
