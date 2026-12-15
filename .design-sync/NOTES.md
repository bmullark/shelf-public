# design-sync notes — Shelf Design System

## Off-script pipeline: React Native → browser (react-native-web)

This is a **React Native** design system (`@indy-kitty/ui-primitives` + `@indy-kitty/theme`).
The components import from `react-native` and `lucide-react-native`; the packages ship raw
TS source (`main: src/index.ts`), no `dist/`. Claude Design renders in a **browser**, so the
whole sync depends on a scratch `node_modules` where RN specifiers alias to their web equals.

**Build substrate (scratch dir, outside the repo):**
`<scratchpad>/rnw-build/node_modules` contains:
- real `react@19.1.0`, `react-dom@19.1.0`, `react-native-web`, `lucide-react`, `@types/react`
- **shim** `react-native/` → `export * from 'react-native-web'` (index.mjs + index.js)
- **shim** `lucide-react-native/` → `export * from 'lucide-react'`
- **copies** of `@indy-kitty/theme` and `@indy-kitty/ui-primitives` source (copied, NOT
  symlinked — symlinks resolve to the real dir whose walk-up hits repo-root `node_modules`
  with the *native* react-native, breaking the browser bundle).

esbuild (via `lib/bundle.mjs`) resolves bare specifiers by walking up from the copied package
dirs into this scratch `node_modules`, so `react-native`→`react-native-web` with **no fork of
bundle.mjs** and no alias config (bundle.mjs exposes none). `react`/`react-dom` are externalised
to `window.React`/`window.ReactDOM` by the built-in react shim; `react-native-web` uses those.

**REQUIRED patch to react-native-web (re-apply after every scratch (re)install):**
RNW injects `<style id="react-native-stylesheet">` into `<head>` and adds rules via CSSOM
`insertRule` (so its `innerHTML` is empty). The validate render check's empty-root detector uses
`querySelectorAll('#root, [id^="r"]')[0]` — that style element sorts FIRST under `[id^="r"]` in
document order, so every preview was wrongly flagged `[RENDER] root empty` (and the overlays
`variantsIdentical`). Fix = rename the id so it doesn't start with "r":
```
sed -i '' "s/'react-native-stylesheet'/'ds-rn-stylesheet'/" \
  <scratch>/node_modules/react-native-web/dist/exports/StyleSheet/dom/index.js \
  <scratch>/node_modules/react-native-web/dist/cjs/exports/StyleSheet/dom/index.js
```
Then rebuild (the id is baked into `_ds_bundle.js`). Without this, 16/19 falsely fail the render
check even though they render perfectly.

**Rebuild command** (from repo root, on re-sync — first re-copy the DS source into scratch if
the packages changed):
```
NM=<scratchpad>/rnw-build/node_modules
node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules "$NM" --out ./ds-bundle
node .ds-sync/package-validate.mjs ./ds-bundle
```
(No `--entry` — the converter auto-picks `src/index.ts` from the package `main`.)

## Grouping (controls / surfaces / overlays / avatars)
Components are grouped in the DS pane via `cfg.docsMap` pointing at category-only stub docs
(`---\ncategory: <Group>\n---`). `cfg.docsMap` paths resolve **relative to PKG_DIR** (the copied
package in scratch), so the stubs must live at
`<scratch>/node_modules/@indy-kitty/ui-primitives/group-stubs/<Name>.md`. Committed masters are in
`.design-sync/group-stubs/`. **On re-sync, after copying the DS package into scratch, also:**
```
cp .design-sync/group-stubs/*.md <scratch>/node_modules/@indy-kitty/ui-primitives/group-stubs/
```
The stubs only set `category`; prompt.md is still synthesized (props + preview examples), so this
doesn't thin the docs. Regrouping doesn't change render hashes (group lives in the @dsCard marker),
so grades carry.

## Styling model
- No static CSS by design — RN `StyleSheet` objects; react-native-web injects styles at
  runtime. `[CSS_RUNTIME]` on build AND validate is **expected & non-blocking** (self-styling
  `styles.css`). Do not chase it; do not set `cfg.cssEntry`.
- Tokens live in `@indy-kitty/theme/src/tokens.ts` as **JS objects** (not CSS vars), applied at
  runtime. `tokens: 0 files` is expected — there is no CSS token file to ship. `[TOKENS_PKG]`
  auto-detects the theme package; harmless.
- `useTheme()` falls back to `defaultTheme` (purple) outside a provider, so components self-style
  even unwrapped. `cfg.provider = ThemeProvider` (exported into the bundle via
  `extraEntries: ["@indy-kitty/theme"]`) is still set for correctness.

## Known render warns (triaged benign — a warn NOT in this list on re-sync is new)
- `[RENDER_THIN]` on **Modal, BottomSheet, SelectModal** — "DOM content present but rendered
  height is 0px". These use RN `Modal` (RNW renders it into a fixed-position portal), so the
  single-card height measurer reads 0 even though the card paints perfectly (confirmed via the
  review sheets — full dialog/sheet with buttons). Benign; do not rework.
- `[CSS_RUNTIME]` on build AND validate — expected (see Styling model above).

## Preview authoring specifics for this dark DS
- All non-overlay previews wrap cells in a dark "stage" div (`#0f0a24`, darker than the
  components' own `#1e1b4b` surfaces) so components read as distinct panels and light text is
  legible. Overlays (Modal/BottomSheet/SelectModal) render their own scrim → no stage, and are
  set `cardMode: single` in cfg.overrides.
- Fixed-width components (Input, ListRow, ScreenHeader, SectionHeader, SegmentedControl,
  Accordion, Divider) are `cardMode: column` (their stages exceed the ~330px grid cell → would
  trip `[GRID_OVERFLOW] wide` otherwise).
- ListRow stage MUST be `display:flex; flexDirection:column; alignItems:stretch` — a plain block
  div lets the RNW row shrink to content, so trailing values don't right-align.

## Authoring previews — HARD RULE (web-safe imports only)
Preview `.tsx` files live in the repo, so esbuild resolves their *direct* imports by walking
up from `.design-sync/previews/` into **repo-root** node_modules — NOT the scratch shims. So a
preview must only import web-safe specifiers:
- `@indy-kitty/ui-primitives` / `@indy-kitty/theme` — shimmed to `window.IndyKittyUI` (never
  hit node_modules; the DS component already has react-native-web baked into the bundle).
- `react`, and `lucide-react` (the **web** icon package, present at repo root) for icons.
- Plain DOM (`<div style={…}>`) for layout glue.
NEVER import `react-native` or `lucide-react-native` in a preview — they resolve to the repo's
REAL native packages and esbuild chokes on Flow syntax
(`react-native/Libraries/.../codegenNativeComponent.js: Expected "from"`). For layout use `<div>`,
for icons use `lucide-react`.

## Re-sync risks (watch-list)
- The scratch `rnw-build/` node_modules is **outside the repo and not committed** — a fresh
  clone/machine must re-create it (install the 5 real deps, write the 2 shims, copy the 2 DS
  packages) before building. This whole section is the recipe.
- If the DS adds a component using a **native-only** RN dep (reanimated, gesture-handler,
  react-native-svg beyond lucide, native modules), react-native-web won't render it — that
  component will need a floor card or a web-safe preview composition.
- react-native-web major bumps can change style output — re-eyeball the contact sheet after any
  bump.
- lucide icon parity: icons are imported by name from `lucide-react-native` and resolve to
  `lucide-react`. A newly-used icon name absent from `lucide-react` would break that preview.
