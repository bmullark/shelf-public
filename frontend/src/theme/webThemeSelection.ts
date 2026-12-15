import {
  DeepPartial,
  getPreset,
  parseSelection,
  resolveTheme,
  Theme,
  THEME_STORAGE_KEY,
  ThemeSelection,
  ThemeStorage,
  themePresets,
} from '@indy-kitty/theme';

/** localStorage adapter for ThemeController. Storage can throw (private mode). */
export const webThemeStorage: ThemeStorage = {
  get: (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* not persisted */
    }
  },
  remove: (key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* nothing to remove */
    }
  },
};

const toBase64Url = (s: string) =>
  btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64Url = (s: string) =>
  decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

/**
 * `?theme=<preset>` (and optionally `&tweaks=<base64url JSON>`) lets you send
 * someone a link that opens the app in a given look, for feedback.
 */
export function selectionFromUrl(search: string): ThemeSelection | null {
  const params = new URLSearchParams(search);
  const id = params.get('theme');
  if (!id || !themePresets.some((p) => p.id === id)) return null;
  const tweaks = params.get('tweaks');
  if (!tweaks) return { presetId: id };
  try {
    return { presetId: id, overrides: JSON.parse(fromBase64Url(tweaks)) as DeepPartial<Theme> };
  } catch {
    return { presetId: id };
  }
}

export function shareUrl(selection: ThemeSelection, base = window.location.origin + '/home'): string {
  const url = new URL(base);
  url.searchParams.set('theme', getPreset(selection.presetId).id);
  if (selection.overrides && Object.keys(selection.overrides).length) {
    url.searchParams.set('tweaks', toBase64Url(JSON.stringify(selection.overrides)));
  }
  return url.toString();
}

/** The selection to start with: a shared link wins, then what was saved. */
export function initialSelection(): ThemeSelection | null {
  return selectionFromUrl(window.location.search) ?? parseSelection(webThemeStorage.get(THEME_STORAGE_KEY) as string | null);
}

export function initialTheme(): Theme {
  const s = initialSelection();
  return resolveTheme(s?.presetId, s?.overrides);
}
