const crypto = require('crypto');

// Contact discovery hashes identifiers so raw phone-book PII never has to be
// stored — only opaque digests are compared. The mobile client must normalise +
// hash exactly the same way (see mobile/src/utils/contactDiscovery.ts), or
// matches will silently fail.

// Lowercased + trimmed. Email is the reliable key (already unique + normalised
// on the User model).
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

// Digits only, reduced to the last 9 (the "national significant number" for most
// countries). Best-effort: dropping the leading digits lets the two most common
// ways of storing the same line reconcile — e.g. "+31 6 12345678" and
// "06 12345678" both collapse to "612345678". Not foolproof across every dialing
// plan, so email stays the reliable key.
const normalizePhone = (phone) => {
  if (typeof phone !== 'string') return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return ''; // too short to be a real number
  return digits.slice(-9);
};

const hashValue = (value) => {
  if (!value) return '';
  return crypto.createHash('sha256').update(value).digest('hex');
};

const hashEmail = (email) => {
  const normalized = normalizeEmail(email);
  return normalized ? hashValue(normalized) : '';
};

const hashPhone = (phone) => {
  const normalized = normalizePhone(phone);
  return normalized ? hashValue(normalized) : '';
};

module.exports = {
  normalizeEmail,
  normalizePhone,
  hashValue,
  hashEmail,
  hashPhone,
};
