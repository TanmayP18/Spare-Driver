const mockRemove = jest.fn();
let mockWatchCallback: ((pos: any) => void) | null = null;
let mockPermission = 'granted';

jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: mockPermission })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 18.5308, longitude: 73.8475, heading: 90, speed: 10 },
  })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  watchPositionAsync: jest.fn(async (_opts: any, cb: (pos: any) => void) => {
    mockWatchCallback = cb;
    return { remove: mockRemove };
  }),
}));

jest.mock('@react-native-firebase/auth', () => ({ getAuth: jest.fn(() => ({ currentUser: null })) }));
jest.mock('@react-native-firebase/firestore', () => ({
  doc: jest.fn(),
  getFirestore: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
}));

jest.mock('../src/utils/liveTrackingUtils', () => {
  const actual = jest.requireActual('../src/utils/liveTrackingUtils');
  return {
    ...actual,
    createLiveShareSession: jest.fn(async () => ({
      token: 'tok_123',
      url: 'https://spare-driver-2df52.web.app/track.html?t=tok_123',
    })),
    updateLiveShareLocation: jest.fn(async () => true),
    stopLiveShareSession: jest.fn(async () => true),
  };
});

import * as Location from 'expo-location';
import {
  createLiveShareSession,
  stopLiveShareSession,
  updateLiveShareLocation,
} from '../src/utils/liveTrackingUtils';
import {
  MIN_WRITE_INTERVAL_MS,
  __resetLiveTrackingForTests,
  getLiveTrackingState,
  startLiveTracking,
  stopLiveTracking,
  subscribeLiveTracking,
  toLiveShareCoords,
} from '../src/utils/liveTrackingManager';

const params = {
  bookingId: 'b1',
  ownerRole: 'customer' as const,
  ownerName: 'Ravi',
  pickupLabel: 'Shivajinagar',
  destinationLabel: 'Hinjewadi',
};

const pos = (lat: number, lng: number) => ({ coords: { latitude: lat, longitude: lng, speed: 5 } });

let now = 1_000_000;

beforeEach(() => {
  now = 1_000_000;
  __resetLiveTrackingForTests(() => now);
  jest.clearAllMocks();
  mockPermission = 'granted';
  mockWatchCallback = null;
});

describe('liveTrackingManager', () => {
  it('starts a session with the initial fix and begins watching', async () => {
    const res = await startLiveTracking(params);
    expect(res).toEqual({
      ok: true,
      url: 'https://spare-driver-2df52.web.app/track.html?t=tok_123',
      token: 'tok_123',
      reused: false,
    });
    expect(createLiveShareSession).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId: 'b1',
        ownerRole: 'customer',
        coords: expect.objectContaining({ lat: 18.5308, lng: 73.8475, heading: 90, speedKmh: 36 }),
      }),
    );
    expect(Location.watchPositionAsync).toHaveBeenCalledTimes(1);
    const s = getLiveTrackingState();
    expect(s.active).toBe(true);
    expect(s.bookingId).toBe('b1');
    expect(s.lastUpdatedAt).toBe(now);
    expect(s.error).toBeNull();
  });

  it('reuses an active session for the same booking and de-duplicates concurrent starts', async () => {
    const [a, b] = await Promise.all([startLiveTracking(params), startLiveTracking(params)]);
    expect(a).toEqual(b);
    const again = await startLiveTracking(params);
    expect(again).toEqual(expect.objectContaining({ ok: true, reused: true, token: 'tok_123' }));
    expect(createLiveShareSession).toHaveBeenCalledTimes(1);
    expect(Location.watchPositionAsync).toHaveBeenCalledTimes(1);
  });

  it('throttles location writes to one per MIN_WRITE_INTERVAL_MS', async () => {
    await startLiveTracking(params);
    expect(mockWatchCallback).not.toBeNull();

    // Initial fix counted as a write: an immediate update is dropped.
    mockWatchCallback!(pos(18.531, 73.848));
    expect(updateLiveShareLocation).not.toHaveBeenCalled();

    now += MIN_WRITE_INTERVAL_MS;
    mockWatchCallback!(pos(18.532, 73.849));
    expect(updateLiveShareLocation).toHaveBeenCalledTimes(1);
    expect(updateLiveShareLocation).toHaveBeenLastCalledWith(
      'tok_123',
      expect.objectContaining({ lat: 18.532, lng: 73.849, speedKmh: 18 }),
    );

    now += 1000;
    mockWatchCallback!(pos(18.533, 73.85));
    expect(updateLiveShareLocation).toHaveBeenCalledTimes(1);

    now += MIN_WRITE_INTERVAL_MS;
    mockWatchCallback!(pos(0, 0)); // invalid fix is ignored
    expect(updateLiveShareLocation).toHaveBeenCalledTimes(1);
    mockWatchCallback!(pos(18.534, 73.851));
    expect(updateLiveShareLocation).toHaveBeenCalledTimes(2);
    expect(getLiveTrackingState().lastLat).toBe(18.534);
  });

  it('stops the watcher, closes the session and resets state', async () => {
    const listener = jest.fn();
    subscribeLiveTracking(listener);
    await startLiveTracking(params);
    await stopLiveTracking();

    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(stopLiveShareSession).toHaveBeenCalledWith('tok_123');
    const s = getLiveTrackingState();
    expect(s.active).toBe(false);
    expect(s.token).toBeNull();
    expect(s.url).toBeNull();
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ active: false }));

    // Late watcher callbacks after stop never write.
    now += MIN_WRITE_INTERVAL_MS * 2;
    mockWatchCallback!(pos(18.54, 73.86));
    expect(updateLiveShareLocation).not.toHaveBeenCalled();
  });

  it('switching bookings stops the previous session first', async () => {
    await startLiveTracking(params);
    (createLiveShareSession as jest.Mock).mockResolvedValueOnce({ token: 'tok_456', url: 'u2' });
    const res = await startLiveTracking({ ...params, bookingId: 'b2' });
    expect(res).toEqual(expect.objectContaining({ ok: true, token: 'tok_456', reused: false }));
    expect(stopLiveShareSession).toHaveBeenCalledWith('tok_123');
    expect(getLiveTrackingState().bookingId).toBe('b2');
  });

  it('returns permission_denied without creating a session', async () => {
    mockPermission = 'denied';
    const res = await startLiveTracking(params);
    expect(res).toEqual({ ok: false, error: 'permission_denied' });
    expect(createLiveShareSession).not.toHaveBeenCalled();
    expect(Location.watchPositionAsync).not.toHaveBeenCalled();
    expect(getLiveTrackingState()).toEqual(expect.objectContaining({ active: false, error: 'permission_denied' }));
  });

  it('returns session_failed when the session cannot be created', async () => {
    (createLiveShareSession as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    const res = await startLiveTracking(params);
    expect(res).toEqual({ ok: false, error: 'session_failed' });
    expect(Location.watchPositionAsync).not.toHaveBeenCalled();
    expect(getLiveTrackingState().active).toBe(false);
  });

  it('toLiveShareCoords drops invalid positions and negative headings', () => {
    expect(toLiveShareCoords(null)).toBeNull();
    expect(toLiveShareCoords(pos(0, 0))).toBeNull();
    expect(toLiveShareCoords({ coords: { latitude: 18.5, longitude: 73.8, heading: -1, speed: null } })).toEqual({
      lat: 18.5,
      lng: 73.8,
    });
  });
});
