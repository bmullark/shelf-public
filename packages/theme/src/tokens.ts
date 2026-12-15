/**
 * Design Tokens
 * Extracted from existing CSS modules
 * These tokens work on both web and React Native
 */

export const colors = {
  // Primary brand colors - Deep Purple Futuristic
  primary: {
    50: '#f5f3ff',   // lightest purple
    100: '#ede9fe',  // very light purple
    200: '#ddd6fe',  // light purple
    300: '#c4b5fd',  // medium light purple
    400: '#a78bfa',  // medium purple
    500: '#8b5cf6',  // base purple
    600: '#7c3aed',  // deep purple (primary)
    700: '#6d28d9',  // darker purple
    800: '#5b21b6',  // very dark purple
    900: '#4c1d95',  // darkest purple
    neon: '#a78bfa', // neon purple accent
  },

  // Gradient colors (use separately on RN, as gradient on web)
  gradient: {
    start: '#7c3aed',
    end: '#a78bfa',
    angle: 135, // degrees
  },

  // State colors - Purple variants
  state: {
    todo: '#a78bfa',      // bright purple
    todoDark: '#6d28d9',  // deep purple
    inProgress: '#c4b5fd', // light purple
    inProgressDark: '#7c3aed', // medium purple
    done: '#8b5cf6',      // medium bright purple
    doneDark: '#5b21b6',  // dark purple
  },

  // Text colors - Light for dark backgrounds
  text: {
    primary: '#f5f3ff',    // very light purple/white
    secondary: '#ddd6fe',  // light purple
    tertiary: '#c4b5fd',   // medium light purple
    quaternary: '#a78bfa', // medium purple
    disabled: '#7c3aed',   // muted purple
    placeholder: '#8b5cf6', // placeholder purple
    inverse: '#1e1b4b',    // dark purple (for light backgrounds)
    onAccent: '#ffffff',   // text on saturated accent/danger surfaces
  },

  // Neutral colors (purple-tinted grays)
  neutral: {
    100: '#f5f3ff',
    200: '#e9e6f7',
    300: '#d4d0e8',
    400: '#b8b3d4',
    500: '#9c96c0',
    600: '#7c76a1',
    700: '#5e5882',
    800: '#3d3a5c',
    900: '#1e1b4b',
  },

  // Background colors - Dark purple theme with transparency for glass effect
  background: {
    primary: '#1e1b4b',    // very dark purple (solid for base)
    secondary: 'rgba(45, 42, 92, 0.7)',  // dark purple with transparency
    tertiary: 'rgba(61, 58, 92, 0.6)',   // medium dark purple with transparency
    quaternary: 'rgba(76, 74, 110, 0.5)', // lighter dark purple with transparency
    overlay: 'rgba(30, 27, 75, 0.9)',
    scrim: 'rgba(30, 27, 75, 0.6)',      // modal/sheet backdrop (palette-tied, re-themes)
    glass: 'rgba(45, 42, 92, 0.6)',      // frosted glass background
    glassLight: 'rgba(61, 58, 92, 0.5)', // lighter glass
    glassDark: 'rgba(30, 27, 75, 0.7)',  // darker glass
  },

  // Border colors - White/light for futuristic look
  border: {
    light: 'rgba(255, 255, 255, 0.1)',   // subtle white
    medium: 'rgba(255, 255, 255, 0.2)',  // medium white
    dark: 'rgba(255, 255, 255, 0.3)',    // visible white
    darker: 'rgba(255, 255, 255, 0.4)',  // strong white
    neon: '#a78bfa',                     // neon purple
  },

  // Utility
  transparent: 'transparent',

  // Semantic colors - Purple variants
  error: '#ec4899',      // pink/magenta
  errorDark: '#be185d',  // dark pink
  success: '#8b5cf6',    // purple
  successDark: '#6d28d9', // dark purple
  warning: '#f59e0b',    // amber
  warningDark: '#d97706', // dark amber
  info: '#a78bfa',       // bright purple

  // List identity colours: distinct hues so lists are told apart at a glance.
  list: {
    1: '#6ee7b7', // green
    2: '#fcd34d', // amber
    3: '#93c5fd', // blue
    4: '#f9a8d4', // pink
    5: '#c4b5fd', // violet
  },

  // Accent colors - intentional vibrant accents, primarily for the workout
  // feature (see docs/design/ui-audit.md §2b). Kept distinct from the purple
  // brand palette on purpose; a re-theme can override these too.
  accent: {
    energy: '#f97316',      // active/energy orange
    info: '#06b6d4',        // info cyan
    highlight: '#f093fb',   // highlight pink
    highlightSoft: 'rgba(240, 147, 251, 0.12)', // translucent pink — grouping fills (e.g. supersets)
    successFrom: '#11998e', // teal — success gradient start
    successTo: '#38ef7d',   // green — success gradient end
  },
};

export const spacing = {
  xs: 4,      // 0.25rem
  sm: 8,      // 0.5rem
  md: 12,     // 0.75rem
  base: 14,   // 0.875rem
  lg: 16,     // 1rem
  xl: 20,     // 1.25rem
  '2xl': 24,  // 1.5rem
  '3xl': 32,  // 2rem
  '4xl': 48,  // 3rem
};

export const borderRadius = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  full: 9999,
};

export const typography = {
  fontFamily: {
    regular: 'Orbitron-Regular',
    medium: 'Orbitron-Medium',
    semibold: 'Orbitron-SemiBold',
    bold: 'Orbitron-Bold',
    extrabold: 'Orbitron-ExtraBold',
    black: 'Orbitron-Black',
    mono: 'monospace',  // system monospace for raw/debug text (e.g. JSON)
  },
  fontSize: {
    xs: 11,     // 0.7rem
    sm: 12,     // 0.75rem
    md: 14,     // 0.875rem
    base: 16,   // 1rem
    lg: 18,     // 1.125rem
    xl: 24,     // 1.5rem
    '2xl': 32,  // 2rem
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
    black: '900' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
  },
};

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#7c3aed',  // purple glow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#7c3aed',  // purple glow
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#7c3aed',  // purple glow
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
  neon: {
    shadowColor: '#a78bfa',  // bright purple neon glow
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  },
};

export const transitions = {
  fast: 100,
  standard: 200,
  slow: 300,
};

// Helper function to get list color. Pass the active theme's `colors` to follow it.
export const getListColor = (colorIndex?: number, palette: typeof colors = colors): string => {
  if (!colorIndex || colorIndex < 1 || colorIndex > 5) {
    return palette.list[1];
  }
  return palette.list[colorIndex as keyof typeof colors.list];
};

// Helper to get state color
export const getStateColor = (state: 'todo' | 'in_progress' | 'done'): string => {
  const stateMap = {
    todo: colors.state.todo,
    in_progress: colors.state.inProgress,
    done: colors.state.done,
  };
  return stateMap[state];
};

// Helper to get state text color
export const getStateTextColor = (state: 'todo' | 'in_progress' | 'done'): string => {
  const stateMap = {
    todo: colors.state.todoDark,
    in_progress: colors.state.inProgressDark,
    done: colors.state.doneDark,
  };
  return stateMap[state];
};
