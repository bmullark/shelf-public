# Shopping Lists — Shops, Cross-List Merge & Sharing

> Status: **planned — HIGH priority, own session + PR.** Backend-heavy (touches
> model → shared type → controller → route → RTK hook → docs), so it is deliberately
> scoped out of the mobile UX feedback pass and given its own spec. Pick up soon.

## Origin

From the mobile UX feedback on the home "pinned" shopping list. Four distinct asks,
in rough priority order.

## 1. "Pinned" shopping surface should not be hardcoded

The home surface currently treats a specific shopping list as pinned. Different users
in a household want different things there. Make the home shopping surface a **user
preference** (which list, or a merged view — see §3) rather than a fixed list.

- Home entry point: `mobile/src/components/home/PinnedListsSection.tsx`.

## 2. Categorise items into shops / aisles

Group shopping items by **store or aisle** in the list view, the way household tasks
group by room. Requires a `store` / `aisle` field on the shopping item shape.

- Reuse the grouped-by-key renderer pattern (`ListGroupedTaskPicker`, from the
  taxonomy work) rather than a bespoke grouper.

## 3. Cross-list origin — merged shopping view

A shopping item may originate from **another list** (e.g. a recipe list, an event's
run-up list). Surface a **merged shopping view** that aggregates items from multiple
lists, and on each item **indicate which list it came from**.

- Needs a `sourceList` reference on the shopping item and an aggregate query.
- This is the data-model decision that most needs review — define merged-list
  semantics (is the merge a saved view, a virtual list, or computed on read?) before
  building.

## 4. Shared indicator per item

When an item's list is **shared**, show **who it's shared with** on the item.

- Reuse the existing `isShared` + `MemberAvatars` logic
  (`mobile/src/screens/ListsScreen.tsx`) rather than reimplementing.

## Implementation order (when picked up)

Per the CLAUDE.md endpoint rule, each new field flows: **model → shared type
(`packages/shared/src/types.ts`) → controller → route → RTK hook
(`packages/shared/src/api.ts`) → `docs/architecture/api-reference.md`**. Suggested
sequence: (2) shops/aisles → (4) shared indicator → (1) configurable home surface →
(3) cross-list merge (largest, most design review).

## Related

- [Task & List System](../features/task-list-system.md) — list types, sharing model.
- [Daily & Weekly Planning](../features/planning.md) — home surfaces.
