// List colour index (1–5, see backend NUM_OF_COLORS) → theme colour.
// Values are CSS variables, so they follow the active theme.
const index = (colorIndex?: number): number =>
  !colorIndex || colorIndex < 1 || colorIndex > 5 ? 1 : colorIndex;

/** The list's identity colour (rails, dots, chip borders) */
export const getListColor = (colorIndex?: number): string => `var(--color-list-${index(colorIndex)})`;

/** A quiet fill tinted with the list colour, for headers and chips */
export const getListTint = (colorIndex?: number, strength = 16): string =>
  `color-mix(in srgb, var(--color-list-${index(colorIndex)}) ${strength}%, var(--surface))`;
