import {
  normalizeEmail,
  normalizePhone,
  partitionDiscovered,
  type LocalContact,
} from '../contactDiscovery';
import type { DiscoveredContactMatch } from '@indy-kitty/shared';

// expo-crypto is a native module; the pure helpers under test don't touch it, but
// the import graph does, so stub it out.
jest.mock('expo-crypto', () => ({
  digestStringAsync: jest.fn(async (_algo: string, value: string) => `hash(${value})`),
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
}));

const contact = (over: Partial<LocalContact> & { id: string }): LocalContact => ({
  name: 'Someone',
  emails: [],
  phones: [],
  ...over,
});

describe('contactDiscovery normalisation', () => {
  it('normalizeEmail lowercases + trims, tolerates nullish', () => {
    expect(normalizeEmail('  Alex@Example.COM ')).toBe('alex@example.com');
    expect(normalizeEmail(null)).toBe('');
    expect(normalizeEmail(undefined)).toBe('');
  });

  it('normalizePhone keeps the last 9 digits and reconciles prefixes', () => {
    expect(normalizePhone('+31 6 12345678')).toBe('612345678');
    expect(normalizePhone('06 12345678')).toBe('612345678');
    expect(normalizePhone('12345')).toBe('');
    expect(normalizePhone(null)).toBe('');
  });
});

describe('partitionDiscovered', () => {
  const contacts: LocalContact[] = [
    contact({ id: 'a', name: 'On Shelf', emails: ['a@x.com'] }),
    contact({ id: 'b', name: 'Already Contact', phones: ['0612345678'] }),
    contact({ id: 'c', name: 'Not On Shelf', emails: ['c@x.com'] }),
  ];
  const hashesByContactId = {
    a: ['hash-a-email'],
    b: ['hash-b-phone'],
    c: ['hash-c-email'],
  };
  const matches: DiscoveredContactMatch[] = [
    { hash: 'hash-a-email', user: { _id: 'u1', name: 'Alex', email: 'a@x.com' } },
    { hash: 'hash-b-phone', user: { _id: 'u2', name: 'Bea', email: 'b@x.com' } },
  ];

  it('splits contacts into on-Shelf and not-on-Shelf, flagging existing contacts', () => {
    const { onShelf, notOnShelf } = partitionDiscovered(
      contacts,
      hashesByContactId,
      matches,
      new Set(['u2']),
    );

    expect(onShelf.map((o) => o.user._id)).toEqual(['u1', 'u2']);
    expect(onShelf.find((o) => o.user._id === 'u1')?.alreadyContact).toBe(false);
    expect(onShelf.find((o) => o.user._id === 'u2')?.alreadyContact).toBe(true);
    expect(notOnShelf.map((c) => c.id)).toEqual(['c']);
  });

  it('dedupes a user saved under multiple contacts', () => {
    const dupes: LocalContact[] = [
      contact({ id: 'a', emails: ['a@x.com'] }),
      contact({ id: 'a2', phones: ['0612345678'] }),
    ];
    const hashMap = { a: ['h1'], a2: ['h2'] };
    const dupMatches: DiscoveredContactMatch[] = [
      { hash: 'h1', user: { _id: 'same', name: 'Dup', email: 'a@x.com' } },
      { hash: 'h2', user: { _id: 'same', name: 'Dup', email: 'a@x.com' } },
    ];
    const { onShelf } = partitionDiscovered(dupes, hashMap, dupMatches, new Set());
    expect(onShelf).toHaveLength(1);
  });
});
