import { shouldClaimHorizontalSwipe, resolveSwipe } from '../homeSwipe';

describe('shouldClaimHorizontalSwipe', () => {
  it('claims a decisively horizontal drag', () => {
    expect(shouldClaimHorizontalSwipe(60, 5)).toBe(true);
    expect(shouldClaimHorizontalSwipe(-60, 5)).toBe(true);
  });

  it('ignores a diagonal thumb-drag', () => {
    // dx only slightly larger than dy — the natural thumb angle that used to
    // hijack the screen. Should fall through to the ScrollView.
    expect(shouldClaimHorizontalSwipe(40, 30)).toBe(false);
  });

  it('ignores near-vertical gestures', () => {
    expect(shouldClaimHorizontalSwipe(10, 80)).toBe(false);
  });

  it('ignores small horizontal jitter below the distance threshold', () => {
    expect(shouldClaimHorizontalSwipe(20, 1)).toBe(false);
  });
});

describe('resolveSwipe', () => {
  it('changes to previous day on a firm rightward drag', () => {
    expect(resolveSwipe(120, 0)).toBe('prev');
  });

  it('changes to next day on a firm leftward drag', () => {
    expect(resolveSwipe(-120, 0)).toBe('next');
  });

  it('changes day on a short but fast flick', () => {
    expect(resolveSwipe(50, 0.5)).toBe('prev');
    expect(resolveSwipe(-50, -0.5)).toBe('next');
  });

  it('does nothing for a small, slow drag', () => {
    expect(resolveSwipe(30, 0.1)).toBeNull();
  });
});
