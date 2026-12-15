# Changelog — @indy-kitty/ui-primitives

All notable changes to this package. Follows [SemVer](https://semver.org/).

## 0.4.0

### Added
- `showDialog` / `DialogHost` / `DialogCard`: themed dialogs with `Alert.alert`'s
  arguments. The app mounts a `DialogHost`; `Modal` and `BottomSheet` mount one inside
  while open so dialogs show over them on iOS.
- `IconButton` variant `accent` (fills with the theme's action colour).

## 0.3.1

### Fixed
- `Accordion` titles use the theme's font face instead of the platform default.

## 0.3.0

### Added
- `Chip`: toggleable pill for filters and selection (replaces the app's
  `FilterChip`, `SelectableChip` and guest filter pills).
- `Button` variant `soft`.

### Changed
- All primitives read colour from `theme.roles` and corners/borders/control
  sizes from `theme.shape`, so presets restyle them.
- `Button` matches the web kit: `secondary` is outlined, sizes use
  `shape.controlHeight*` and `shape.controlPaddingX`.

## 0.2.0

### Added
- New primitives: `IconButton`, `Fab`, `SegmentedControl`, `Divider`,
  `ScreenHeader`, `SectionHeader`, `ListRow`, `EmptyState`, `Badge`,
  `BottomSheet`, `SelectModal`.
- `UserAvatar` and `MemberAvatars` promoted from the mobile app (now domain-free
  via a structural `AvatarUser` type; deterministic colours use theme tokens).
- A render + interaction test for every primitive.

### Changed
- All primitives now read colour **only** from `@indy-kitty/theme`. Removed
  hardcoded values from `Button` (danger/text) and `Modal` (overlay → `scrim`).
- `Input` error colour now uses the `error` token (was a purple state token).
- `lucide-react-native` is now a declared peer dependency.

## 0.1.0
- Initial set: `Button`, `Card`, `Checkbox`, `Input`, `Modal`, `Accordion`.
