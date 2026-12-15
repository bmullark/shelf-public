# @indy-kitty/ui-primitives

Presentational, themeable React Native UI primitives for the shared design
system. Every component reads colour/spacing/type **only** from
[`@indy-kitty/theme`](../theme) — pass a different theme and they all re-skin.

## Principles

- **Presentational only.** Props and callbacks in, JSX out. No Redux, navigation,
  API hooks, or domain types — so the same components drop into a second app.
- **Token-only.** No hardcoded colours (enforced by `react-native/no-color-literals`).
- **Safe-area-free.** Components that need insets take them as props
  (`topInset` / `bottomInset` / `offset`), so the library has no
  `safe-area-context` dependency.
- **Accessible.** Icon-only controls require an `accessibilityLabel`.

## Components

| Component | Purpose |
|---|---|
| `Button` | Primary/secondary/danger/ghost button with loading state |
| `IconButton` | Icon-only pressable (requires `accessibilityLabel`) |
| `Fab` | Floating action button |
| `Input` | Text field with `label` + `error` |
| `Checkbox` | Labelled checkbox |
| `SegmentedControl` | Single-choice segmented selector |
| `Card` | Surface container (default / elevated / outlined) |
| `Divider` | Hairline separator (horizontal / vertical) |
| `ScreenHeader` | Screen title bar with optional back + right slot |
| `SectionHeader` | Uppercase section label with optional action |
| `ListRow` | Settings/list row: leading, title/subtitle, trailing/chevron |
| `EmptyState` | Icon + title + message + optional CTA |
| `Badge` | Status pill (variants) |
| `Modal` | Centered dialog with scrim |
| `BottomSheet` | Slide-up sheet (the base pickers compose on) |
| `SelectModal` | Single/multi choice list in a sheet |
| `Accordion` | Expand/collapse panel |
| `UserAvatar` | Initials/image avatar (deterministic colour) |
| `MemberAvatars` | Overlapping avatar stack with overflow count |

## Example

```tsx
import { ScreenHeader, EmptyState, Button } from '@indy-kitty/ui-primitives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Lists = () => {
  const insets = useSafeAreaInsets();
  return (
    <>
      <ScreenHeader title="Lists" topInset={insets.top} />
      <EmptyState
        title="No lists yet"
        message="Create your first list to get going"
        action={{ label: 'New list', onPress: createList }}
      />
    </>
  );
};
```

## Peer dependencies

`react`, `react-native`, `lucide-react-native` (icons). Theming comes from
`@indy-kitty/theme` (a regular dependency).

## Testing

`npm run test --workspace=@indy-kitty/ui-primitives` — every primitive has a
render + interaction test (jest-expo + @testing-library/react-native).
