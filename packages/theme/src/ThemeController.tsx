import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DeepPartial, Theme } from './createTheme';
import { DEFAULT_THEME_ID, getPreset, resolveTheme, themePresets, ThemePreset } from './presets';
import { ThemeProvider } from './ThemeProvider';

/** Where the choice is remembered: localStorage on web, AsyncStorage on mobile. */
export interface ThemeStorage {
  get(key: string): string | null | Promise<string | null>;
  set(key: string, value: string): void | Promise<void>;
  remove(key: string): void | Promise<void>;
}

export interface ThemeSelection {
  presetId: string;
  /** Experimental tweaks on top of the preset (theme lab, shared links) */
  overrides?: DeepPartial<Theme>;
}

interface ThemeControllerValue extends ThemeSelection {
  theme: Theme;
  presets: ThemePreset[];
  setPreset(id: string): void;
  setOverrides(overrides: DeepPartial<Theme> | undefined): void;
  reset(): void;
}

export const THEME_STORAGE_KEY = 'shelf.theme';

const ControllerContext = createContext<ThemeControllerValue | undefined>(undefined);

export function parseSelection(raw: string | null | undefined): ThemeSelection | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ThemeSelection>;
    if (typeof parsed.presetId !== 'string') return null;
    return { presetId: getPreset(parsed.presetId).id, overrides: parsed.overrides };
  } catch {
    return null;
  }
}

interface ThemeControllerProps {
  children: ReactNode;
  storage?: ThemeStorage;
  /** Wins over storage, e.g. from a `?theme=` link */
  initial?: ThemeSelection | null;
  /** Called with the resolved theme whenever it changes (web writes CSS vars) */
  onThemeChange?: (theme: Theme) => void;
  /** Last-step platform tweak, e.g. `androidFontFallback` on Android */
  adapt?: (theme: Theme) => Theme;
}

/**
 * Holds the active preset + overrides, persists them, and provides the
 * resolved theme to `useTheme()`. Wrap the app in this instead of a bare
 * `ThemeProvider` when the user can switch themes.
 */
export const ThemeController: React.FC<ThemeControllerProps> = ({
  children,
  storage,
  initial,
  onThemeChange,
  adapt,
}) => {
  const [selection, setSelection] = useState<ThemeSelection>(
    initial ?? { presetId: DEFAULT_THEME_ID },
  );
  const [loaded, setLoaded] = useState(!storage || !!initial);

  useEffect(() => {
    if (!storage || initial) return;
    let cancelled = false;
    Promise.resolve(storage.get(THEME_STORAGE_KEY))
      .then((raw) => {
        const saved = parseSelection(raw);
        if (!cancelled && saved) setSelection(saved);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [storage, initial]);

  useEffect(() => {
    if (!storage || !loaded) return;
    Promise.resolve(storage.set(THEME_STORAGE_KEY, JSON.stringify(selection))).catch(() => undefined);
  }, [storage, loaded, selection]);

  const theme = useMemo(() => {
    const resolved = resolveTheme(selection.presetId, selection.overrides);
    return adapt ? adapt(resolved) : resolved;
  }, [selection, adapt]);

  useEffect(() => {
    onThemeChange?.(theme);
  }, [theme, onThemeChange]);

  const setPreset = useCallback((id: string) => setSelection({ presetId: getPreset(id).id }), []);
  const setOverrides = useCallback(
    (overrides: DeepPartial<Theme> | undefined) => setSelection((s) => ({ ...s, overrides })),
    [],
  );
  const reset = useCallback(() => setSelection({ presetId: DEFAULT_THEME_ID }), []);

  const value = useMemo<ThemeControllerValue>(
    () => ({ ...selection, theme, presets: themePresets, setPreset, setOverrides, reset }),
    [selection, theme, setPreset, setOverrides, reset],
  );

  return (
    <ControllerContext.Provider value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ControllerContext.Provider>
  );
};

/** Read and change the active theme. Throws outside a ThemeController. */
export function useThemeController(): ThemeControllerValue {
  const ctx = useContext(ControllerContext);
  if (!ctx) throw new Error('useThemeController must be used inside <ThemeController>');
  return ctx;
}
