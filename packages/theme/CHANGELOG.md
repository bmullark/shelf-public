# Changelog — @indy-kitty/theme

All notable changes to this package. Follows [SemVer](https://semver.org/).

## 0.4.0

### Changed
- `violet` is the default look (`DEFAULT_THEME_ID`, and the fallback for unknown ids).
  `defaultTheme` is still the Shelf base the presets derive from.

## 0.3.2

### Changed
- Every preset uses Orbitron for now. Nabla, Geist Pixel and Jersey are gone.
- Daylight uses Shelf's violets (accent `#7c3aed`) on a soft lavender page instead of blue.

### Added
- `violet` preset: Graphite with Shelf's violet accent.
- `fonts.bodySizeAdjust` (web `font-size-adjust` for body text).

## 0.3.1

### Changed
- Preset fonts: Graphite headings in Geist Pixel (body Geist), Daylight uses Orbitron like
  Shelf, Sage headings in Jersey 20 (Jersey 10's finer-grid sibling), Ember headings in Nabla. Single-weight heading faces
  use `headingWeight: 400`.

### Added
- `BUNDLED_FONTS`; `androidFontFallback` keeps every bundled face, not just Orbitron.
- `fonts.headingSizeAdjust` (web `font-size-adjust` for headings; Sage uses `cap-height 0.7`).

## 0.3.0

### Added
- Role tokens (`theme.roles`: bg, surface, text, accent, danger…), shape tokens
  (`theme.shape`: radii, border widths, control sizes, padding), web font and
  elevation tokens, and `theme.meta` (id, name, dark/light mode).
- Presets (`themePresets`: shelf, graphite, daylight, sage, ember) built with
  `definePreset`, plus `getPreset`, `resolveTheme`, `scaleSpacing`,
  `radiiFromShape`, `paletteFromRoles`, `androidFontFallback`.
- `ThemeController` + `useThemeController`: active preset and overrides,
  persisted through a storage adapter. See docs/design/theming.md.

### Changed
- List colours are distinct hues (green, amber, blue, pink, violet) instead of
  five purples; `getListColor` takes an optional palette to follow the theme.

## 0.2.0

### Added
- `createTheme(overrides)` + `deepMerge` for re-theming: a consumer overrides only
  the tokens it wants and keeps the rest. Exported `defaultTheme` and `DeepPartial`.
- New tokens: `colors.background.scrim`, `colors.text.onAccent`,
  `colors.transparent`, `colors.accent.*` (workout vibrant accents),
  `typography.fontFamily.mono`.
- Tests for token helpers, `createTheme` deep-merge, and `ThemeProvider` re-theming.

### Changed
- `ThemeProvider` now **deep-merges** partial overrides (was a lossy shallow
  spread) and memoizes the resolved theme.
- `@types/react` aligned to v19.

## 0.1.0
- Initial tokens (purple palette, spacing, typography, radius, shadows) +
  `ThemeProvider` / `useTheme`.
