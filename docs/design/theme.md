# Design System & Theme

> Colours, fonts, corners and spacing now come from switchable presets. See
> [theming](theming.md) for the tokens, presets and theme lab. This page covers
> the original Shelf look (the `shelf` preset).

## Visual Language

Shelf uses a **frosted glass** aesthetic — translucent layered surfaces with blur effects, creating depth without heavy shadows. The palette is dark-leaning with vibrant accent colours for list categorisation.

---

## Colour Palette

List colours are stored as numeric indices (1–5, `backend/src/config/listColors.js`). The colours themselves come from the active theme (`theme.colors.list`); web reads them with `getListColor` / `getListTint` in `frontend/src/config/listColors.ts`, mobile with `getListColor(index, theme.colors)`.

**Rule:** Never hardcode hex values for list colours in components. Always look up the colour by index.

```javascript
// backend/src/config/listColors.js
// Index 0 = default/unset, indices 1-N are named colours
```

---

## Typography

### Web
- **Display / brand:** Orbitron (Google Fonts) — used for headings and logo
- **UI body:** System sans-serif stack

### Mobile
- **Display / brand:** Orbitron — requires font files installed in `mobile/assets/fonts/`
- **UI body:** System font (SF Pro on iOS, Roboto on Android)

**Installing Orbitron on mobile:**
```bash
# Download from Google Fonts and place in mobile/assets/fonts/
# Then register in mobile/App.tsx via expo-font
```

See `mobile/FONT_INSTALL_INSTRUCTIONS.md` for the complete steps.

---

## Icons

The recommended icon library is **Lucide Icons** (`lucide-react` on web, `lucide-react-native` on mobile). This replaces any legacy icon sets.

- Consistent line-weight icons
- Tree-shakeable
- Available for both web and React Native

```bash
npm install lucide-react            # frontend
npm install lucide-react-native     # mobile
```

---

## Frosted Glass Implementation

On web, frosted glass is achieved with CSS `backdrop-filter: blur()` and semi-transparent backgrounds.

```css
.glass-card {
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
}
```

On mobile, use `expo-blur`:
```tsx
import { BlurView } from 'expo-blur';

<BlurView intensity={60} tint="dark" style={styles.card}>
  {children}
</BlurView>
```

---

## Accessibility

- Button contrast meets **WCAG AA** minimum (4.5:1 for normal text, 3:1 for large text)
- All interactive elements have accessible labels
- Touch targets on mobile are minimum 44×44pt

---

## Component Conventions

### Web
- One component per file in `frontend/src/components/<ComponentName>/`
- Co-located `index.ts` barrel export
- Styling via CSS modules or styled-components (follow existing patterns in the file)

### Mobile
- Components in `mobile/src/components/`
- Use React Native `StyleSheet.create()` for styles
- No inline style objects (performance)

### State Indicators
A shared set of state indicator components exists on web:
- `frontend/src/components/StateIndicators/LoadingState.tsx`
- `frontend/src/components/StateIndicators/ErrorState.tsx`
- `frontend/src/components/StateIndicators/EmptyState.tsx`

Use these consistently — do not create one-off loading spinners or error messages.

---

## Related Documents

- [Mobile UI Audit & Component-Library Consolidation](./ui-audit.md)
- [Architecture Overview](../architecture/overview.md)
- [Development Standards](../development/standards.md)
