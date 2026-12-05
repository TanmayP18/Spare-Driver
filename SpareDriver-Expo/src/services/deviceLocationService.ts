import * as Location from 'expo-location';
import { TripLocation } from '../types';
import { isValidCoordinate } from '../utils/locationUtils';

export interface DeviceLocationResult {
  location?: TripLocation;
  permissionGranted: boolean;
  error?: string;
}

export const DeviceLocationService = {
  /**
   * Requests foreground location permission from the operating system.
   * Explicitly foreground-only (ACCESS_FINE_LOCATION / ACCESS_COARSE_LOCATION).
   * Background location is never requested.
   */
  requestForegroundPermission: async (): Promise<boolean> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      return status === Location.PermissionStatus.GRANTED;
    } catch (err: any) {
      console.warn('Error requesting foreground location permission:', err?.message || err);
      return false;
    }
  },

  /**
   * Checks whether foreground location permission is currently granted.
   */
  hasForegroundPermission: async (): Promise<boolean> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      return status === Location.PermissionStatus.GRANTED;
    } catch (err: any) {
      return false;
    }
  },

  /**
   * Obtains the current device GPS position if foreground permission is granted.
   * Returns a TripLocation object with source 'device', or null if unavailable.
   */
  getCurrentPosition: async (): Promise<DeviceLocationResult> => {
    try {
      const granted = await DeviceLocationService.requestForegroundPermission();
      if (!granted) {
        return {
          permissionGranted: false,
          error: 'Location permission was not granted.',
        };
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = pos.coords;
      if (!isValidCoordinate(latitude, longitude)) {
        return {
          permissionGranted: true,
          error: 'Device returned invalid coordinates.',
        };
      }

      let area = 'Current Location';
      let address = 'Current Location';
      try {
        const reverseResults = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (reverseResults && reverseResults.length > 0) {
          const first = reverseResults[0];
          area = first.district || first.subregion || first.city || first.name || 'Current Location';
          const parts = [first.name, first.street, first.district, first.city].filter(Boolean);
          if (parts.length > 0) {
            address = parts.join(', ');
          }
        }
      } catch {
        // Reverse geocoding failure is non-fatal; coordinates remain valid
      }

      const tripLoc: TripLocation = {
        address,
        area,
        lat: latitude,
        lng: longitude,
        source: 'device',
      };

      return {
        permissionGranted: true,
        location: tripLoc,
      };
    } catch (err: any) {
      return {
        permissionGranted: false,
        error: err?.message || 'Failed to determine current location.',
      };
    }
  },
};
