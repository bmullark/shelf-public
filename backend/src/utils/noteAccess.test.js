const { readableNotesFilter, canReadNote, canEditNote, canDeleteNote } = require('./noteAccess');

const list = ({ owner = 'owner', members = ['owner', 'author', 'member'], admins = ['owner'] } = {}) => ({
  owner,
  members,
  admins,
  hasAccess(id) { return this.owner === String(id) || this.members.includes(String(id)); },
  isAdmin(id) { return this.owner === String(id) || this.admins.includes(String(id)); },
});

const note = (visibility) => ({ author: 'author', visibility });

describe('noteAccess', () => {
  describe('canReadNote', () => {
    const cases = [
      ['private', 'author', true],
      ['private', 'member', false],
      ['private', 'owner', false],
      ['private', 'stranger', false],
      ['shared', 'author', true],
      ['shared', 'member', true],
      ['shared', 'owner', true],
      ['shared', 'stranger', false],
    ];
    it.each(cases)('%s note, %s → %s', (visibility, user, expected) => {
      expect(canReadNote(note(visibility), list(), user)).toBe(expected);
    });

    it('takes your own private note away when you leave the list', () => {
      expect(canReadNote(note('private'), list({ members: ['owner'] }), 'author')).toBe(false);
    });

    it('lets a coach read a client’s shared note on the programme copy, not a private one', () => {
      const copy = list({ owner: 'coach', members: ['coach', 'author'], admins: ['coach'] });
      expect(canReadNote(note('shared'), copy, 'coach')).toBe(true);
      expect(canReadNote(note('private'), copy, 'coach')).toBe(false);
    });
  });

  it('lets only the author edit', () => {
    expect(canEditNote(note('shared'), 'author')).toBe(true);
    expect(canEditNote(note('shared'), 'owner')).toBe(false);
  });

  describe('canDeleteNote', () => {
    it('lets the author delete either kind', () => {
      expect(canDeleteNote(note('private'), list(), 'author')).toBe(true);
      expect(canDeleteNote(note('shared'), list(), 'author')).toBe(true);
    });

    it('lets list owners and admins remove shared notes only', () => {
      const l = list({ admins: ['admin'], members: ['owner', 'author', 'admin'] });
      expect(canDeleteNote(note('shared'), l, 'owner')).toBe(true);
      expect(canDeleteNote(note('shared'), l, 'admin')).toBe(true);
      expect(canDeleteNote(note('private'), l, 'owner')).toBe(false);
    });

    it('refuses plain members', () => {
      expect(canDeleteNote(note('shared'), list(), 'member')).toBe(false);
    });
  });

  it('filters to shared notes plus your own', () => {
    expect(readableNotesFilter('me')).toEqual({ $or: [{ visibility: 'shared' }, { author: 'me' }] });
  });
});
