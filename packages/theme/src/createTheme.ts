import { colors, spacing, typography, borderRadius, shadows, transitions } from './tokens';
import {
  roles,
  shape,
  fonts,
  elevation,
  meta,
  ColorRoles,
  ShapeTokens,
  FontTokens,
  ElevationTokens,
  ThemeMeta,
} from './roles';

/**
 * The full theme contract. Its shape is derived from the default (purple) token
 * objects, so the defaults are the single source of truth for both values *and*
 * the type a consuming app must satisfy when overriding.
 */
export interface Theme {
  colors: typeof colors;
  spacing: typeof spacing;
  typography: typeof typography;
  borderRadius: typeof borderRadius;
  shadows: typeof shadows;
  transitions: typeof transitions;
  /** What colours are for. Prefer these over the raw palette in new code. */
  roles: ColorRoles;
  shape: ShapeTokens;
  fonts: FontTokens;
  elevation: ElevationTokens;
  meta: ThemeMeta;
}

/** A recursively-optional version of T — what a consumer passes to override. */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/** The locked default theme (deep purple, "futuristic"). */
export const defaultTheme: Theme = {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
  transitions,
  roles,
  shape,
  fonts,
  elevation,
  meta,
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

/**
 * Deep-merge `override` onto `base`. Plain objects merge recursively; everything
 * else (strings, numbers, arrays) is replaced. Inputs are never mutated.
 */
export function deepMerge<T>(base: T, override?: DeepPartial<T>): T {
  if (!override) return base;
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return (override as unknown as T) ?? base;
  }

  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const baseValue = (base as Record<string, unknown>)[key];
    const overrideValue = (override as Record<string, unknown>)[key];
    result[key] =
      isPlainObject(baseValue) && isPlainObject(overrideValue)
        ? deepMerge(baseValue, overrideValue as DeepPartial<typeof baseValue>)
        : overrideValue;
  }
  return result as T;
}

/**
 * Build a complete theme from partial overrides layered on the default purple
 * theme. A second app supplies only the tokens it wants to change:
 *
 * ```ts
 * const ocean = createTheme({ colors: { primary: { 600: '#0369a1' } } });
 * <ThemeProvider theme={ocean}>{app}</ThemeProvider>
 * ```
 */
export function createTheme(overrides?: DeepPartial<Theme>): Theme {
  return deepMerge(defaultTheme, overrides);
}
