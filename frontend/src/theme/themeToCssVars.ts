import type { Theme } from '@indy-kitty/theme';

/**
 * Bridges the shared `@indy-kitty/theme` tokens (plain JS values, shared with
 * mobile) into web CSS custom properties, so CSS Modules can consume
 * `var(--color-primary-600)` / `var(--space-lg)` etc. and a `createTheme`
 * override re-themes the web app at runtime — matching mobile exactly.
 *
 * Names are theme-structured (derived from the token object shape). This is the
 * vocabulary new theme-driven components (e.g. the workout builder) consume; the
 * legacy hand-written vars in `index.css` are left untouched for existing pages.
 *
 * Role tokens (`theme.roles`) become short names: `--bg`, `--surface`,
 * `--text-muted`, `--accent`… Shape and font tokens become `--radius-card`,
 * `--border-width`, `--font-heading` and so on. New CSS should use only these;
 * see docs/design/theming.md.
 *
 * RN `shadows` objects are not emitted; web shadows come from
 * `theme.elevation` (`--shadow-card`, `--shadow-overlay`).
 */

type CssVars = Record<string, string>;

const kebab = (key: string): string =>
  key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Recursively flatten a nested colour tree into `--color-<path>` variables. */
function flattenColors(
  node: Record<string, unknown>,
  prefix: string,
  out: CssVars
): void {
  for (const [key, value] of Object.entries(node)) {
    const name = `${prefix}-${kebab(key)}`;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flattenColors(value as Record<string, unknown>, name, out);
    } else if (typeof value === 'string' || typeof value === 'number') {
      out[name] = String(value);
    }
  }
}

/**
 * Produce the full map of CSS custom properties (`--name` → value) for a theme.
 * Pure — no DOM access — so it is trivially unit-testable.
 */
export function themeToCssVars(theme: Theme): CssVars {
  const vars: CssVars = {};

  flattenColors(theme.colors, '--color', vars);

  for (const [key, value] of Object.entries(theme.spacing)) {
    vars[`--space-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.borderRadius)) {
    vars[`--radius-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.typography.fontSize)) {
    vars[`--font-size-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.typography.fontFamily)) {
    vars[`--font-family-${kebab(key)}`] = webFontFamily(theme, key, String(value));
  }
  for (const [key, value] of Object.entries(theme.typography.fontWeight)) {
    vars[`--font-weight-${key}`] = String(value);
  }
  for (const [key, value] of Object.entries(theme.typography.lineHeight)) {
    vars[`--line-height-${key}`] = String(value);
  }
  for (const [key, value] of Object.entries(theme.typography.letterSpacing)) {
    vars[`--letter-spacing-${key}`] = `${value}px`;
  }
  for (const [key, value] of Object.entries(theme.transitions)) {
    vars[`--transition-${key}`] = `${value}ms`;
  }

  for (const [key, value] of Object.entries(theme.roles)) {
    vars[`--${kebab(key)}`] = value;
  }

  const sh = theme.shape;
  Object.assign(vars, {
    '--radius-control': `${sh.radiusControl}px`,
    '--radius-card': `${sh.radiusCard}px`,
    '--radius-chip': `${sh.radiusChip}px`,
    '--radius-modal': `${sh.radiusModal}px`,
    '--border-width': `${sh.borderWidth}px`,
    '--border-width-strong': `${sh.borderWidthStrong}px`,
    '--control-h-sm': `${sh.controlHeightSm}px`,
    '--control-h-md': `${sh.controlHeightMd}px`,
    '--control-h-lg': `${sh.controlHeightLg}px`,
    '--control-px': `${sh.controlPaddingX}px`,
    '--card-padding': `${sh.cardPadding}px`,
  });

  const f = theme.fonts;
  Object.assign(vars, {
    '--font-body': f.body,
    '--font-heading': f.heading,
    '--font-mono': f.mono,
    '--heading-weight': String(f.headingWeight),
    '--heading-tracking': `${f.headingTracking}em`,
    '--heading-case': f.headingCase,
    '--heading-size-adjust': f.headingSizeAdjust,
    '--body-size-adjust': f.bodySizeAdjust,
    '--font-scale': String(f.scale),
    '--shadow-card': theme.elevation.card,
    '--shadow-overlay': theme.elevation.overlay,
    '--glass-blur': `${theme.elevation.glassBlur}px`,
  });

  return vars;
}

const HEADING_WEIGHTS = new Set(['semibold', 'bold', 'extrabold', 'black']);

/**
 * Native font names (iOS faces like 'HelveticaNeue-Bold') aren't web fonts.
 * Map them to the theme's CSS stacks (heading stack for the heavy weights).
 * Orbitron ships per-weight @font-face rules, so its names pass through.
 */
function webFontFamily(theme: Theme, key: string, value: string): string {
  if (key === 'mono') return theme.fonts.mono;
  if (/^Orbitron-/.test(value)) return value;
  return HEADING_WEIGHTS.has(key) ? theme.fonts.heading : theme.fonts.body;
}

/** Google Fonts stylesheet URL for a theme, or null when it needs none. */
export function googleFontsUrl(theme: Theme): string | null {
  if (!theme.fonts.googleFonts.length) return null;
  const families = theme.fonts.googleFonts
    .map((f) => `family=${f.replace(/ /g, '+')}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/**
 * Apply a theme's CSS variables to a target element (defaults to `:root`).
 * Web-only side effect; kept out of the shared, RN-safe `ThemeProvider`.
 */
export function applyThemeCssVars(
  theme: Theme,
  target: HTMLElement = document.documentElement
): void {
  const vars = themeToCssVars(theme);
  for (const [name, value] of Object.entries(vars)) {
    target.style.setProperty(name, value);
  }
  target.style.colorScheme = theme.meta.mode;
  target.dataset.themeMode = theme.meta.mode;
  target.dataset.theme = theme.meta.id;

  const url = googleFontsUrl(theme);
  const id = 'theme-google-fonts';
  const existing = document.getElementById(id) as HTMLLinkElement | null;
  if (!url) {
    existing?.remove();
  } else if (existing?.href !== url) {
    const link = existing ?? document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = url;
    if (!existing) document.head.appendChild(link);
  }
}
