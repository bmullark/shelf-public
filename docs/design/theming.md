# Theming

How to change how Shelf looks on web and mobile at once, from colours and fonts to
corners, borders and spacing, and how to try ideas out before committing to them.

Related: [component library](component-library.md) · [theme (visual language)](theme.md)
· [UX map](../ux/README.md)

## The idea in one paragraph

Components never use a colour or size directly. They ask for a **role**: "the page
background", "a card", "muted text", "the accent", "a control's corner radius". A
**preset** fills in every role. Switching presets (or tweaking one) restyles both apps,
because web CSS and mobile styles read the same roles from `@indy-kitty/theme`.

## Tokens

Everything lives in `packages/theme/src`.

| Group | Where | Examples | Web CSS variable |
|---|---|---|---|
| Colour roles | `roles.ts` → `theme.roles` | `bg`, `surface`, `surfaceRaised`, `surfaceSunken`, `surfaceHover`, `border`, `borderStrong`, `text`, `textMuted`, `textSubtle`, `textOnAccent`, `accent`, `accentHover`, `accentSoft`, `accentText`, `danger(Soft)`, `success(Soft)`, `warning(Soft)`, `info`, `focus`, `scrim` | `--bg`, `--surface-raised`, `--text-muted`… (kebab-case) |
| Shape | `theme.shape` | `radiusControl`, `radiusCard`, `radiusChip`, `radiusModal`, `borderWidth`, `borderWidthStrong`, `controlHeightSm/Md/Lg`, `controlPaddingX`, `cardPadding` | `--radius-control`, `--border-width`, `--control-h-md`, `--card-padding`… |
| Fonts | `theme.fonts` (web stacks) and `theme.typography.fontFamily` (native faces, one per weight) | `body`, `heading`, `mono`, `headingWeight`, `headingTracking`, `headingCase`, `headingSizeAdjust`, `bodySizeAdjust`, `scale`, `googleFonts` | `--font-body`, `--font-heading`, `--heading-weight`, `--heading-size-adjust`, `--body-size-adjust`, `--font-scale`… |
| Elevation | `theme.elevation` (web) / `theme.shadows` (native) | `card`, `overlay`, `glassBlur` | `--shadow-card`, `--shadow-overlay`, `--glass-blur` |
| Spacing | `theme.spacing` | `xs`…`4xl` (presets scale it by a density factor) | `--space-*` |
| List colours | `theme.colors.list[1..5]` | distinct hues so lists are told apart | `--color-list-1`… (use `getListColor` / `getListTint`) |

**Use roles in new code.** The older palette (`theme.colors.primary[600]`,
`text.secondary`, web `--color-teal`…) still exists so nothing breaks, but it is derived
from the roles. Don't add new uses of it.

## Presets

`packages/theme/src/presets.ts` holds the presets. Each one sets roles, shape, fonts and
density; `definePreset` derives everything else (old palette, radius scale, shadows).

| Preset | Mode | Look |
|---|---|---|
| `shelf` | dark | The original: deep purple glass (the base the others derive from) |
| `graphite` | dark | Neutral grey, sky-blue accent, tighter corners |
| `violet` (default) | dark | Graphite with Shelf's violet accent instead of blue |
| `daylight` | light | White cards on soft lavender, violet accent (Shelf's purples in light mode) |
| `sage` | light | Warm paper, muted green, softer corners, roomier |
| `ember` | dark | Warm stone, amber accent, square corners, uppercase headings, compact |

All presets use Orbitron for now (web and mobile); fonts are tried out in the theme lab
before a preset adopts one.

A unit test checks every preset keeps body and muted text at WCAG AA contrast on its
page and card colours, and that text on the accent is readable.

To **add a preset**, append a `definePreset({...})` to the list. To **change the default**
(what a new install, or a saved look that no longer exists, gets), change `DEFAULT_THEME_ID`. Fonts named in `fonts.googleFonts` load on web automatically;
on mobile, name faces in `nativeFonts`: built-in iOS faces, or fonts bundled in
`mobile/assets/fonts` (Orbitron; see its README). Android
maps the built-in iOS names with `androidFontFallback` and keeps bundled ones (`BUNDLED_FONTS`).

The web turns off faked bold (`font-synthesis-weight: none` on `html`), so a single-weight
display face tried in the theme lab isn't smeared when CSS modules ask for 600/700. Fonts
that are short for their size can be brought up with `headingSizeAdjust` / `bodySizeAdjust`
(web `font-size-adjust`; the theme lab has pickers). React Native has no equivalent, and
scaling glyphs inside a mobile font file makes iOS clip the tops of letters, so on mobile such
fonts render at their natural size.

## Trying ideas out

- **Settings → Appearance** (web and mobile) switches preset for that device/browser.
- **`/theme-lab`** (web, any signed-in user) shows every kit component in the live theme,
  with sliders and pickers for accent and surface colours, corner radii, border widths,
  density, control height and padding, fonts, heading weight, case and tracking, and text
  size. Tweaks apply to the whole app straight away, so you can browse real pages with them.
- **Copy share link** gives a URL like `/home?theme=sage&tweaks=…` that opens the app in
  that exact look, which is handy for getting feedback. **Copy JSON** gives the overrides to
  paste into a new preset.

Choices are stored per device (`localStorage` / `AsyncStorage`, key `shelf.theme`).
They are not synced to the account.

## How it reaches the screen

```mermaid
flowchart LR
  P[presets.ts] --> C[ThemeController<br/>preset + overrides, persisted]
  C --> T[useTheme&#40;&#41;]
  T --> M[mobile screens +<br/>ui-primitives]
  C -- onThemeChange --> V[applyThemeCssVars<br/>writes :root CSS vars]
  V --> K[web kit components/ui]
  V --> A[index.css aliases<br/>--color-teal → --accent …]
  A --> O[older CSS modules]
```

- **Web:** `frontend/src/index.tsx` paints the saved theme before React mounts (no flash).
  `ThemeController` re-applies it on every change. `index.css` maps the old variable names
  onto roles, so CSS modules that haven't been rewritten still follow the theme. No CSS
  module contains a colour literal any more.
- **Mobile:** `App.tsx` wraps the app in `ThemeController` with an AsyncStorage adapter.
  Screens and primitives read `theme.roles.*` and `theme.shape.*` via `useTheme()`.

## Rules for new UI

- Colours: `theme.roles.*` (mobile) or `var(--role)` (web). No hex, rgba or named colours.
- Corners, borders, control sizes: `theme.shape.*` / `var(--radius-card)` etc.
- Web: build from `frontend/src/components/ui` (Button, IconButton, Card, PageHeader,
  StatTile, Chip/ChipGroup/FilterChips, Badge, Field/Input/TextArea/Select, Checkbox, Modal,
  Empty/Loading/Error states). For a link that looks like a button use `buttonClass()`.
- Mobile: build from `@indy-kitty/ui-primitives` (now including `Chip`).
- Text on an accent, danger or success fill uses `textOnAccent`; accent-coloured text on a
  page or card uses `accentText`.
- Status pills on a card use `<Badge tone="soft">` (tinted `*Soft` background, role-coloured
  text), matching the web `Badge`. Keep solid fills for the one thing that needs to shout.
- A list's type is a label, not a status: web shows it with `ListTypeBadge` (an accent `Badge`,
  one look for every type). Don't give types their own colours; the old per-type fills used the
  legacy `--color-pink` alias, which is `danger`, so projects read as an error.
- `danger` is for errors, destructive actions and overdue dates only; never decoration (a dietary
  tag is an accent `Badge`, not a pink one). Violet's `danger` is a pink (`#f472b6`) rather than
  coral red, so warnings sit inside the violet palette (Daylight uses `#db2777`).
- Cards: `surface` + `border` at `shape.borderWidth`, `radiusCard`. No accent-coloured
  shadows or coloured edge stripes; on dark presets like Violet they read as a glow.
- Mobile text sets `fontFamily` from `theme.typography.fontFamily` (`regular` for body,
  `semibold`, `bold` for titles). A `Text` without one falls back to the system font and
  ignores the preset's typeface.
- A screen's root view uses `bg`; `surface` is for cards and controls on top of it. In
  Shelf `surface` is translucent, so a screen on `surface` turns grey (a test in
  `mobile/src/__tests__/screenBackgrounds.test.ts` guards this).

## What's left

- About 90 mobile uses of `theme.colors.neutral[n]` and ~230 literal paddings remain.
  They follow density only partly. Move them to roles/spacing when touching those files.
- 47 literal `borderRadius` numbers on mobile don't follow shape yet.
- Many web pages still have their own CSS module rules for cards, inputs and rows; they
  read roles, so they theme correctly, but they won't pick up kit-level changes (e.g. a new
  card style) until moved onto `Card`/`Field`.
- Theme choice is per device. Saving it on the user profile would need an endpoint.
