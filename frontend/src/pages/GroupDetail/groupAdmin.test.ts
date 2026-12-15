import type { Group } from '@indy-kitty/shared';
import { canManage, GROUP_TYPE_OPTIONS, ownerOf, toggledAdmins } from './groupAdmin';

const group = { _id: 'g', owner: { _id: 'claire' }, admins: [{ _id: 'claire' }, 'mark'], users: [] } as unknown as Group;

describe('group admin helpers', () => {
  it('finds the owner whether populated or not', () => {
    expect(ownerOf(group)).toBe('claire');
    expect(ownerOf({ ...group, owner: 'mark' } as Group)).toBe('mark');
  });

  it('promotes and demotes, never the owner', () => {
    expect(toggledAdmins(group, 'mia')).toEqual(['claire', 'mark', 'mia']);
    expect(toggledAdmins(group, 'mark')).toEqual(['claire']);
    expect(toggledAdmins(group, 'claire')).toEqual(['claire', 'mark']);
  });

  it('lets admins manage everyone but the owner', () => {
    expect(canManage(group, 'mark', 'mia')).toBe(true);
    expect(canManage(group, 'mark', 'claire')).toBe(false);
    expect(canManage(group, 'mia', 'finn')).toBe(false);
  });

  it('offers every group type, family included', () => {
    expect(GROUP_TYPE_OPTIONS.map((o) => o.value)).toEqual(['household', 'family', 'friends', 'organisation']);
  });
});
