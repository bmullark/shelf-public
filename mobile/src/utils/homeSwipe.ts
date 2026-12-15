/**
 * Pure gesture helpers for the Home screen's day-swipe navigation.
 *
 * The Today screen wraps a vertical ScrollView in a horizontal PanResponder for
 * changing day. To keep vertical scrolling smooth, the pan responder must only
 * claim gestures that are *clearly* horizontal — a natural diagonal thumb-drag
 * should scroll, not wiggle the screen. These helpers isolate that decision so
 * it can be unit-tested independently of the responder.
 */

/**
 * Whether the horizontal PanResponder should claim a move gesture. True only for
 * a decisively horizontal drag, so diagonal/near-vertical gestures fall through
 * to the ScrollView.
 */
export function shouldClaimHorizontalSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > Math.abs(dy) * 1.75 && Math.abs(dx) > 24;
}

/**
 * Resolve a released horizontal gesture into a day change. Triggers on a firm
 * drag or a quick flick, so a clear swipe reliably changes day without needing a
 * long, perfectly-straight drag. `dx` is total horizontal travel, `vx` release
 * velocity (both in the PanResponder gesture-state convention: positive = right).
 *
 * Right = previous day, left = next day (matches the calendar reading order used
 * on Home).
 */
export function resolveSwipe(dx: number, vx: number): 'prev' | 'next' | null {
  const firmDrag = Math.abs(dx) > 90;
  const flick = Math.abs(vx) > 0.3 && Math.abs(dx) > 40;
  if (!firmDrag && !flick) return null;
  return dx > 0 ? 'prev' : 'next';
}
