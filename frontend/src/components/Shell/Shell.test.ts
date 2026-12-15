import { isCoachClientCopy, type List } from '@indy-kitty/shared';
import { listsByGroup, jumpTargets, PRIMARY_NAV } from './navItems';
import { searchCommands, type Command } from './commandSearch';
import { chordTarget } from './useShortcuts';

const list = (name: string, type: List['type'], extra: Partial<List> = {}) => ({ _id: name, name, type, ...extra }) as List;

describe('listsByGroup', () => {
  it('buckets by group id, populated or not', () => {
    const map = listsByGroup([
      list('A', 'household', { group: 'g1' }),
      list('B', 'shopping', { group: { _id: 'g1' } as List['group'] }),
      list('C', 'standard'),
    ]);
    expect(map.get('g1')?.map((l) => l.name)).toEqual(['A', 'B']);
    expect(map.size).toBe(1);
  });
});

describe('isCoachClientCopy', () => {
  const copy = list('Dana · Sam', 'workout', { owner: 'dana', assignment: { trainerClient: 'tc1' } as List['assignment'] });

  it('keeps a coach’s client copies out of the coach’s own lists, not the client’s', () => {
    expect(isCoachClientCopy(copy, 'dana')).toBe(true);
    expect(isCoachClientCopy(copy, 'sam')).toBe(false);
    expect(isCoachClientCopy(list('Template', 'workout', { owner: 'dana' }), 'dana')).toBe(false);
  });
});

describe('searchCommands', () => {
  const cmds: Command[] = ['Overview', 'Your week', 'House chores', 'Peak District cottage weekend'].map((label) => ({
    id: label,
    label,
    hint: '',
    to: '/',
  }));

  it('ranks prefix, then word prefix, then substring, then fuzzy', () => {
    expect(searchCommands(cmds, 'we').map((c) => c.label)).toEqual(['Your week', 'Peak District cottage weekend']);
    expect(searchCommands(cmds, 'hc').map((c) => c.label)).toEqual(['House chores']);
    expect(searchCommands(cmds, 'zz')).toEqual([]);
  });

  it('keeps order for an empty query and respects the limit', () => {
    expect(searchCommands(cmds, '  ', 2).map((c) => c.label)).toEqual(['Overview', 'Your week']);
  });
});

describe('jump keys', () => {
  const targets = jumpTargets(PRIMARY_NAV);

  it('maps g-chords to pages', () => {
    expect(targets.o).toBe('/overview');
    expect(chordTarget('g', 'w', targets)).toBe('/week');
    expect(chordTarget('x', 'w', targets)).toBeNull();
    expect(chordTarget('g', 'q', targets)).toBeNull();
  });
});
