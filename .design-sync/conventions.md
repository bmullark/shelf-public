# Shelf Design System — @indy-kitty/ui-primitives + @indy-kitty/theme

A **React Native** design system, rendered here through react-native-web. Its components take
**React Native-style props, not DOM props** — `onPress` (not `onClick`), `onChange(value)`, and a
`style` prop that accepts RN style objects (`{ padding, backgroundColor, … }`), **never**
`className`. There are **no CSS classes** in this system — all visual design comes from theme
tokens the components apply internally.

## It's a dark, purple theme — build on a dark surface
Every component is designed to sit on the app's **deep-purple background (`#1e1b4b`)** with light
text (`#f5f3ff`). Lay screens out on a dark purple surface. On a white/light page the light
component text is unreadable — this is the single most common mistake. The primary accent is
purple (`#7c3aed` / `#a78bfa`); danger is pink/magenta (`#ec4899`).

## Setup
Wrap the app once in `ThemeProvider` (from `@indy-kitty/theme`). It supplies the purple token set.
`useTheme()` falls back to the default theme when unwrapped, so components still render without it,
but wrap for correctness — and pass `<ThemeProvider theme={…}>` to re-theme.

```jsx
import { ThemeProvider } from '@indy-kitty/theme';
import { ScreenHeader, Card, Button, Badge } from '@indy-kitty/ui-primitives';

<ThemeProvider>
  <div style={{ background: '#1e1b4b', minHeight: '100vh' }}>
    <ScreenHeader title="Groceries" onBack={() => {}} right={<Badge variant="primary" label="Shared" />} />
    <Card variant="elevated">
      <Button onPress={() => {}}>Add to list</Button>
    </Card>
  </div>
</ThemeProvider>
```

## Styling idiom — props, not classes
- **Never** use `className` or CSS utility classes; they do nothing here.
- Overrides go through the `style` prop as RN style objects (`style={{ marginTop: 12 }}`).
- Appearance is driven by **enum props**, not classes:
  - `Button` — `variant="primary|secondary|danger|ghost"`, `size="small|medium|large"`, `disabled`, `loading`, `fullWidth`.
  - `Badge` — `variant="default|primary|success|warning|error|info"`, `size="small|medium"`.
  - `Card` — `variant="default|elevated|outlined"`.
- Handlers are RN-style: `onPress`, `onChange(nextValue)`. Overlays are **controlled**: `visible` + `onClose`.
- Icons: pass icon elements (the app pairs `lucide-react-native`), sized/coloured via props —
  e.g. `<IconButton accessibilityLabel="Add" onPress={…}><Plus size={22} color="#f5f3ff" /></IconButton>`.
  Icon-only controls (`IconButton`, `Fab`) require an `accessibilityLabel`.

## Components (19)
- **Controls:** Button, IconButton, Fab, Checkbox, Input, SegmentedControl.
- **Surfaces & layout:** Card, Divider, ScreenHeader, SectionHeader, ListRow, EmptyState, Badge, Accordion.
- **Overlays** (all `visible` + `onClose` controlled): Modal, BottomSheet, SelectModal.
- **Avatars:** UserAvatar, MemberAvatars.

## Where the truth lives
Before composing a component, read its `<Name>.d.ts` for exact props and `<Name>.prompt.md` for
usage. Design tokens (colours, spacing, typography, radii, shadows) live in `@indy-kitty/theme` as
JS objects consumed via `useTheme()` — there is no stylesheet to import.
