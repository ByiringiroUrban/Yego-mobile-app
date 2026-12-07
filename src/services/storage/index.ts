import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Thin typed wrapper around AsyncStorage.
 * Keeps persistence concerns out of stores and screens so a real backend can
 * replace local state later.
 */
export const storageKeys = {
  auth: 'genda.auth.v1',
  passenger: 'genda.passenger.v1',
  driver: 'genda.driver.v1',
  ride: 'genda.ride.v1',
} as const;

export const storage = {
  async read<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async write(key: string, value: unknown): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Mock persistence is best-effort; ignore quota or platform errors. */
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      /* no-op */
    }
  },

  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(storageKeys));
    } catch {
      /* no-op */
    }
  },
};
