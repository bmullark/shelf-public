const crypto = require('crypto');
const {
  normalizeEmail,
  normalizePhone,
  hashValue,
  hashEmail,
  hashPhone,
} = require('./contactHash');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

describe('contactHash', () => {
  describe('normalizeEmail', () => {
    it('lowercases and trims', () => {
      expect(normalizeEmail('  Alex@Example.COM ')).toBe('alex@example.com');
    });
    it('returns empty for non-strings', () => {
      expect(normalizeEmail(undefined)).toBe('');
      expect(normalizeEmail(null)).toBe('');
    });
  });

  describe('normalizePhone', () => {
    it('strips non-digits and keeps the last 9', () => {
      expect(normalizePhone('020-123-4567')).toBe('201234567');
    });
    it('reconciles country/trunk-prefixed forms of the same number', () => {
      // "+31 6 12345678" and national "06 12345678" collapse to the same NSN.
      expect(normalizePhone('+31 6 12345678')).toBe(normalizePhone('06 12345678'));
      expect(normalizePhone('+31 6 12345678')).toBe('612345678');
    });
    it('rejects numbers that are too short', () => {
      expect(normalizePhone('12345')).toBe('');
    });
    it('returns empty for non-strings', () => {
      expect(normalizePhone(undefined)).toBe('');
    });
  });

  describe('hashValue', () => {
    it('is a deterministic sha256 hex digest', () => {
      expect(hashValue('alex@example.com')).toBe(sha256('alex@example.com'));
    });
    it('returns empty for empty input', () => {
      expect(hashValue('')).toBe('');
    });
  });

  describe('hashEmail / hashPhone', () => {
    it('hashes the normalised email', () => {
      expect(hashEmail('  Alex@Example.COM ')).toBe(sha256('alex@example.com'));
    });
    it('hashes the normalised phone', () => {
      expect(hashPhone('020-123-4567')).toBe(sha256('201234567'));
    });
    it('returns empty when the identifier is missing', () => {
      expect(hashEmail('')).toBe('');
      expect(hashPhone('12345')).toBe('');
    });
  });
});
