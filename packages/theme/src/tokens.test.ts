import { getListColor, getStateColor, getStateTextColor, colors } from './tokens';

describe('getListColor', () => {
  it('returns the colour for a valid 1-5 index', () => {
    expect(getListColor(2)).toBe(colors.list[2]);
    expect(getListColor(5)).toBe(colors.list[5]);
  });

  it('falls back to colour 1 for missing / out-of-range indices', () => {
    expect(getListColor(undefined)).toBe(colors.list[1]);
    expect(getListColor(0)).toBe(colors.list[1]);
    expect(getListColor(99)).toBe(colors.list[1]);
  });
});

describe('state colour helpers', () => {
  it('maps task states to their fill colours', () => {
    expect(getStateColor('todo')).toBe(colors.state.todo);
    expect(getStateColor('in_progress')).toBe(colors.state.inProgress);
    expect(getStateColor('done')).toBe(colors.state.done);
  });

  it('maps task states to their dark text colours', () => {
    expect(getStateTextColor('todo')).toBe(colors.state.todoDark);
    expect(getStateTextColor('in_progress')).toBe(colors.state.inProgressDark);
    expect(getStateTextColor('done')).toBe(colors.state.doneDark);
  });
});
