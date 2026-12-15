import type { List } from '@indy-kitty/shared';
import { isFirstRun } from '../firstRun';

const list = (isDefault: boolean) => ({ _id: Math.random().toString(), isDefault }) as List;

describe('isFirstRun', () => {
  it('is true with only the signup lists and nothing planned', () => {
    expect(isFirstRun([list(true), list(true)], 0)).toBe(true);
    expect(isFirstRun([], 0)).toBe(true);
  });

  it('ends once the user plans something or has another list (own, shared or a coach programme)', () => {
    expect(isFirstRun([list(true)], 1)).toBe(false);
    expect(isFirstRun([list(true), list(false)], 0)).toBe(false);
  });
});
