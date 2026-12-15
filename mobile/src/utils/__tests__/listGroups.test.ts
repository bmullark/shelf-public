import { groupListsByCategory, type List } from '@indy-kitty/shared';

const list = (name: string, type: List['type'], extra: Partial<List> = {}) => ({ _id: name, name, type, ...extra }) as List;

describe('groupListsByCategory', () => {
  it('puts lists under category headings in display order, folding learning into hobbies', () => {
    const groups = groupListsByCategory([
      list('To Do', 'standard'),
      list('Groceries', 'shopping'),
      list('Spanish', 'learning'),
      list('Guitar', 'hobby'),
      list('Kitchen', 'household'),
    ]);
    expect(groups.map((g) => g.label)).toEqual(['Household', 'Shopping', 'Hobbies', 'Other']);
    expect(groups[2].lists.map((l) => l.name)).toEqual(['Spanish', 'Guitar']);
  });

  it('leaves out guest lists, archived lists and empty categories', () => {
    const groups = groupListsByCategory([list('Guests', 'guests'), list('Old', 'project', { archivedAt: '2026-01-01' }), list('Party', 'event')]);
    expect(groups).toEqual([{ type: 'event', label: 'Events', lists: [expect.objectContaining({ name: 'Party' })] }]);
  });
});
