/** The device's IANA timezone, used for quiet hours and "today" on nudges. */
export const deviceTimezone = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};
