import { createTheme, defaultTheme, getPreset, resolveTheme } from '@indy-kitty/theme';
import { applyThemeCssVars, googleFontsUrl, themeToCssVars } from './themeToCssVars';

describe('themeToCssVars', () => {
  const vars = themeToCssVars(defaultTheme);

  it('flattens nested colours into --color-<path> variables', () => {
    expect(vars['--color-primary-600']).toBe(defaultTheme.colors.primary[600]);
    expect(vars['--color-primary-neon']).toBe(defaultTheme.colors.primary.neon);
    expect(vars['--color-text-primary']).toBe(defaultTheme.colors.text.primary);
    expect(vars['--color-accent-energy']).toBe(defaultTheme.colors.accent.energy);
    expect(vars['--color-list-1']).toBe(defaultTheme.colors.list[1]);
  });

  it('maps scalar semantic colours', () => {
    expect(vars['--color-error']).toBe(defaultTheme.colors.error);
    expect(vars['--color-success']).toBe(defaultTheme.colors.success);
  });

  it('emits spacing and radius in px', () => {
    expect(vars['--space-lg']).toBe(`${defaultTheme.spacing.lg}px`);
    expect(vars['--space-2xl']).toBe(`${defaultTheme.spacing['2xl']}px`);
    expect(vars['--radius-md']).toBe(`${defaultTheme.borderRadius.md}px`);
    expect(vars['--radius-full']).toBe(`${defaultTheme.borderRadius.full}px`);
  });

  it('emits typography tokens', () => {
    expect(vars['--font-size-base']).toBe(`${defaultTheme.typography.fontSize.base}px`);
    expect(vars['--font-family-bold']).toBe(defaultTheme.typography.fontFamily.bold);
    expect(vars['--font-weight-bold']).toBe(defaultTheme.typography.fontWeight.bold);
    expect(vars['--line-height-normal']).toBe(String(defaultTheme.typography.lineHeight.normal));
  });

  it('emits transitions in ms', () => {
    expect(vars['--transition-standard']).toBe(`${defaultTheme.transitions.standard}ms`);
  });

  it('emits web shadows from elevation, not the RN shadow objects', () => {
    const shadowVars = Object.keys(vars).filter((k) => k.startsWith('--shadow'));
    expect(shadowVars.sort()).toEqual(['--shadow-card', '--shadow-overlay']);
  });

  it('emits role, shape and font tokens under short names', () => {
    expect(vars['--accent']).toBe(defaultTheme.roles.accent);
    expect(vars['--text-on-accent']).toBe(defaultTheme.roles.textOnAccent);
    expect(vars['--surface-raised']).toBe(defaultTheme.roles.surfaceRaised);
    expect(vars['--radius-card']).toBe(`${defaultTheme.shape.radiusCard}px`);
    expect(vars['--border-width']).toBe('1px');
    expect(vars['--font-heading']).toBe(defaultTheme.fonts.heading);
    expect(vars['--heading-tracking']).toBe(`${defaultTheme.fonts.headingTracking}em`);
  });

  it('maps native iOS font names to the CSS stacks', () => {
    const t = resolveTheme('graphite', {
      fonts: { body: "'Inter', sans-serif", heading: "'Fraunces', serif" },
      typography: { fontFamily: { regular: 'HelveticaNeue', bold: 'HelveticaNeue-Bold' } },
    });
    const v = themeToCssVars(t);
    expect(v['--font-family-regular']).toBe(t.fonts.body);
    expect(v['--font-family-bold']).toBe(t.fonts.heading);
  });

  it('builds a Google Fonts URL only when the theme asks for fonts', () => {
    expect(googleFontsUrl(defaultTheme)).toBeNull();
    expect(googleFontsUrl(getPreset('daylight').theme)).toBeNull();
    expect(googleFontsUrl(getPreset('sage').theme)).toBeNull();
  });

  it('applies vars, colour scheme and mode to the target', () => {
    const el = document.createElement('div');
    const sage = resolveTheme('sage', { fonts: { googleFonts: ['Inter:wght@400;700'] } });
    applyThemeCssVars(sage, el);
    expect(el.style.getPropertyValue('--bg')).toBe(sage.roles.bg);
    expect(el.dataset.themeMode).toBe('light');
    expect(document.getElementById('theme-google-fonts')).not.toBeNull();
    applyThemeCssVars(defaultTheme, el);
    expect(document.getElementById('theme-google-fonts')).toBeNull();
  });

  it('reflects createTheme overrides so the web app can re-theme', () => {
    const ocean = createTheme({ colors: { primary: { 600: '#0369a1' } } });
    expect(themeToCssVars(ocean)['--color-primary-600']).toBe('#0369a1');
  });
});
