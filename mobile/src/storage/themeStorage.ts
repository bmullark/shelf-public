import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeStorage } from '@indy-kitty/theme';

/** AsyncStorage adapter for the shared ThemeController. */
export const themeStorage: ThemeStorage = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};
