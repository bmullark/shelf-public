export interface BubbleOffset {
  /** Pixels left of the FAB centre (negative = left). */
  x: number;
  /** Pixels above the FAB centre (negative = up). */
  y: number;
}

/**
 * Offsets for `count` bubbles spread evenly on a quarter circle round a
 * bottom-right FAB, from due left (180°) to straight up (90°).
 */
export function bubbleOffsets(count: number, radius: number, fromDeg = 180, toDeg = 90): BubbleOffset[] {
  if (count <= 0) return [];
  const step = count === 1 ? 0 : (toDeg - fromDeg) / (count - 1);
  return Array.from({ length: count }, (_, i) => {
    const rad = ((fromDeg + step * i) * Math.PI) / 180;
    return { x: Math.round(Math.cos(rad) * radius), y: -Math.round(Math.sin(rad) * radius) };
  });
}
