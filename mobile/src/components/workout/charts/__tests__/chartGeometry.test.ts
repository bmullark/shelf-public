import { linePath, nearestIndex, plotPoints } from '../chartGeometry';

describe('chartGeometry', () => {
  it('maps the min to the bottom and the max to the top', () => {
    const pts = plotPoints([10, 20], 100, 50, 0);
    expect(pts).toEqual([
      { index: 0, x: 0, y: 50 },
      { index: 1, x: 100, y: 0 },
    ]);
  });

  it('centres a flat series and skips nulls', () => {
    const pts = plotPoints([5, null, 5], 100, 50, 0);
    expect(pts.map((p) => p.index)).toEqual([0, 2]);
    expect(pts[0].y).toBe(25);
    expect(plotPoints([null], 100, 50)).toEqual([]);
  });

  it('breaks the line at gaps', () => {
    const path = linePath(plotPoints([1, 2, null, 3], 90, 30, 0));
    expect(path.match(/M/g)).toHaveLength(2);
  });

  it('finds the nearest index to a tap', () => {
    expect(nearestIndex(5, 100, 0, 0)).toBe(0);
    expect(nearestIndex(5, 100, 60, 0)).toBe(2);
    expect(nearestIndex(5, 100, 999, 0)).toBe(4);
    expect(nearestIndex(1, 100, 50)).toBe(0);
  });
});
