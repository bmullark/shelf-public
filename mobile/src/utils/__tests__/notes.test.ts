import {
  canDeleteNote,
  defaultNoteList,
  defaultNoteVisibility,
  listLevelNotes,
  listPeopleCount,
  noteDateLabel,
  noteVisibilityApplies,
  sharedNoteAudience,
  type List,
  type Note,
} from '@indy-kitty/shared';

const party = { name: 'Garden party', owner: { _id: 'me', name: 'Me' }, members: ['me', 'a', 'b'], admins: ['me'] } as unknown as List;
const coachCopy = { ...party, name: 'Strength', assignment: { trainerClient: 'tc1' } } as unknown as List;
const note = (author: string, visibility: Note['visibility'], task: string | null = null) =>
  ({ _id: `${author}-${visibility}`, author: { _id: author, name: author }, visibility, task } as Note);

describe('notes', () => {
  it('start private, except on a coach’s programme copy', () => {
    expect(defaultNoteVisibility(party)).toBe('private');
    expect(defaultNoteVisibility(undefined)).toBe('private');
    expect(defaultNoteVisibility(coachCopy)).toBe('shared');
  });

  it('only offer "Only me / everyone" on a list other people are on, or a coach copy', () => {
    const mine = { ...party, members: ['me'] } as unknown as List;
    expect(noteVisibilityApplies(party)).toBe(true);
    expect(noteVisibilityApplies(mine)).toBe(false);
    expect(noteVisibilityApplies({ ...mine, assignment: { trainerClient: 'tc1' } } as unknown as List)).toBe(true);
    expect(noteVisibilityApplies(null)).toBe(false);
  });

  it('name who a shared note reaches, counting the owner once', () => {
    expect(listPeopleCount(party)).toBe(3);
    expect(sharedNoteAudience(party)).toBe('Everyone on Garden party (3)');
    expect(sharedNoteAudience(coachCopy)).toBe('You and your coach');
    expect(sharedNoteAudience(null)).toBe('Everyone on the list');
  });

  it('can be deleted by the author, or by list admins when shared', () => {
    expect(canDeleteNote(note('a', 'private'), party, 'a')).toBe(true);
    expect(canDeleteNote(note('a', 'shared'), party, 'me')).toBe(true);
    expect(canDeleteNote(note('a', 'private'), party, 'me')).toBe(false);
    expect(canDeleteNote(note('a', 'shared'), party, 'b')).toBe(false);
    expect(canDeleteNote(note('a', 'shared'), party, null)).toBe(false);
  });

  it('default to the To Do list, not the default shopping list', () => {
    const lists = [{ _id: 'msg', isDefault: true, type: 'shopping' }, { _id: 'todo', isDefault: true, type: 'standard' }] as List[];
    expect(defaultNoteList(lists)?._id).toBe('todo');
    expect(defaultNoteList([])).toBeNull();
  });

  it('keeps a list’s own notes apart from item notes', () => {
    expect(listLevelNotes([note('a', 'shared'), note('a', 'shared', 't1')])).toHaveLength(1);
  });

  it('date themselves briefly', () => {
    const now = new Date(2026, 11, 10, 18, 0);
    expect(noteDateLabel(new Date(2026, 11, 10, 9, 5).toISOString(), now)).toBe('09:05');
    expect(noteDateLabel(new Date(2026, 11, 9, 23, 0).toISOString(), now)).toBe('Yesterday');
    expect(noteDateLabel(new Date(2026, 11, 3).toISOString(), now)).toBe('3 Dec');
    expect(noteDateLabel(new Date(2025, 0, 3).toISOString(), now)).toBe('3 Jan 2025');
  });
});
