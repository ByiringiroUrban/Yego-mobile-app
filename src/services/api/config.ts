import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Port the FastAPI server listens on (backend/.env and README). */
const PORT = 8000;

/**
 * Host of the machine that runs `expo start`. In LAN mode this is the
 * computer's Wi-Fi address (for example 192.168.1.20), which is also the
 * address a phone on the same Wi-Fi can reach the API on.
 */
function devHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  const withoutScheme = hostUri.replace(/^[a-z]+:\/\//i, '');
  const host = withoutScheme.split('/')[0].split(':')[0].trim();
  return host.length > 0 ? host : null;
}

/**
 * Address of the Genda API.
 *
 * 1. `EXPO_PUBLIC_API_URL` from a `.env` / `.env.local` file or the shell
 *    (copy `.env.example` to `.env.local`). Use this for a LAN address such
 *    as `http://192.168.1.20:8000`, or a deployed server.
 * 2. Otherwise the host of the Expo dev server, so a phone on the same Wi-Fi
 *    finds the API on this computer.
 * 3. Otherwise the local defaults: 10.0.2.2 for the Android emulator,
 *    127.0.0.1 elsewhere.
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) {
    const withScheme = /^https?:\/\//i.test(fromEnv) ? fromEnv : `http://${fromEnv}`;
    return withScheme.replace(/\/+$/, '');
  }

  if (Platform.OS === 'web') return `http://127.0.0.1:${PORT}`;

  const host = devHost();
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    // A tunnel host (e.g. xyz.exp.direct) cannot reach the local API; set
    // EXPO_PUBLIC_API_URL when you start Expo with --tunnel.
    if (!host.endsWith('.exp.direct') && !host.endsWith('.expo.dev')) {
      return `http://${host}:${PORT}`;
    }
  }

  // The Android emulator reaches the host machine on 10.0.2.2.
  if (Platform.OS === 'android') return `http://10.0.2.2:${PORT}`;
  return `http://127.0.0.1:${PORT}`;
}

export const API_BASE_URL: string = resolveBaseUrl();

if (__DEV__) {
  // Shows in the Metro / Expo Go log, so you can check the phone talks to the right server.
  console.log(`[genda] API base URL: ${API_BASE_URL}`);
}
