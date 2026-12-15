import { bubbleOffsets } from '../fabBubbleLayout';

describe('bubbleOffsets', () => {
  it('spreads bubbles from due left to straight up', () => {
    const offsets = bubbleOffsets(4, 150);
    expect(offsets[0]).toEqual({ x: -150, y: -0 });
    expect(offsets[3]).toEqual({ x: 0, y: -150 });
    expect(offsets[1]).toEqual({ x: -130, y: -75 });
  });

  it('keeps every bubble on the circle', () => {
    for (const { x, y } of bubbleOffsets(5, 120)) {
      expect(Math.hypot(x, y)).toBeCloseTo(120, -1);
    }
  });

  it('handles one or no bubbles', () => {
    expect(bubbleOffsets(1, 100)).toEqual([{ x: -100, y: -0 }]);
    expect(bubbleOffsets(0, 100)).toEqual([]);
  });
});
