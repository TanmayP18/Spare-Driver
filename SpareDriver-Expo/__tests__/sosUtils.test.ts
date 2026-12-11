const mockReports = new Map<string, any>();
let mockUid: string | null = 'cust-1';
let mockSetShouldFail = false;
let mockIdCounter = 0;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: mockUid ? { uid: mockUid } : null })),
}));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn((_db: any, name: string) => ({ name })),
  doc: jest.fn((col: any) => {
    mockIdCounter += 1;
    return { id: `r${mockIdCounter}`, path: `${col.name}/r${mockIdCounter}` };
  }),
  setDoc: jest.fn(async (ref: any, data: any) => {
    if (mockSetShouldFail) {
      throw Object.assign(new Error('denied'), { code: 'firestore/permission-denied' });
    }
    Object.keys(data).forEach(k => {
      if (data[k] === undefined) {
        throw new Error(`Unsupported field value: undefined (${k})`);
      }
    });
    mockReports.set(ref.path, data);
  }),
}));

import {
  buildAdminSosReportPayload,
  buildEmergencyDialUrl,
  buildSosAlertMessage,
  hasSosCoords,
  isSosReportLike,
  submitSosReport,
} from '../src/utils/sosUtils';

const FIXED = new Date(2026, 11, 10, 21, 5);

describe('buildEmergencyDialUrl', () => {
  it('dials the national 112 helpline', () => {
    expect(buildEmergencyDialUrl()).toBe('tel:112');
  });
});

describe('hasSosCoords', () => {
  it('accepts finite non-null-island coords only', () => {
    expect(hasSosCoords(18.52, 73.85)).toBe(true);
    expect(hasSosCoords(0, 0)).toBe(false);
    expect(hasSosCoords(null, 73.85)).toBe(false);
    expect(hasSosCoords(NaN, 1)).toBe(false);
    expect(hasSosCoords(undefined, undefined)).toBe(false);
  });
});

describe('buildSosAlertMessage', () => {
  it('builds the customer message with live GPS', () => {
    const msg = buildSosAlertMessage({
      role: 'customer',
      senderName: 'Asha',
      counterpartyName: 'Ravi',
      counterpartyPhone: '+91 98765 43210',
      bookingId: 'BK1',
      pickup: 'Pune Station',
      destination: 'Hinjewadi',
      lat: 18.52,
      lng: 73.85,
      timestamp: FIXED,
    });
    const lines = msg.split('\n');
    expect(lines[0]).toBe('SPARE DRIVER SOS - EMERGENCY ALERT');
    expect(lines[1]).toBe('Customer Asha needs urgent help.');
    expect(lines[2]).toBe('With: Ravi (+91 98765 43210)');
    expect(lines[3]).toBe('Booking ID: BK1');
    expect(lines[4]).toBe('Route: Pune Station -> Hinjewadi');
    expect(lines[5]).toBe('Live location: https://maps.google.com/?q=18.52,73.85');
    expect(lines[6]).toBe('Time: 10/12/2026 21:05');
    expect(lines[7]).toBe('Please call me now or dial 112 if you cannot reach me.');
  });

  it('builds the driver message with route fallback when GPS is unavailable', () => {
    const msg = buildSosAlertMessage({
      role: 'driver',
      senderName: 'Ravi',
      counterpartyName: 'Asha',
      pickup: 'Pune Station',
      destination: 'Hinjewadi',
      timestamp: FIXED,
    });
    expect(msg).toContain('Driver Ravi needs urgent help.');
    expect(msg).toContain('With: Asha');
    expect(msg).not.toContain('(');
    expect(msg).not.toContain('Booking ID');
    expect(msg).toContain('Route: Pune Station -> Hinjewadi');
    expect(msg).toContain('Live GPS unavailable - use the trip route above.');
    expect(msg).not.toContain('maps.google.com');
  });

  it('falls back to "Someone" and "-" for missing names and route', () => {
    const msg = buildSosAlertMessage({ role: 'customer', timestamp: FIXED });
    expect(msg).toContain('Customer Someone needs urgent help.');
    expect(msg).toContain('With: Someone');
    expect(msg).toContain('Route: - -> -');
  });

  it('routes every line through the provided translator', () => {
    const keys: string[] = [];
    buildSosAlertMessage({ role: 'driver', lat: 1, lng: 2, timestamp: FIXED }, (key, _p, fb) => {
      keys.push(key);
      return fb || key;
    });
    expect(keys).toEqual(
      expect.arrayContaining(['sos_msgHeader', 'sos_msgFrom', 'sos_msgLocation', 'sos_msgCall112']),
    );
  });
});

describe('buildAdminSosReportPayload', () => {
  it('satisfies the firestore.rules reports/create contract with GPS', () => {
    const p = buildAdminSosReportPayload({
      reporterUid: 'cust-1',
      role: 'customer',
      reporterName: 'Asha',
      counterpartyId: 'drv-1',
      counterpartyName: 'Ravi',
      bookingId: 'BK1',
      pickup: 'A',
      destination: 'B',
      lat: 18.52,
      lng: 73.85,
      timestamp: FIXED,
    });
    expect(p.reporterUid).toBe('cust-1');
    expect(p.status).toBe('open');
    expect(p.category).toBe('sos_emergency');
    expect(p.description.length).toBeGreaterThanOrEqual(5);
    expect(p.description.startsWith('[SOS]')).toBe(true);
    expect(p.safetyEscalation).toBe(true);
    expect(p.severity).toBe('critical');
    expect(p.bookingId).toBe('BK1');
    expect(p.reportedUserId).toBe('drv-1');
    expect(p.reporterRole).toBe('customer');
    expect(p.mapsUrl).toBe('https://maps.google.com/?q=18.52,73.85');
    expect(p.lat).toBe(18.52);
    expect(p.description).toContain('GPS: 18.52, 73.85');
    expect(p.createdAt).toBe(FIXED.toISOString());
  });

  it('omits GPS/booking fields (no undefined) for a driver without location', () => {
    const p = buildAdminSosReportPayload({
      reporterUid: 'drv-1',
      role: 'driver',
      timestamp: FIXED,
    });
    expect(p.reporterRole).toBe('driver');
    expect(p.reporterName).toBe('Unknown');
    expect(p.reportedUserId).toBe('unknown');
    expect(p.description).toContain('GPS: unavailable (route only).');
    expect('lat' in p).toBe(false);
    expect('mapsUrl' in p).toBe(false);
    expect('bookingId' in p).toBe(false);
    Object.values(p).forEach(v => expect(v).not.toBeUndefined());
  });
});

describe('isSosReportLike', () => {
  it('detects by category or [SOS] prefix', () => {
    expect(isSosReportLike({ category: 'sos_emergency' })).toBe(true);
    expect(isSosReportLike({ category: 'other', description: '[SOS] help' })).toBe(true);
    expect(isSosReportLike({ category: 'safety', description: 'rude driver' })).toBe(false);
  });
});

describe('submitSosReport', () => {
  beforeEach(() => {
    mockReports.clear();
    mockUid = 'cust-1';
    mockSetShouldFail = false;
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    (console.warn as jest.Mock).mockRestore();
  });

  it('writes the report with the auth uid as reporter', async () => {
    await expect(
      submitSosReport({ role: 'customer', reporterName: 'Asha', bookingId: 'BK1', timestamp: FIXED }),
    ).resolves.toBe('sent');
    const [stored] = Array.from(mockReports.values());
    expect(stored.reporterUid).toBe('cust-1');
    expect(stored.category).toBe('sos_emergency');
    expect(stored.id).toBeTruthy();
  });

  it('returns "failed" instead of throwing when the write is rejected', async () => {
    mockSetShouldFail = true;
    await expect(submitSosReport({ role: 'driver', timestamp: FIXED })).resolves.toBe('failed');
    expect(mockReports.size).toBe(0);
  });

  it('skips when signed out', async () => {
    mockUid = null;
    await expect(submitSosReport({ role: 'customer' })).resolves.toBe('skipped');
  });
});
