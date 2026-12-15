# @indy-kitty/theme

Themeable design tokens and a `ThemeProvider` for the shared React Native design
system. Ships a locked **purple** default; any consuming app can supply its own
palette without forking.

## Install (in this monorepo)

Already linked as a workspace. In a **separate** app, add it as a git/file
dependency and tell Metro to transpile it (it ships TypeScript source — see
[Consuming as source](#consuming-as-source)).

```ts
import { ThemeProvider, useTheme, createTheme, colors } from '@indy-kitty/theme';
```

## Usage

Wrap the app once, then read tokens via the `useTheme()` hook:

```tsx
import { ThemeProvider, useTheme } from '@indy-kitty/theme';

export const App = () => (
  <ThemeProvider>
    <Screen />
  </ThemeProvider>
);

const Screen = () => {
  const theme = useTheme();
  return <View style={{ backgroundColor: theme.colors.background.primary }} />;
};
```

`useTheme()` works without a provider too — it falls back to the default theme.

## Re-theming (for a second app)

`createTheme()` deep-merges partial overrides onto the default purple theme, so
you only specify what changes:

```tsx
import { ThemeProvider, createTheme } from '@indy-kitty/theme';

const ocean = createTheme({
  colors: { primary: { 600: '#0369a1', 700: '#075985' } },
});

<ThemeProvider theme={ocean}>{/* app */}</ThemeProvider>;
```

Everything not overridden (spacing, typography, the rest of the palette) keeps
its default. Because primitives read colour **only** through `useTheme()`, the
new palette flows through the whole UI automatically.

## What's in a theme

`colors` · `spacing` · `borderRadius` · `typography` · `shadows` · `transitions`,
plus helpers `getListColor()`, `getStateColor()`, `getStateTextColor()`.

## Consuming as source

This package is published as TypeScript source (no build step). A consuming
Expo/RN app must let Metro transpile it — add it to `transformIgnorePatterns`'
negative lookahead (jest needs the same):

```
node_modules/(?!(...|@indy-kitty))
```

See [docs/design/component-library.md](../../docs/design/component-library.md).
