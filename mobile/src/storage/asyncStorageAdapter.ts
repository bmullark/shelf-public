import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageAdapter } from '@indy-kitty/shared';

export const asyncStorageAdapter: StorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    return AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    return AsyncStorage.removeItem(key);
  },
  clear: async (): Promise<void> => {
    return AsyncStorage.clear();
  },
};
