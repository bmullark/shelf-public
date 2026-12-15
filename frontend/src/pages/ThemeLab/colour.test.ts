import { accentRoles, asHex, contrastRatio, readableOn, shade, withAlpha } from './colour';

describe('lab colour helpers', () => {
  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  it('shades toward white or black', () => {
    expect(shade('#808080', 1)).toBe('#ffffff');
    expect(shade('#808080', -1)).toBe('#000000');
  });

  it('picks readable text for a fill', () => {
    expect(readableOn('#fde047')).toBe('#111111');
    expect(readableOn('#1d4ed8')).toBe('#ffffff');
  });

  it('derives companion accent roles', () => {
    const r = accentRoles('#2563eb', 'light');
    expect(r.accentSoft).toBe(withAlpha('#2563eb', 0.12));
    expect(r.textOnAccent).toBe('#ffffff');
  });

  it('falls back when a value is not a plain hex', () => {
    expect(asHex('rgba(0,0,0,0.2)')).toBe('#888888');
    expect(asHex('#123456')).toBe('#123456');
  });
});
