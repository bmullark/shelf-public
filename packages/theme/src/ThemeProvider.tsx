import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { Theme, DeepPartial, defaultTheme, createTheme } from './createTheme';

export type { Theme } from './createTheme';

const ThemeContext = createContext<Theme | undefined>(undefined);

export const useTheme = (): Theme => {
  const context = useContext(ThemeContext);
  // Fall back to the default theme when used outside a provider, so primitives
  // and standalone tests work without ceremony.
  return context ?? defaultTheme;
};

interface ThemeProviderProps {
  children: ReactNode;
  /**
   * Partial overrides layered on the default purple theme (deep-merged), or a
   * full theme built with `createTheme`. Omit for the default palette.
   */
  theme?: DeepPartial<Theme>;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  theme: overrides,
}) => {
  const theme = useMemo(() => createTheme(overrides), [overrides]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};
