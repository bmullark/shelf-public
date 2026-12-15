/**
 * Role tokens: what a colour, shape or font is FOR, not what it looks like.
 *
 * Components on both platforms read these (`theme.roles.accent`,
 * `theme.shape.radiusCard`, web `var(--accent)`), so a theme preset can change
 * every colour, corner, border and font by swapping one object. The raw
 * palette in `tokens.ts` (primary[600] etc.) stays for code not yet migrated.
 *
 * Defaults reproduce the original purple "Shelf" look.
 */

export interface ColorRoles {
  /** Page background */
  bg: string;
  /** Cards, panels, list rows */
  surface: string;
  /** Things on top of a surface: menus, popovers, modals */
  surfaceRaised: string;
  /** Wells inside a surface: inputs, code, empty slots */
  surfaceSunken: string;
  surfaceHover: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  /** Text and icons on an `accent` (or danger/success) fill */
  textOnAccent: string;
  accent: string;
  accentHover: string;
  /** Tinted fill for selected chips, highlighted rows */
  accentSoft: string;
  /** Accent-coloured text/links/icons on `bg` or `surface` */
  accentText: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  focus: string;
  /** Modal/sheet backdrop */
  scrim: string;
}

export interface ShapeTokens {
  /** Buttons, inputs, selects */
  radiusControl: number;
  radiusCard: number;
  /** Chips and badges. Use a large number for pills. */
  radiusChip: number;
  radiusModal: number;
  borderWidth: number;
  /** Selected/focused outlines, emphasis rules */
  borderWidthStrong: number;
  controlHeightSm: number;
  controlHeightMd: number;
  controlHeightLg: number;
  /** Horizontal padding inside buttons and inputs */
  controlPaddingX: number;
  cardPadding: number;
}

export interface FontTokens {
  /** CSS font-family stacks (web) */
  body: string;
  heading: string;
  mono: string;
  headingWeight: number;
  /** em, e.g. 0.02 */
  headingTracking: number;
  headingCase: 'none' | 'uppercase';
  /**
   * Web `font-size-adjust` for headings, e.g. 'cap-height 0.7' to bring a font
   * with short capitals up to the usual visual size. 'none' leaves sizes alone.
   */
  headingSizeAdjust: string;
  /** Web `font-size-adjust` for body text, e.g. 'ex-height 0.53'. 'none' leaves sizes alone. */
  bodySizeAdjust: string;
  /** Multiplies the whole web type scale (1 = as designed) */
  scale: number;
  /** Fonts to fetch from Google Fonts on web, e.g. ['Inter:wght@400;600;700'] */
  googleFonts: string[];
}

export interface ElevationTokens {
  /** CSS box-shadow strings (web). Mobile keeps `shadows`. */
  card: string;
  overlay: string;
  /** px; 0 turns frosted glass off */
  glassBlur: number;
}

export interface ThemeMeta {
  id: string;
  name: string;
  mode: 'dark' | 'light';
}

export const roles: ColorRoles = {
  bg: '#1e1b4b',
  surface: 'rgba(45, 42, 92, 0.7)',
  surfaceRaised: '#2d2a5c',
  surfaceSunken: 'rgba(30, 27, 75, 0.7)',
  surfaceHover: 'rgba(61, 58, 92, 0.8)',
  border: 'rgba(255, 255, 255, 0.12)',
  borderStrong: 'rgba(255, 255, 255, 0.24)',
  text: '#f5f3ff',
  textMuted: '#ddd6fe',
  textSubtle: '#a5a0c8',
  textOnAccent: '#1e1b4b',
  accent: '#a78bfa',
  accentHover: '#c4b5fd',
  accentSoft: 'rgba(167, 139, 250, 0.18)',
  accentText: '#c4b5fd',
  danger: '#ec4899',
  dangerSoft: 'rgba(236, 72, 153, 0.16)',
  success: '#8b5cf6',
  successSoft: 'rgba(139, 92, 246, 0.18)',
  warning: '#f59e0b',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  info: '#a78bfa',
  focus: '#a78bfa',
  scrim: 'rgba(30, 27, 75, 0.6)',
};

export const shape: ShapeTokens = {
  radiusControl: 8,
  radiusCard: 12,
  radiusChip: 9999,
  radiusModal: 16,
  borderWidth: 1,
  borderWidthStrong: 2,
  controlHeightSm: 32,
  controlHeightMd: 40,
  controlHeightLg: 48,
  controlPaddingX: 16,
  cardPadding: 16,
};

export const fonts: FontTokens = {
  body: "'Orbitron', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  heading: "'Orbitron', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  headingWeight: 700,
  headingTracking: 0.02,
  headingCase: 'none',
  headingSizeAdjust: 'none',
  bodySizeAdjust: 'none',
  scale: 1,
  googleFonts: [],
};

export const elevation: ElevationTokens = {
  card: '0 2px 8px rgba(124, 58, 237, 0.2)',
  overlay: '0 12px 40px rgba(0, 0, 0, 0.45)',
  glassBlur: 20,
};

export const meta: ThemeMeta = { id: 'shelf', name: 'Shelf (purple)', mode: 'dark' };
