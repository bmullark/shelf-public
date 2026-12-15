# Create List Wizard — Full Decomposition

> Status: **done** (Dec 2026). Implemented as `mobile/src/components/list-form/`
> (`ListFormProvider` + pure `listFormReducer`), with the five steps folded into
> three (Details → Items → Share) and `CreateListScreen` removed. See
> [Task & List System](../features/task-list-system.md#creating-a-list-mobile). Since then
> page 1 is type, name and description, and page 2 is the type's own wizard (Event → event
> form, Workout → session/programme), with the generic Items → When & who for the rest.
> The original plan is kept below for history.
>
> Previous status: **planned follow-up.** The mobile UX pass (W5) already delivered the visual
> alignment: `CreateListWizardScreen` now reuses the weekly-plan wizard components
> (`WeeklyWizardStepper`, `WeeklyWizardNav`, `SelectableChip`) and its type selector
> reads the shared list-type taxonomy. What remains is the **structural** work: the
> file is still ~1080 lines (a defect vs the ~300-line cap) and holds ~15 interdependent
> `useState`s in one component.

## What's already done (shipped in the taxonomy PR)

- Step indicator → `WeeklyWizardStepper`.
- Footer → `WeeklyWizardNav` (extended with optional `disabled` / `loading` /
  `nextLabel` props so it fits both wizards).
- Type selection → `SelectableChip` over `orderedCategories()`; now offers the full
  creatable taxonomy incl. **Household** and **Hobby** (previously unreachable), with
  `event` deliberately excluded (an event is any list with a deadline).

## What remains

Mirror the `mobile/src/components/task-form/` reference implementation
(`TaskFormProvider` + `useTaskForm`, consumed by near-zero-prop step components):

1. **Context + `useReducer` provider** (`CreateListProvider` + `useCreateList`) owning
   all wizard state — basic info, tasks, assignment, workout setup — replacing the pile
   of `useState`. No prop-drilling.
2. **Extract each step** into `mobile/src/components/create-list/steps/*`
   (`BasicInfoStep`, `TasksStep`, `AssignmentStep`, `TaskAssignmentsStep`, `ReviewStep`),
   each reading from `useCreateList()`.
3. `CreateListWizardScreen` becomes a thin shell: provider + stepper + current step + nav
   (exactly like `CreateTaskScreen` became a shell over `task-form/`).
4. Fold the standalone `CreateListScreen` (only reached from `GroupDetailScreen`) into the
   same flow so there is a single create path.

## Why it's its own PR

This is a large, state-heavy refactor of a complex working flow (workout builder
integration, template search, per-task assignment) that should be **verified in the
running app**, not shipped blind. Tests: provider reducer transitions + the step-gating
logic (`canGoNext`, the workout "single session vs programme" branch).

## Related

- Reference: `mobile/src/components/task-form/` (`TaskFormProvider` + `useTaskForm`).
- [Task & List System](../features/task-list-system.md).
