import type { TaskType } from '@indy-kitty/shared';
import {
  DEFAULT_FOCUS_MINUTES,
  MAX_FOCUS_MINUTES,
  MIN_FOCUS_MINUTES,
  clampFocusMinutes,
  formatClock,
  isFocusTask,
} from '../focusTimer';

const type = (over: Partial<TaskType>): TaskType => ({
  _id: 't1', name: 'Focus', format: 'checkbox', createdAt: '', updatedAt: '', ...over,
});

describe('focusTimer', () => {
  it('defaults to 20 minutes', () => {
    expect(DEFAULT_FOCUS_MINUTES).toBe(20);
  });

  it('clamps minutes to the allowed range', () => {
    expect(clampFocusMinutes(0)).toBe(MIN_FOCUS_MINUTES);
    expect(clampFocusMinutes(999)).toBe(MAX_FOCUS_MINUTES);
    expect(clampFocusMinutes(25)).toBe(25);
  });

  it('formats seconds as mm:ss', () => {
    expect(formatClock(1200)).toBe('20:00');
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(-3)).toBe('00:00');
  });

  it('detects focus tasks from an id or a populated type', () => {
    const types = [type({ _id: 'f', itemType: 'focus' }), type({ _id: 'w', name: 'Workout' })];
    expect(isFocusTask({ type: 'f' }, types)).toBe(true);
    expect(isFocusTask({ type: 'w' }, types)).toBe(false);
    expect(isFocusTask({ type: types[0] }, [])).toBe(true);
    expect(isFocusTask({}, types)).toBe(false);
  });
});
