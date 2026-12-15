/** Small colour helpers for deriving companion roles from one picked colour. */

const parseHex = (hex: string): [number, number, number] | null => {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb: number[]) =>
  `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;

export const luminance = (hex: string): number => {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Mix `hex` toward white (amount > 0) or black (amount < 0). */
export const shade = (hex: string, amount: number): string => {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const target = amount > 0 ? 255 : 0;
  return toHex(rgb.map((v) => v + (target - v) * Math.abs(amount)));
};

export const withAlpha = (hex: string, alpha: number): string => {
  const rgb = parseHex(hex);
  return rgb ? `rgba(${rgb.join(', ')}, ${alpha})` : hex;
};

/** Black or white, whichever reads better on `hex`. */
export const readableOn = (hex: string): string =>
  contrastRatio('#ffffff', hex) >= contrastRatio('#111111', hex) ? '#ffffff' : '#111111';

/** Companion roles for a new accent, tuned for a dark or light page. */
export const accentRoles = (accent: string, mode: 'dark' | 'light') => ({
  accent,
  accentHover: shade(accent, mode === 'dark' ? 0.2 : -0.15),
  accentSoft: withAlpha(accent, mode === 'dark' ? 0.16 : 0.12),
  accentText: mode === 'dark' ? shade(accent, 0.25) : shade(accent, -0.2),
  textOnAccent: readableOn(accent),
  focus: accent,
  info: accent,
});

/** The hex value an <input type="color"> can show, or a fallback. */
export const asHex = (value: string, fallback = '#888888'): string =>
  parseHex(value) ? value : fallback;
