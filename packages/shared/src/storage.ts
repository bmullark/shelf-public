/**
 * Storage Adapter
 * Abstracts platform-specific storage (localStorage on web, AsyncStorage on mobile)
 */

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

let storageAdapter: StorageAdapter | null = null;

export const setStorageAdapter = (adapter: StorageAdapter): void => {
  storageAdapter = adapter;
};

export const getStorageAdapter = (): StorageAdapter => {
  if (!storageAdapter) {
    throw new Error(
      'Storage adapter not initialized. Call setStorageAdapter() before using storage.'
    );
  }
  return storageAdapter;
};

// Helper functions that use the adapter
export const storage = {
  getItem: async (key: string): Promise<string | null> => {
    return getStorageAdapter().getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    return getStorageAdapter().setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    return getStorageAdapter().removeItem(key);
  },
  clear: async (): Promise<void> => {
    return getStorageAdapter().clear();
  },
};
