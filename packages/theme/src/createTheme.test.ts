import { createTheme, deepMerge, defaultTheme } from './createTheme';

describe('createTheme', () => {
  it('returns the default purple theme when given no overrides', () => {
    const theme = createTheme();
    expect(theme.colors.primary[600]).toBe('#7c3aed');
    expect(theme.spacing.lg).toBe(defaultTheme.spacing.lg);
  });

  it('deep-merges a partial colour override without dropping siblings', () => {
    const theme = createTheme({ colors: { primary: { 600: '#0369a1' } } });

    // overridden value applied
    expect(theme.colors.primary[600]).toBe('#0369a1');
    // sibling shades in the same group are preserved
    expect(theme.colors.primary[500]).toBe(defaultTheme.colors.primary[500]);
    // unrelated colour groups are preserved
    expect(theme.colors.error).toBe(defaultTheme.colors.error);
    // unrelated token categories are preserved
    expect(theme.spacing).toEqual(defaultTheme.spacing);
    expect(theme.typography.fontFamily.regular).toBe('Orbitron-Regular');
  });

  it('preserves nested object tokens (shadows) when overriding elsewhere', () => {
    const theme = createTheme({ colors: { primary: { 600: '#000001' } } });
    expect(theme.shadows.md).toEqual(defaultTheme.shadows.md);
  });

  it('does not mutate the default theme', () => {
    const before = defaultTheme.colors.primary[600];
    createTheme({ colors: { primary: { 600: '#abcdef' } } });
    expect(defaultTheme.colors.primary[600]).toBe(before);
  });
});

describe('deepMerge', () => {
  it('replaces primitives and merges nested plain objects', () => {
    const base = { a: 1, nested: { x: 1, y: 2 } };
    const merged = deepMerge(base, { nested: { y: 9 } });
    expect(merged).toEqual({ a: 1, nested: { x: 1, y: 9 } });
  });

  it('returns the base untouched when override is undefined', () => {
    const base = { a: 1 };
    expect(deepMerge(base, undefined)).toEqual(base);
  });
});
