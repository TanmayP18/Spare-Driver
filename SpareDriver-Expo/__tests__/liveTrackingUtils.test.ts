const mockDocs = new Map<string, any>();
let mockUid: string | null = 'driver-1';
let mockWriteShouldFail = false;

const mockRejectUndefined = (data: any) => {
  Object.keys(data).forEach(k => {
    if (data[k] === undefined) {
      throw new Error(`Unsupported field value: undefined (${k})`);
    }
  });
};

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: mockUid ? { uid: mockUid } : null })),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db: any, col: string, id: string) => ({ id, path: `${col}/${id}` })),
  setDoc: jest.fn(async (ref: any, data: any) => {
    if (mockWriteShouldFail) {
      throw Object.assign(new Error('denied'), { code: 'firestore/permission-denied' });
    }
    mockRejectUndefined(data);
    mockDocs.set(ref.path, { ...data });
  }),
  updateDoc: jest.fn(async (ref: any, data: any) => {
    if (mockWriteShouldFail) {
      throw Object.assign(new Error('denied'), { code: 'firestore/permission-denied' });
    }
    if (!mockDocs.has(ref.path)) {
      throw Object.assign(new Error('not found'), { code: 'firestore/not-found' });
    }
    mockRejectUndefined(data);
    mockDocs.set(ref.path, { ...mockDocs.get(ref.path), ...data });
  }),
}));

import {
  buildLiveShareSessionDoc,
  buildLiveTrackingUrl,
  buildLocationUpdate,
  computeExpiresAt,
  createLiveShareSession,
  generateShareToken,
  isLiveShareExpired,
  isValidShareToken,
  LIVE_SHARE_TTL_MS,
  LIVE_TRACKING_BASE_URL,
  mpsToKmh,
  stopLiveShareSession,
  toPrivacySafeLabel,
  toPrivacySafeName,
  updateLiveShareLocation,
} from '../src/utils/liveTrackingUtils';

const ALLOWED_KEYS = [
  'ownerUid', 'ownerName', 'ownerRole', 'counterpartyName', 'bookingId',
  'pickupLabel', 'destinationLabel', 'lat', 'lng', 'heading', 'speedKmh',
  'active', 'startedAt', 'updatedAt', 'expiresAt',
].sort();

beforeEach(() => {
  mockDocs.clear();
  mockUid = 'driver-1';
  mockWriteShouldFail = false;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('generateShareToken', () => {
  it('returns 32 URL-safe alphanumeric characters', () => {
    for (let i = 0; i < 50; i++) {
      const t = generateShareToken();
      expect(t).toMatch(/^[A-Za-z0-9]{32}$/);
      expect(isValidShareToken(t)).toBe(true);
    }
  });

  it('produces unique tokens', () => {
    const set = new Set(Array.from({ length: 500 }, () => generateShareToken()));
    expect(set.size).toBe(500);
  });

  it('rejects biased bytes (>= 248) via rejection sampling', () => {
    let call = 0;
    const source = (n: number) => {
      call += 1;
      // First batch is all out-of-range bytes; second batch is all zeros.
      return new Uint8Array(n).fill(call === 1 ? 250 : 0);
    };
    expect(generateShareToken(source)).toBe('A'.repeat(32));
    expect(call).toBe(2);
  });

  it('isValidShareToken rejects wrong shapes', () => {
    expect(isValidShareToken('short')).toBe(false);
    expect(isValidShareToken('a'.repeat(31) + '-')).toBe(false);
    expect(isValidShareToken(undefined)).toBe(false);
  });
});

describe('buildLiveTrackingUrl', () => {
  it('uses the Firebase Hosting viewer for the project', () => {
    expect(LIVE_TRACKING_BASE_URL).toBe('https://spare-driver-2df52.web.app/track.html');
    expect(buildLiveTrackingUrl('abc123')).toBe(
      'https://spare-driver-2df52.web.app/track.html?t=abc123',
    );
  });

  it('encodes the token', () => {
    expect(buildLiveTrackingUrl('a b&c')).toBe(`${LIVE_TRACKING_BASE_URL}?t=a%20b%26c`);
  });
});

describe('expiry math', () => {
  it('expires 12 hours after start', () => {
    expect(LIVE_SHARE_TTL_MS).toBe(43_200_000);
    expect(computeExpiresAt(1_000)).toBe(1_000 + 43_200_000);
  });

  it('isLiveShareExpired compares against now', () => {
    expect(isLiveShareExpired(2_000, 1_999)).toBe(false);
    expect(isLiveShareExpired(2_000, 2_000)).toBe(true);
    expect(isLiveShareExpired(undefined, 0)).toBe(true);
    expect(isLiveShareExpired(NaN, 0)).toBe(true);
  });
});

describe('privacy sanitization', () => {
  it('keeps only the first name and strips digits', () => {
    expect(toPrivacySafeName('  Ramesh   Kumar Patil ')).toBe('Ramesh');
    expect(toPrivacySafeName('+91 9876543210')).toBe('');
    expect(toPrivacySafeName(null)).toBe('');
  });

  it('drops leading house/flat numbers from labels', () => {
    expect(toPrivacySafeLabel('Flat 12B, Sunshine Apts, MG Road, Pune')).toBe('Sunshine Apts, MG Road, Pune');
    expect(toPrivacySafeLabel('12, Baner Road, Pune 411045')).toBe('Baner Road, Pune 411045');
    expect(toPrivacySafeLabel('221/4 FC Road, Pune')).toBe('FC Road, Pune');
    expect(toPrivacySafeLabel('Pune Airport')).toBe('Pune Airport');
  });

  it('removes phone and Aadhaar-like numbers', () => {
    expect(toPrivacySafeLabel('Baner, call 98765 43210, Pune')).not.toMatch(/9876/);
    expect(toPrivacySafeLabel('Kothrud 1234 5678 9012')).not.toMatch(/1234/);
  });

  it('truncates long labels', () => {
    expect(toPrivacySafeLabel('x'.repeat(200)).length).toBeLessThanOrEqual(80);
  });
});

describe('location payloads', () => {
  it('converts m/s to km/h', () => {
    expect(mpsToKmh(10)).toBe(36);
    expect(mpsToKmh(-1)).toBeNull();
    expect(mpsToKmh(undefined)).toBeNull();
  });

  it('builds a clean update and nulls unusable telemetry', () => {
    expect(buildLocationUpdate({ lat: 18.5, lng: 73.8, heading: 370, speedKmh: 42.36 }, 5)).toEqual({
      lat: 18.5, lng: 73.8, heading: 10, speedKmh: 42.4, updatedAt: 5,
    });
    expect(buildLocationUpdate({ lat: 18.5, lng: 73.8, heading: -1, speedKmh: NaN }, 5)).toEqual({
      lat: 18.5, lng: 73.8, heading: null, speedKmh: null, updatedAt: 5,
    });
  });

  it('rejects invalid coordinates', () => {
    expect(buildLocationUpdate(null)).toBeNull();
    expect(buildLocationUpdate({ lat: 0, lng: 0 })).toBeNull();
    expect(buildLocationUpdate({ lat: 95, lng: 10 })).toBeNull();
    expect(buildLocationUpdate({ lat: NaN, lng: 10 })).toBeNull();
  });

  it('session doc has only allowed keys and no undefined values', () => {
    const d = buildLiveShareSessionDoc('u1', {
      bookingId: 'b1',
      ownerRole: 'driver',
      ownerName: 'Ramesh Patil',
      counterpartyName: undefined,
      pickupLabel: 'House 4, Aundh, Pune',
      destinationLabel: undefined,
    }, 100);
    expect(Object.keys(d).sort()).toEqual(ALLOWED_KEYS);
    Object.values(d).forEach(v => expect(v).not.toBeUndefined());
    expect(d).toMatchObject({
      ownerUid: 'u1', ownerName: 'Ramesh', counterpartyName: '', pickupLabel: 'Aundh, Pune',
      destinationLabel: '', lat: null, lng: null, active: true, startedAt: 100, updatedAt: 100,
      expiresAt: 100 + LIVE_SHARE_TTL_MS,
    });
  });
});

describe('Firestore session lifecycle', () => {
  it('creates, updates and stops a session', async () => {
    const { token, url, expiresAt } = await createLiveShareSession({
      bookingId: 'b1',
      ownerRole: 'customer',
      ownerName: 'Ananya Rao',
      counterpartyName: 'Ramesh',
      pickupLabel: 'Kothrud, Pune',
      destinationLabel: 'Pune Airport',
      coords: { lat: 18.5, lng: 73.8 },
    });
    expect(isValidShareToken(token)).toBe(true);
    expect(url).toBe(buildLiveTrackingUrl(token));
    const stored = mockDocs.get(`liveTripShares/${token}`);
    expect(stored.ownerUid).toBe('driver-1');
    expect(stored.active).toBe(true);
    expect(stored.expiresAt).toBe(expiresAt);
    expect(expiresAt - stored.startedAt).toBe(LIVE_SHARE_TTL_MS);

    await expect(updateLiveShareLocation(token, { lat: 18.6, lng: 73.9, speedKmh: 30 })).resolves.toBe(true);
    expect(mockDocs.get(`liveTripShares/${token}`)).toMatchObject({ lat: 18.6, lng: 73.9, speedKmh: 30 });

    await expect(stopLiveShareSession(token)).resolves.toBe(true);
    expect(mockDocs.get(`liveTripShares/${token}`).active).toBe(false);
  });

  it('create throws when signed out or bookingId missing', async () => {
    await expect(createLiveShareSession({ bookingId: ' ', ownerRole: 'driver' })).rejects.toThrow('bookingId');
    mockUid = null;
    await expect(createLiveShareSession({ bookingId: 'b1', ownerRole: 'driver' })).rejects.toThrow('Not signed in');
  });

  it('update/stop never throw', async () => {
    const token = generateShareToken();
    await expect(updateLiveShareLocation(token, { lat: 18.5, lng: 73.8 })).resolves.toBe(false); // not found
    await expect(updateLiveShareLocation('bad', { lat: 18.5, lng: 73.8 })).resolves.toBe(false);
    await expect(updateLiveShareLocation(token, { lat: 0, lng: 0 })).resolves.toBe(false);
    mockWriteShouldFail = true;
    await expect(stopLiveShareSession(token)).resolves.toBe(false);
  });
});
