import { DeviceLocationService } from '../src/services/deviceLocationService';
import * as Location from 'expo-location';

jest.mock('expo-location', () => ({
  PermissionStatus: {
    GRANTED: 'granted',
    DENIED: 'denied',
    UNDETERMINED: 'undetermined',
  },
  Accuracy: {
    Balanced: 3,
  },
  requestForegroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

describe('DeviceLocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('requestForegroundPermission returns true when granted', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: Location.PermissionStatus.GRANTED,
    });
    const result = await DeviceLocationService.requestForegroundPermission();
    expect(result).toBe(true);
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('requestForegroundPermission returns false when denied', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: Location.PermissionStatus.DENIED,
    });
    const result = await DeviceLocationService.requestForegroundPermission();
    expect(result).toBe(false);
  });

  test('getCurrentPosition returns TripLocation when permission granted and coordinates valid', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: Location.PermissionStatus.GRANTED,
    });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValueOnce({
      coords: {
        latitude: 18.5204,
        longitude: 73.8567,
      },
    });
    (Location.reverseGeocodeAsync as jest.Mock).mockResolvedValueOnce([
      {
        city: 'Pune',
        district: 'Shivaji Nagar',
        name: 'FC Road',
      },
    ]);

    const res = await DeviceLocationService.getCurrentPosition();
    expect(res.permissionGranted).toBe(true);
    expect(res.location).toBeDefined();
    expect(res.location?.lat).toBe(18.5204);
    expect(res.location?.lng).toBe(73.8567);
    expect(res.location?.source).toBe('device');
  });

  test('getCurrentPosition handles permission rejection gracefully', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: Location.PermissionStatus.DENIED,
    });

    const res = await DeviceLocationService.getCurrentPosition();
    expect(res.permissionGranted).toBe(false);
    expect(res.location).toBeUndefined();
    expect(res.error).toContain('permission was not granted');
  });
});
