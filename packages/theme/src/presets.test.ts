import { defaultTheme } from './createTheme';
import { androidFontFallback, DEFAULT_THEME_ID, getPreset, resolveTheme, scaleSpacing, themePresets } from './presets';

const hex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);
const lum = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('theme presets', () => {
  it('have unique ids; Shelf is the base theme and Violet the default look', () => {
    const ids = themePresets.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(getPreset('shelf').theme).toBe(defaultTheme);
    expect(DEFAULT_THEME_ID).toBe('violet');
  });

  it('fall back to the default for unknown ids', () => {
    expect(getPreset('nope').id).toBe(DEFAULT_THEME_ID);
    expect(getPreset(undefined).id).toBe(DEFAULT_THEME_ID);
  });

  it.each(themePresets.map((p) => [p.id, p] as const))(
    '%s keeps body text readable (WCAG AA) on its page and cards',
    (_id, preset) => {
      const r = preset.theme.roles;
      for (const bg of [r.bg, r.surface, r.surfaceRaised].filter(hex)) {
        expect(contrast(r.text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(r.textMuted, bg)).toBeGreaterThanOrEqual(4.5);
      }
      if (hex(r.accent)) expect(contrast(r.textOnAccent, r.accent)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('derive the older palette from roles so unmigrated screens follow the theme', () => {
    const t = getPreset('daylight').theme;
    expect(t.colors.text.primary).toBe(t.roles.text);
    expect(t.colors.background.primary).toBe(t.roles.bg);
    expect(t.colors.primary[600]).toBe(t.roles.accent);
  });

  it('resolveTheme layers overrides on the chosen preset, not the default', () => {
    const t = resolveTheme('graphite', { shape: { radiusCard: 0 } });
    expect(t.shape.radiusCard).toBe(0);
    expect(t.roles.accent).toBe(getPreset('graphite').theme.roles.accent);
  });

  it('re-derives the old radius scale and palette when overrides change shape or roles', () => {
    const t = resolveTheme('graphite', { shape: { radiusControl: 20 }, roles: { accent: '#ff0000' } });
    expect(t.borderRadius.lg).toBe(20);
    expect(t.colors.primary[600]).toBe('#ff0000');
  });

  it('scaleSpacing multiplies and rounds every step', () => {
    expect(scaleSpacing(2).lg).toBe(32);
    expect(scaleSpacing(0.85).xs).toBe(3);
  });
});

describe('androidFontFallback', () => {
  it('maps iOS font names to Android families and keeps bundled fonts', () => {
    expect(androidFontFallback(defaultTheme).typography.fontFamily.bold).toBe('Orbitron-Bold');
    const platform = androidFontFallback(
      resolveTheme('sage', { typography: { fontFamily: { semibold: 'AvenirNext-DemiBold', regular: 'AvenirNext-Regular', mono: 'Menlo-Regular' } } }),
    );
    expect(platform.typography.fontFamily.semibold).toBe('sans-serif-medium');
    expect(platform.typography.fontFamily.regular).toBe('sans-serif');
    expect(platform.typography.fontFamily.mono).toBe('monospace');
  });
});

describe('preset fonts', () => {
  it('uses Orbitron in every preset for now', () => {
    for (const p of themePresets) {
      expect(p.theme.fonts.heading).toContain("'Orbitron'");
      expect(p.theme.fonts.body).toContain("'Orbitron'");
      expect(p.theme.typography.fontFamily.bold).toBe('Orbitron-Bold');
      expect(p.theme.typography.fontFamily.regular).toBe('Orbitron-Regular');
    }
  });

  it('leaves font sizes alone by default', () => {
    expect(defaultTheme.fonts.headingSizeAdjust).toBe('none');
    expect(defaultTheme.fonts.bodySizeAdjust).toBe('none');
  });
});

describe('purple presets', () => {
  it('gives Daylight the Shelf violet accent', () => {
    expect(getPreset('daylight').theme.roles.accent).toBe('#7c3aed');
  });

  it('makes Violet a copy of Graphite with the Shelf accent', () => {
    const graphite = getPreset('graphite').theme;
    const violet = getPreset('violet').theme;
    expect(violet.roles.accent).toBe(defaultTheme.roles.accent);
    expect(violet.roles.bg).toBe(graphite.roles.bg);
    expect(violet.roles.surface).toBe(graphite.roles.surface);
    expect(violet.shape).toEqual(graphite.shape);
  });
});
