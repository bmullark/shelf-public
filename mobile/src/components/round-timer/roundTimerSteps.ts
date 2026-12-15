/** Step size for the duration steppers: fine for short intervals, coarse for long rounds. */
export const durationStep = (seconds: number, direction: 1 | -1): number => {
  const probe = direction === 1 ? seconds : seconds - 1;
  if (probe < 60) return 5;
  if (probe < 5 * 60) return 15;
  return 30;
};

export const stepDuration = (seconds: number, direction: 1 | -1, min: number, max: number): number =>
  Math.min(max, Math.max(min, seconds + direction * durationStep(seconds, direction)));
