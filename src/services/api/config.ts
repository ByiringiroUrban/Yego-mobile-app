import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Port the FastAPI server listens on (backend/.env and README). */
const PORT = 8010;

/**
 * Host of the machine that runs `expo start`. On a phone this is the only
 * address that can reach the API, so it is better than "localhost".
 */
function devHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  return host && host.length > 0 ? host : null;
}

/**
 * Address of the Genda API.
 *
 * Set EXPO_PUBLIC_API_URL to use a deployed server, for example
 * `EXPO_PUBLIC_API_URL=https://genda-api.onrender.com`. Without it the app
 * talks to the local server on port 8010.
 */
export const API_BASE_URL: string = (() => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  if (Platform.OS === 'web') return `http://127.0.0.1:${PORT}`;

  const host = devHost();
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:${PORT}`;

  // The Android emulator reaches the host machine on 10.0.2.2.
  if (Platform.OS === 'android') return `http://10.0.2.2:${PORT}`;
  return `http://127.0.0.1:${PORT}`;
})();
