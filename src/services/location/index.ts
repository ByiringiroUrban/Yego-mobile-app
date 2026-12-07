import * as Location from 'expo-location';
import type { LatLng } from '@/types';
import { SIMULATED_DEVICE_LOCATION } from '@/services/mock/places';

export interface DeviceLocation extends LatLng {
  label: string;
  area: string;
  /** True when the device GPS was unavailable and the mock position is used. */
  simulated: boolean;
}

const FALLBACK: DeviceLocation = {
  latitude: SIMULATED_DEVICE_LOCATION.latitude,
  longitude: SIMULATED_DEVICE_LOCATION.longitude,
  label: SIMULATED_DEVICE_LOCATION.label,
  area: SIMULATED_DEVICE_LOCATION.area,
  simulated: true,
};

/**
 * Location facade. The mock layer is a first-class citizen here: if permission
 * is denied or the device has no fix, we return the simulated Kigali position
 * instead of failing, so every screen still works in a demo.
 */
export const locationService = {
  async requestPermission(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === 'granted';
    } catch {
      return false;
    }
  },

  async getCurrentPosition(): Promise<DeviceLocation> {
    try {
      const granted = await this.requestPermission();
      if (!granted) return FALLBACK;
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        label: 'Current location',
        area: 'Kigali',
        simulated: false,
      };
    } catch {
      return FALLBACK;
    }
  },

  /** Position used when the app opens before any GPS fix arrives. */
  simulatedPosition(): DeviceLocation {
    return FALLBACK;
  },
};
