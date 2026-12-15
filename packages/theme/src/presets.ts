import { createTheme, deepMerge, defaultTheme, DeepPartial, Theme } from './createTheme';
import { ColorRoles, ElevationTokens, FontTokens, ShapeTokens, ThemeMeta } from './roles';
import { spacing as baseSpacing } from './tokens';

/**
 * Theme presets: complete looks you can switch between at runtime (Settings →
 * Appearance, the web theme lab, `?theme=<id>` links). Add one by appending to
 * `themePresets`; both apps pick it up.
 *
 * A preset is defined by its roles, shape and fonts. `definePreset` also fills
 * in the older palette tokens (primary[600], text.secondary…) from the roles,
 * so screens that haven't moved to roles yet still follow the theme.
 */

type Scale = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900, string>;

export interface PresetSpec {
  meta: ThemeMeta;
  description: string;
  roles: ColorRoles;
  /** Accent scale, light (50) to dark (900) */
  accentScale: Scale;
  neutralScale: Scale;
  shape?: Partial<ShapeTokens>;
  fonts?: Partial<FontTokens>;
  elevation?: Partial<ElevationTokens>;
  /** Multiplies the spacing scale: 0.85 compact, 1 default, 1.15 roomy */
  density?: number;
  /** Mobile font family names. Omit to use the platform font. */
  nativeFonts?: Partial<Theme['typography']['fontFamily']>;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  mode: 'dark' | 'light';
  theme: Theme;
}

const SYSTEM_SANS =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Native font names are built-in iOS fonts, one per weight (RN picks weight by
 * family name). Android has no such names; the mobile app maps them with
 * `androidFontFallback`. Web ignores these and uses `fonts.body/heading`.
 */
const HELVETICA: Theme['typography']['fontFamily'] = {
  regular: 'HelveticaNeue',
  medium: 'HelveticaNeue-Medium',
  semibold: 'HelveticaNeue-Medium',
  bold: 'HelveticaNeue-Bold',
  extrabold: 'HelveticaNeue-Bold',
  black: 'HelveticaNeue-Bold',
  mono: 'Menlo-Regular',
};

const PLATFORM_FONT = HELVETICA;

/** Fonts bundled in `mobile/assets/fonts` (keep in sync with `mobile/App.tsx`). */
export const BUNDLED_FONTS = ['Orbitron'] as const;

/** Every preset uses Shelf's Orbitron for now. */
const ORBITRON_FONTS: Partial<FontTokens> = {
  body: defaultTheme.fonts.body,
  heading: defaultTheme.fonts.heading,
  headingWeight: defaultTheme.fonts.headingWeight,
  headingTracking: defaultTheme.fonts.headingTracking,
};

const ORBITRON_NATIVE = defaultTheme.typography.fontFamily;

/** Map iOS font names to Android's generic families (weight comes from fontWeight). */
export function androidFontFallback(theme: Theme): Theme {
  const map = (name: string): string => {
    if (BUNDLED_FONTS.some((f) => name.startsWith(f))) return name;
    if (/Menlo|Mono|Courier/i.test(name)) return 'monospace';
    if (/Georgia|Times|Serif/i.test(name)) return 'serif';
    return /Medium|DemiBold/.test(name) ? 'sans-serif-medium' : 'sans-serif';
  };
  const ff = theme.typography.fontFamily;
  const fontFamily = Object.fromEntries(Object.entries(ff).map(([k, v]) => [k, map(v)])) as typeof ff;
  return { ...theme, typography: { ...theme.typography, fontFamily } };
}

export function scaleSpacing(factor: number): Theme['spacing'] {
  const out = {} as Theme['spacing'];
  for (const [k, v] of Object.entries(baseSpacing)) {
    (out as Record<string, number>)[k] = Math.round(v * factor);
  }
  return out;
}

/**
 * The older radius scale (borderRadius.sm … 2xl) derived from the shape roles,
 * so CSS and screens that still say "radius-lg" follow corner experiments.
 */
export function radiiFromShape(shape: ShapeTokens): Theme['borderRadius'] {
  const c = shape.radiusControl;
  return {
    xs: Math.min(2, c),
    sm: Math.round(c / 2),
    md: Math.round(c * 0.75),
    lg: c,
    xl: shape.radiusCard,
    '2xl': shape.radiusModal,
    full: 9999,
  };
}

/** Older palette tokens derived from roles, for code not yet on roles. */
export function paletteFromRoles(
  r: ColorRoles,
  accent: Scale,
  neutral: Scale,
): DeepPartial<Theme['colors']> {
  return {
    primary: { ...accent, 600: r.accent, 700: r.accentHover, neon: r.accent },
    gradient: { start: r.accent, end: r.accentHover },
    state: {
      todo: r.accent,
      todoDark: r.accentText,
      inProgress: r.warning,
      inProgressDark: r.warning,
      done: r.success,
      doneDark: r.success,
    },
    text: {
      primary: r.text,
      secondary: r.textMuted,
      tertiary: r.textSubtle,
      quaternary: r.accentText,
      disabled: r.textSubtle,
      placeholder: r.textSubtle,
      inverse: r.textOnAccent,
      onAccent: r.textOnAccent,
    },
    neutral,
    background: {
      primary: r.bg,
      secondary: r.surface,
      tertiary: r.surfaceHover,
      quaternary: r.surfaceRaised,
      overlay: r.scrim,
      scrim: r.scrim,
      glass: r.surface,
      glassLight: r.surfaceHover,
      glassDark: r.surfaceSunken,
    },
    border: {
      light: r.border,
      medium: r.borderStrong,
      dark: r.borderStrong,
      darker: r.borderStrong,
      neon: r.accent,
    },
    error: r.danger,
    errorDark: r.danger,
    success: r.success,
    successDark: r.success,
    warning: r.warning,
    warningDark: r.warning,
    info: r.info,
  };
}

const LIST_LIGHT = { 1: '#059669', 2: '#d97706', 3: '#2563eb', 4: '#db2777', 5: '#7c3aed' };

export function definePreset(spec: PresetSpec): ThemePreset {
  const glow = spec.meta.mode === 'dark' ? 'rgba(0, 0, 0, 0.5)' : 'rgba(15, 23, 42, 0.12)';
  const shadow = (y: number, blur: number, opacity: number) => ({
    shadowColor: spec.meta.mode === 'dark' ? '#000000' : '#0f172a',
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur,
    elevation: Math.round(blur / 3),
  });
  const theme = createTheme({
    meta: spec.meta,
    roles: spec.roles,
    colors: {
      ...paletteFromRoles(spec.roles, spec.accentScale, spec.neutralScale),
      list: spec.meta.mode === 'light' ? LIST_LIGHT : defaultTheme.colors.list,
    },
    shape: spec.shape,
    fonts: { googleFonts: [], ...spec.fonts },
    elevation: {
      card: `0 1px 2px ${glow}`,
      overlay: `0 12px 40px ${glow}`,
      glassBlur: 0,
      ...spec.elevation,
    },
    spacing: scaleSpacing(spec.density ?? 1),
    borderRadius: radiiFromShape({ ...defaultTheme.shape, ...spec.shape }),
    typography: { fontFamily: { ...PLATFORM_FONT, ...spec.nativeFonts } },
    shadows: {
      sm: shadow(1, 3, 0.15),
      md: shadow(4, 12, 0.18),
      lg: shadow(8, 24, 0.22),
      neon: shadow(0, 12, 0.3),
    },
  });
  return {
    id: spec.meta.id,
    name: spec.meta.name,
    description: spec.description,
    mode: spec.meta.mode,
    theme,
  };
}

const shelf: ThemePreset = {
  id: defaultTheme.meta.id,
  name: defaultTheme.meta.name,
  description: 'The original look: deep purple glass.',
  mode: 'dark',
  theme: defaultTheme,
};

const graphite = definePreset({
  meta: { id: 'graphite', name: 'Graphite', mode: 'dark' },
  description: 'Neutral dark grey with a sky-blue accent, tighter corners.',
  roles: {
    bg: '#141416',
    surface: '#1e1e22',
    surfaceRaised: '#26262b',
    surfaceSunken: '#111113',
    surfaceHover: '#2a2a30',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    text: '#f4f4f5',
    textMuted: '#b4b4bc',
    textSubtle: '#80808a',
    textOnAccent: '#06202e',
    accent: '#38bdf8',
    accentHover: '#7dd3fc',
    accentSoft: 'rgba(56, 189, 248, 0.14)',
    accentText: '#7dd3fc',
    danger: '#f87171',
    dangerSoft: 'rgba(248, 113, 113, 0.14)',
    success: '#4ade80',
    successSoft: 'rgba(74, 222, 128, 0.14)',
    warning: '#fbbf24',
    warningSoft: 'rgba(251, 191, 36, 0.14)',
    info: '#38bdf8',
    focus: '#7dd3fc',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
  accentScale: {
    50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc', 400: '#38bdf8',
    500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1', 800: '#075985', 900: '#0c4a6e',
  },
  neutralScale: {
    50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa',
    500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#18181b',
  },
  shape: { radiusControl: 6, radiusCard: 10, radiusChip: 6, radiusModal: 12 },
  fonts: ORBITRON_FONTS,
  nativeFonts: ORBITRON_NATIVE,
});

const violet = definePreset({
  meta: { id: 'violet', name: 'Violet', mode: 'dark' },
  description: 'Graphite with Shelf\'s violet accent: neutral dark grey, tighter corners.',
  roles: {
    bg: '#141416',
    surface: '#1e1e22',
    surfaceRaised: '#26262b',
    surfaceSunken: '#111113',
    surfaceHover: '#2a2a30',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    text: '#f4f4f5',
    textMuted: '#b4b4bc',
    textSubtle: '#80808a',
    textOnAccent: '#1e1b4b',
    accent: '#a78bfa',
    accentHover: '#c4b5fd',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    accentText: '#c4b5fd',
    danger: '#f472b6',
    dangerSoft: 'rgba(244, 114, 182, 0.14)',
    success: '#4ade80',
    successSoft: 'rgba(74, 222, 128, 0.14)',
    warning: '#fbbf24',
    warningSoft: 'rgba(251, 191, 36, 0.14)',
    info: '#a78bfa',
    focus: '#c4b5fd',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
  accentScale: {
    50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa',
    500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95',
  },
  neutralScale: {
    50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa',
    500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#18181b',
  },
  shape: { radiusControl: 6, radiusCard: 10, radiusChip: 6, radiusModal: 12 },
  fonts: ORBITRON_FONTS,
  nativeFonts: ORBITRON_NATIVE,
});

const daylight = definePreset({
  meta: { id: 'daylight', name: 'Daylight', mode: 'light' },
  description: 'Light theme: white cards on soft lavender, violet accent like Shelf.',
  roles: {
    bg: '#f5f3fb',
    surface: '#ffffff',
    surfaceRaised: '#ffffff',
    surfaceSunken: '#eeebf7',
    surfaceHover: '#f2effa',
    border: '#e4e0f2',
    borderStrong: '#cdc6e6',
    text: '#1e1b4b',
    textMuted: '#4c4675',
    textSubtle: '#6a6492',
    textOnAccent: '#ffffff',
    accent: '#7c3aed',
    accentHover: '#6d28d9',
    accentSoft: '#ede9fe',
    accentText: '#6d28d9',
    danger: '#db2777',
    dangerSoft: '#fce7f3',
    success: '#16a34a',
    successSoft: '#dcfce7',
    warning: '#b45309',
    warningSoft: '#fef3c7',
    info: '#7c3aed',
    focus: '#7c3aed',
    scrim: 'rgba(30, 27, 75, 0.4)',
  },
  accentScale: {
    50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd', 400: '#a78bfa',
    500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#4c1d95',
  },
  neutralScale: {
    50: '#faf9fd', 100: '#f5f3fb', 200: '#e4e0f2', 300: '#cdc6e6', 400: '#a29cc4',
    500: '#6a6492', 600: '#4c4675', 700: '#3a3563', 800: '#2a2654', 900: '#1e1b4b',
  },
  shape: { radiusControl: 8, radiusCard: 12, radiusChip: 9999, radiusModal: 16 },
  fonts: ORBITRON_FONTS,
  nativeFonts: ORBITRON_NATIVE,
});

const sage = definePreset({
  meta: { id: 'sage', name: 'Sage', mode: 'light' },
  description: 'Warm paper, muted green, softer corners and more room.',
  roles: {
    bg: '#f5f2ec',
    surface: '#fffdf9',
    surfaceRaised: '#ffffff',
    surfaceSunken: '#ede8df',
    surfaceHover: '#f1ece3',
    border: '#e3dccf',
    borderStrong: '#cbc1ae',
    text: '#26251f',
    textMuted: '#57534a',
    textSubtle: '#7c776b',
    textOnAccent: '#ffffff',
    accent: '#4a7356',
    accentHover: '#3b5d45',
    accentSoft: '#e2ebe2',
    accentText: '#3b5d45',
    danger: '#b4442f',
    dangerSoft: '#f6e1db',
    success: '#4a7356',
    successSoft: '#e2ebe2',
    warning: '#a1621b',
    warningSoft: '#f5e8d3',
    info: '#3f6a86',
    focus: '#4a7356',
    scrim: 'rgba(38, 37, 31, 0.35)',
  },
  accentScale: {
    50: '#f2f6f2', 100: '#e2ebe2', 200: '#c5d6c7', 300: '#9fbaa4', 400: '#76987e',
    500: '#5a8063', 600: '#4a7356', 700: '#3b5d45', 800: '#2f4a37', 900: '#243a2b',
  },
  neutralScale: {
    50: '#faf8f4', 100: '#f5f2ec', 200: '#e9e3d8', 300: '#d6cdbd', 400: '#b2a893',
    500: '#8b8270', 600: '#6b6455', 700: '#4f4a3f', 800: '#36332b', 900: '#26251f',
  },
  shape: { radiusControl: 12, radiusCard: 16, radiusChip: 9999, radiusModal: 20, cardPadding: 20 },
  fonts: ORBITRON_FONTS,
  density: 1.15,
  nativeFonts: ORBITRON_NATIVE,
});

const ember = definePreset({
  meta: { id: 'ember', name: 'Ember', mode: 'dark' },
  description: 'Warm dark stone, amber accent, uppercase headings, square corners and tighter spacing.',
  roles: {
    bg: '#1a1715',
    surface: '#24201d',
    surfaceRaised: '#2e2925',
    surfaceSunken: '#141210',
    surfaceHover: '#302a26',
    border: 'rgba(255, 237, 213, 0.1)',
    borderStrong: 'rgba(255, 237, 213, 0.2)',
    text: '#faf6f1',
    textMuted: '#c9beb2',
    textSubtle: '#958a7e',
    textOnAccent: '#1a1206',
    accent: '#f59e0b',
    accentHover: '#fbbf24',
    accentSoft: 'rgba(245, 158, 11, 0.15)',
    accentText: '#fbbf24',
    danger: '#f87171',
    dangerSoft: 'rgba(248, 113, 113, 0.15)',
    success: '#a3e635',
    successSoft: 'rgba(163, 230, 53, 0.14)',
    warning: '#fb923c',
    warningSoft: 'rgba(251, 146, 60, 0.15)',
    info: '#67e8f9',
    focus: '#fbbf24',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
  accentScale: {
    50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24',
    500: '#f59e0b', 600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f',
  },
  neutralScale: {
    50: '#fafaf9', 100: '#f5f5f4', 200: '#e7e5e4', 300: '#d6d3d1', 400: '#a8a29e',
    500: '#78716c', 600: '#57534e', 700: '#44403c', 800: '#292524', 900: '#1c1917',
  },
  shape: { radiusControl: 2, radiusCard: 4, radiusChip: 2, radiusModal: 6, borderWidthStrong: 2 },
  fonts: { ...ORBITRON_FONTS, headingCase: 'uppercase' },
  density: 0.85,
  nativeFonts: ORBITRON_NATIVE,
});

export const themePresets: ThemePreset[] = [shelf, graphite, violet, daylight, sage, ember];

/** What a new install (or a saved look that no longer exists) gets. */
export const DEFAULT_THEME_ID = violet.id;

export function getPreset(id: string | null | undefined): ThemePreset {
  return themePresets.find((p) => p.id === id) ?? violet;
}

/** A preset plus experimental overrides (from the theme lab or a shared link). */
export function resolveTheme(id: string | null | undefined, overrides?: DeepPartial<Theme>): Theme {
  const base = getPreset(id).theme;
  if (!overrides) return base;
  const merged = deepMerge(base, overrides);
  if (overrides.shape && !overrides.borderRadius) merged.borderRadius = radiiFromShape(merged.shape);
  if (overrides.roles && !overrides.colors) {
    merged.colors = deepMerge(merged.colors, paletteFromRoles(merged.roles, accentScaleOf(merged), neutralScaleOf(merged)));
  }
  return merged;
}

const accentScaleOf = (t: Theme): Scale => {
  const p = t.colors.primary;
  return { 50: p[50], 100: p[100], 200: p[200], 300: p[300], 400: p[400], 500: p[500], 600: p[600], 700: p[700], 800: p[800], 900: p[900] };
};
const neutralScaleOf = (t: Theme): Scale => {
  const n = t.colors.neutral;
  return { 50: n[100], 100: n[100], 200: n[200], 300: n[300], 400: n[400], 500: n[500], 600: n[600], 700: n[700], 800: n[800], 900: n[900] };
};
