# Shared Component Library

The mobile UI (and, going forward, a second app) is built on two shared,
themeable, tested packages. This is the home for "what exists and how to use it";
the [Design System & Theme](./theme.md) doc covers visual language, and the
[UI Audit](./ui-audit.md) tracks the consolidation effort.

## Packages

| Package | What | Docs |
|---|---|---|
| `@indy-kitty/theme` | Role/shape tokens, presets, `ThemeController`, `ThemeProvider` + `createTheme` | [README](../../packages/theme/README.md) · [CHANGELOG](../../packages/theme/CHANGELOG.md) |
| `@indy-kitty/ui-primitives` | Presentational RN components | [README](../../packages/ui-primitives/README.md) · [CHANGELOG](../../packages/ui-primitives/CHANGELOG.md) |

## Design rules (enforced)

- **Tokens, not literals.** No hardcoded colours — `react-native/no-color-literals`
  guards it (see `.eslintrc.rn.js`). Use `useTheme()`.
- **Primitives are presentational.** No Redux/navigation/API/domain imports in the
  library — those live in app-level components. This is what makes the library
  portable to a second app.
- **Themeable.** Primitives read colour from `theme.roles` and corners, borders
  and control sizes from `theme.shape`, so a preset or override restyles all of
  them. Presets and the theme lab are described in [theming](theming.md).
- **Safe-area-free.** Inset-aware components take `topInset`/`bottomInset`/`offset`
  props; the library doesn't depend on `react-native-safe-area-context`.

## Form kit (mobile)

App-level (not in `ui-primitives`, because some pieces use safe-area or the
native date picker): `mobile/src/components/form/`. Every create/edit form (task,
list, event, workout builder) is built from these, so they look like one app.

| Component | Use |
|---|---|
| `FormHeader` | Back/Cancel link, large title, optional subtitle and a slot (e.g. stepper) |
| `FormSection` | White card grouping related fields, with a bold title (the builder's section look) |
| `FormField` + `useFieldBoxStyle` | Label above, hint below; the shared input box style |
| `TextField` | Labelled text input; `leading` icon, `suffix` unit, `multiline` |
| `SelectField` | Labelled row that opens a picker (value or placeholder + chevron) |
| `ChipGroup` | Labelled single-choice pills (`SelectableChip`) |
| `DateField` | Local `YYYY-MM-DD` with the native picker; `clearable`, `minimumDate`, `format` |
| `OptionRow` | Full-width choice with a tick (e.g. "Just me" / a group) |
| `InlineAddField` | Text box + square **+** for adding items one by one |
| `FormFooter` | Pinned primary action, optional outlined secondary; disabled actions keep their colour at half opacity, like `WeeklyWizardNav` |

Pickers use the `SelectModal` / `BottomSheet` primitives; multi-step forms use
`WeeklyWizardStepper` in the header slot and `WeeklyWizardNav` as the footer.

## Dialogs

Never the OS dialog (`Alert.alert`, `window.alert` / `window.confirm`): they ignore the
theme.

- **Mobile:** `showDialog(title, message?, buttons?)` from `@indy-kitty/ui-primitives`.
  It takes the same arguments as `Alert.alert` (buttons with `style: 'cancel' |
  'destructive'`) and draws a `DialogCard` in the theme. The app mounts a `DialogHost`
  over the navigator; `Modal` and `BottomSheet` mount their own while open, because on
  iOS nothing can appear over an open modal except from inside it. A screen with its own
  raw RN `Modal` that raises dialogs while open adds `{visible && <DialogHost />}`
  inside it (see `ExercisePicker`). For a dialog whose open state a screen holds itself,
  use `ConfirmDialog` (`mobile/src/components/ConfirmDialog.tsx`), which draws the same
  card.
- **Web:** `await confirmDialog({ title, message?, confirmLabel, destructive? })` →
  `true`/`false`, and `await alertDialog(title, message?)`, from `components/ui`,
  drawn by the `DialogHost` in `App.tsx`. For state a page holds itself, use
  `ConfirmDialog`.

## Testing

Every primitive and the theme helpers have tests (jest-expo +
`@testing-library/react-native`). Run per workspace:

```bash
npm run test --workspace=@indy-kitty/ui-primitives
npm run test --workspace=@indy-kitty/theme
npm run test            # all workspaces (CI-safe)
```

A primitive is "done" when it has a render + interaction test, so a change made
for one screen can't silently break another.

## Consuming from a second app

These packages ship **TypeScript source** (no build step — lowest maintenance).
A consuming Expo/RN app must let its bundler transpile them:

1. Add the dependency (workspace, git, or `file:` reference).
2. Whitelist `@indy-kitty/*` in Metro's `transformIgnorePatterns` negative
   lookahead (and in jest config), e.g.
   `node_modules/(?!(...|lucide-react-native|@indy-kitty))`.
3. Provide the peer deps: `react`, `react-native`, `lucide-react-native`.
4. Wrap the app in `<ThemeProvider>` (optionally with `createTheme(...)` for a
   different palette).

> If registry publishing is ever needed, add a JS + `.d.ts` build
> (e.g. `expo-module-scripts`) and point `main`/`module`/`types` at the output.
> Deferred intentionally to avoid build-artifact maintenance for two RN apps.

## Adding a component

1. Create `packages/ui-primitives/src/<Name>/<Name>.tsx` (token-only, props in).
2. Add a `<Name>.test.tsx` (render + key interaction).
3. Export it from `src/index.ts`.
4. Add a row to the README table and a CHANGELOG entry.

## Related

- [Design System & Theme](./theme.md)
- [UI Audit & Consolidation](./ui-audit.md)
