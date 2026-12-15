import * as Crypto from 'expo-crypto';
import type { DiscoveredContactMatch } from '@indy-kitty/shared';

// Mirrors backend/src/utils/contactHash.js exactly — normalisation MUST match on
// both sides or hashes won't line up. Emails are the reliable key; phone matching
// is best-effort (last 9 digits ≈ national significant number).

export interface LocalContact {
  id: string;
  name: string;
  emails: string[];
  phones: string[];
}

export interface DiscoveredUser {
  _id: string;
  name: string;
  email: string;
  image_url?: string;
}

export interface OnShelfContact {
  contact: LocalContact;
  user: DiscoveredUser;
  /** Already in the caller's contacts — show "Added" rather than "Add". */
  alreadyContact: boolean;
}

export const normalizeEmail = (email?: string | null): string =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

export const normalizePhone = (phone?: string | null): string => {
  if (typeof phone !== 'string') return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return '';
  return digits.slice(-9);
};

export const sha256Hex = (value: string): Promise<string> =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, value);

export interface BuiltHashes {
  emailHashes: string[];
  phoneHashes: string[];
  /** contact id → every hash derived from that contact, for mapping matches back. */
  hashesByContactId: Record<string, string[]>;
}

/** Normalise + hash every email/phone on the given contacts. */
export const buildContactHashes = async (contacts: LocalContact[]): Promise<BuiltHashes> => {
  const emailHashes = new Set<string>();
  const phoneHashes = new Set<string>();
  const hashesByContactId: Record<string, string[]> = {};

  for (const contact of contacts) {
    const normalizedEmails = [...new Set(contact.emails.map(normalizeEmail).filter(Boolean))];
    const normalizedPhones = [...new Set(contact.phones.map(normalizePhone).filter(Boolean))];
    if (normalizedEmails.length === 0 && normalizedPhones.length === 0) continue;

    const contactHashes: string[] = [];
    for (const email of normalizedEmails) {
      const hash = await sha256Hex(email);
      emailHashes.add(hash);
      contactHashes.push(hash);
    }
    for (const phone of normalizedPhones) {
      const hash = await sha256Hex(phone);
      phoneHashes.add(hash);
      contactHashes.push(hash);
    }
    hashesByContactId[contact.id] = contactHashes;
  }

  return {
    emailHashes: [...emailHashes],
    phoneHashes: [...phoneHashes],
    hashesByContactId,
  };
};

/**
 * Split local contacts into those already on Shelf (matched to a user) and those
 * who aren't, given the server's hash→user matches. Pure + synchronous so it's
 * unit-testable without the native crypto module.
 */
export const partitionDiscovered = (
  contacts: LocalContact[],
  hashesByContactId: Record<string, string[]>,
  matches: DiscoveredContactMatch[],
  existingContactUserIds: Set<string>,
): { onShelf: OnShelfContact[]; notOnShelf: LocalContact[] } => {
  const userByHash = new Map<string, DiscoveredUser>();
  matches.forEach((m) => userByHash.set(m.hash, m.user));

  const onShelf: OnShelfContact[] = [];
  const notOnShelf: LocalContact[] = [];
  const seenUserIds = new Set<string>();

  for (const contact of contacts) {
    const hashes = hashesByContactId[contact.id] || [];
    const matchedHash = hashes.find((h) => userByHash.has(h));
    const user = matchedHash ? userByHash.get(matchedHash) : undefined;

    if (user) {
      // One entry per user — a person saved under two numbers shouldn't appear twice.
      if (seenUserIds.has(user._id)) continue;
      seenUserIds.add(user._id);
      onShelf.push({ contact, user, alreadyContact: existingContactUserIds.has(user._id) });
    } else {
      notOnShelf.push(contact);
    }
  }

  return { onShelf, notOnShelf };
};
