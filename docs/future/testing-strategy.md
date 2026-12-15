# Smoke tests → screen lock-down

> Status: planned, incremental. Low risk, ongoing effort. Starts once Node 22 unblocked the mobile `jest-expo` suite (see [Local Setup](../deployment/local-setup.md)).

## Where we are

Test coverage today is **pure-logic only** — util/helper tests (`mobile/src/utils/__tests__/*`, `mobile/src/components/weekly-plan/__tests__/*`) that don't render React. That's deliberate: the UI is still moving fast (UI-consolidation work, form refactors, weekly-plan wizard port), so component-level assertions would mostly test churn.

Now that the mobile `jest-expo` suite boots and the RTK/Redux transform pipeline works end-to-end, we **can** render components through the shared store in tests. The question is *when*, not *whether*.

## The strategy

Two tiers, adopted per screen as it stabilises:

1. **Smoke tests (broad, cheap, early).** For each screen/major component: does it render through the real `@indy-kitty/shared` RTK store without throwing, mount its primary sub-components, and survive an empty/loading/error state? These are guard-rails against boot regressions (import cycles, provider wiring, bad selectors) — they assert *"it doesn't explode"*, not exact output. Cheap enough to add even while a screen is still evolving.

2. **Lock-down tests (deep, per-screen, on maturity).** **When we're fully happy with a particular screen** — its layout and interactions have settled and we don't expect churn — we invest in richer behavioural tests: user interactions (fire events, assert state transitions), the Context + `useReducer` form flows (e.g. `task-form/`), edge cases, and where valuable, snapshot/visual coverage. This is what "locks the screen down" so future refactors can't silently regress it.

The ordering matters: **smoke first, lock-down later.** Don't pay for detailed tests on a screen we're still redesigning.

## Approach (sketch)

- Add a small test util that wraps `render` with the real store provider (mirror the reference `TaskFormProvider` + `useTaskForm` setup) so smoke tests are one-liners.
- Start smoke tests on the most stable screens first (e.g. the settled Today/Lists surfaces) rather than ones under active consolidation.
- Track per-screen status somewhere lightweight (a checklist) so we know which screens are "smoke only" vs "locked down."
- Promote a screen from smoke → lock-down as a deliberate step when we declare it done, not automatically.

## Decisions to settle first

- Where the shared render/test-store helper lives (mobile-local vs a shared test util).
- What counts as "fully happy" / done enough to lock down — who calls it, and is it recorded per screen.
- Whether snapshot tests earn their keep here or just create churn noise.

## Related
- [Standards & Conventions](../development/standards.md) — testing requirements
- [Shared Component Library](../design/component-library.md) — component testing rules
- [UI consolidation effort](../design/ui-audit.md)
