const mockCache = new Map<string, string>();
let mockShouldThrow = false;

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => {
    if (mockShouldThrow) throw new Error('storage down');
    return mockCache.has(k) ? mockCache.get(k)! : null;
  }),
  setItem: jest.fn(async (k: string, v: string) => {
    if (mockShouldThrow) throw new Error('storage down');
    mockCache.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mockCache.delete(k);
  }),
}));

import {
  CONTACT_PRIVACY_WINDOW_MS,
  carHandoverCacheKey,
  completionProofCacheKey,
  evaluateContactPrivacy,
  getHandoverCompletionCount,
  hasCompletionProof,
  loadCarHandover,
  loadCompletionProof,
  parseBookingTimestamp,
  saveCarHandover,
  saveCompletionProof,
} from '../src/utils/trustHandoverUtils';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);

beforeEach(() => {
  mockCache.clear();
  mockShouldThrow = false;
});

describe('evaluateContactPrivacy', () => {
  it('shows the phone during an active trip', () => {
    for (const status of ['accepted', 'in_progress']) {
      expect(evaluateContactPrivacy({ status } as any, NOW)).toEqual({
        canShowDirectPhone: true,
        isExpiredAfterCompletion: false,
        hoursRemaining: null,
      });
    }
  });

  it('keeps the phone visible 2h after completion with 22h remaining', () => {
    const r = evaluateContactPrivacy({ status: 'completed', completedAt: NOW - 2 * HOUR } as any, NOW);
    expect(r.canShowDirectPhone).toBe(true);
    expect(r.isExpiredAfterCompletion).toBe(false);
    expect(r.hoursRemaining).toBe(22);
  });

  it('hides the phone 25h after completion', () => {
    const r = evaluateContactPrivacy({ status: 'completed', completedAt: NOW - 25 * HOUR } as any, NOW);
    expect(r.canShowDirectPhone).toBe(false);
    expect(r.isExpiredAfterCompletion).toBe(true);
  });

  it('hides the phone for pending and cancelled bookings', () => {
    for (const status of ['requested', 'negotiating', 'cancelled_by_customer', 'cancelled_by_driver', 'rejected']) {
      const r = evaluateContactPrivacy({ status } as any, NOW);
      expect(r.canShowDirectPhone).toBe(false);
      expect(r.isExpiredAfterCompletion).toBe(false);
    }
  });

  it('accepts a Firestore {seconds} timestamp', () => {
    const completedAt = { seconds: Math.floor((NOW - 2 * HOUR) / 1000), nanoseconds: 0 };
    const r = evaluateContactPrivacy({ status: 'completed', completedAt } as any, NOW);
    expect(r.canShowDirectPhone).toBe(true);
    expect(r.hoursRemaining).toBe(22);
    expect(parseBookingTimestamp(completedAt)).toBe(NOW - 2 * HOUR);
  });

  it('falls back to updatedAt and treats missing timestamps as expired', () => {
    const viaUpdated = evaluateContactPrivacy({ status: 'completed', updatedAt: NOW - HOUR } as any, NOW);
    expect(viaUpdated.canShowDirectPhone).toBe(true);
    const missing = evaluateContactPrivacy({ status: 'completed' } as any, NOW);
    expect(missing).toEqual({ canShowDirectPhone: false, isExpiredAfterCompletion: true, hoursRemaining: 0 });
    expect(evaluateContactPrivacy(null as any, NOW).canShowDirectPhone).toBe(false);
    expect(parseBookingTimestamp(undefined)).toBeNull();
  });

  it('uses a 24 hour window', () => {
    expect(CONTACT_PRIVACY_WINDOW_MS).toBe(24 * HOUR);
  });
});

describe('getHandoverCompletionCount', () => {
  it('counts captured slots', () => {
    expect(getHandoverCompletionCount(null)).toBe(0);
    expect(
      getHandoverCompletionCount({
        bookingId: 'b1',
        photos: { front: 'file://f.jpg', back: 'file://b.jpg' },
        updatedAt: NOW,
      } as any),
    ).toBe(2);
  });
});

describe('AsyncStorage persistence', () => {
  it('round-trips a car handover record', async () => {
    await saveCarHandover('b1', { photos: { front: 'file://f.jpg', odometer: 'file://o.jpg' }, startOdometerKm: 12345 } as any);
    expect(mockCache.has(carHandoverCacheKey('b1'))).toBe(true);
    const loaded = await loadCarHandover('b1');
    expect(loaded?.bookingId).toBe('b1');
    expect(loaded?.photos.front).toBe('file://f.jpg');
    expect(loaded?.startOdometerKm).toBe(12345);
    expect(await loadCarHandover('other')).toBeNull();
  });

  it('round-trips a completion proof record', async () => {
    const saved = await saveCompletionProof('b2', { receiptPhotoUri: 'file://r.jpg' });
    expect(saved?.bookingId).toBe('b2');
    expect(mockCache.has(completionProofCacheKey('b2'))).toBe(true);
    const loaded = await loadCompletionProof('b2');
    expect(loaded?.receiptPhotoUri).toBe('file://r.jpg');
    expect(hasCompletionProof(loaded)).toBe(true);
    expect(hasCompletionProof(null)).toBe(false);
  });

  it('returns null instead of throwing when storage fails', async () => {
    mockShouldThrow = true;
    await expect(loadCarHandover('b1')).resolves.toBeNull();
    await expect(saveCompletionProof('b1', { receiptPhotoUri: 'x' })).resolves.toBeNull();
  });
});
