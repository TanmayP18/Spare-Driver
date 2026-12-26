import * as fs from 'fs';
import * as path from 'path';
import {
  approximateDistanceKm,
  bookingLocationFields,
  buildMultiStopRouteUrl,
  buildPickupNavigationUrl,
  buildSingleStopNavigationUrl,
  calculateMultiStopDistanceKm,
  canViewExactTripLocation,
  MAX_INTERMEDIATE_STOPS,
  manualLocation,
  privateTripDocument,
} from '../src/utils/locationUtils';
import { BookingService } from '../src/services/bookingService';
import { RateCardService } from '../src/services/rateCardService';
import { NotificationService } from '../src/services/notificationService';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';
import { TripLocation } from '../src/types';

// In-memory Firestore mock for multi-stop persistence verification
const mockStoredDocs = new Map<string, any>();

const mockResolvePath = (...args: any[]): string => {
  if (args[0] && typeof args[0] === 'object' && args[0].path) {
    return `${args[0].path}/${args[1]}`;
  }
  if (args[0] && typeof args[0] === 'object' && args[0].name) {
    const id = args[1] || `auto_${mockStoredDocs.size + 1}`;
    return `${args[0].name}/${id}`;
  }
  return args.slice(1).join('/');
};

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn((parent: any, name: string) => {
    if (parent && parent.path) {
      return { name, path: `${parent.path}/${name}` };
    }
    return { name, path: name };
  }),
  doc: jest.fn((...args: any[]) => {
    const p = mockResolvePath(...args);
    const id = p.split('/').pop() || 'doc_id';
    return { id, path: p };
  }),
  setDoc: jest.fn(async (ref: any, data: any) => {
    mockStoredDocs.set(ref.path, data);
  }),
  getDoc: jest.fn(async (ref: any) => {
    const d = mockStoredDocs.get(ref.path);
    return {
      exists: () => !!d,
      data: () => d,
      id: ref.id,
    };
  }),
  getDocs: jest.fn(async () => ({ docs: [], empty: true, size: 0 })),
  updateDoc: jest.fn(),
  query: jest.fn((c: any) => c),
  where: jest.fn(() => ({})),
  writeBatch: jest.fn(() => ({ set: jest.fn(), update: jest.fn(), delete: jest.fn(), commit: jest.fn() })),
  runTransaction: jest.fn(),
  deleteDoc: jest.fn(),
}));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: 'cust_phase3', displayName: 'Asha Kulkarni' },
  })),
}));

describe('Phase 3: Multi-Destination Intermediate Stops & Stage-Aware Navigation', () => {
  const pickup: TripLocation = {
    area: 'Shahupuri',
    address: 'Plot 12, Shahupuri 3rd Lane, Kolhapur',
    lat: 16.705,
    lng: 74.2433,
    source: 'places',
  };
  const stop1: TripLocation = {
    area: 'Karad',
    address: 'ST Stand Road, Karad',
    lat: 17.2896,
    lng: 74.1818,
    source: 'places',
  };
  const stop2: TripLocation = {
    area: 'Satara',
    address: 'Powai Naka Circle, Satara',
    lat: 17.6805,
    lng: 74.0183,
    source: 'places',
  };
  const stop3: TripLocation = {
    area: 'Katraj',
    address: 'Katraj Chowk, Pune',
    lat: 18.4575,
    lng: 73.8677,
    source: 'places',
  };
  const destination: TripLocation = {
    area: 'Shivajinagar',
    address: 'FC Road Main Gate, Shivajinagar, Pune',
    lat: 18.5308,
    lng: 73.8475,
    source: 'places',
  };

  beforeEach(() => {
    mockStoredDocs.clear();
    jest.spyOn(RateCardService, 'getRateCardForBooking').mockResolvedValue(DEFAULT_STANDARD_RATE_CARD);
    jest.spyOn(BookingService, 'getOwnBookingsFromServer').mockResolvedValue([]);
    jest.spyOn(BookingService, 'assertNoScheduleConflict').mockResolvedValue(undefined);
    jest.spyOn(NotificationService, 'createNotification').mockResolvedValue('notif_1' as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. calculateMultiStopDistanceKm', () => {
    test('0 stops equals two-point Haversine distance between Pickup and Destination', () => {
      const total = calculateMultiStopDistanceKm(pickup, [], destination);
      const direct = approximateDistanceKm(pickup, destination);
      expect(total).not.toBeNull();
      expect(total).toBeCloseTo(direct as number, 6);
    });

    test('1 stop sums Pickup -> Stop1 + Stop1 -> Destination accurately', () => {
      const total = calculateMultiStopDistanceKm(pickup, [stop1], destination);
      const leg1 = approximateDistanceKm(pickup, stop1) as number;
      const leg2 = approximateDistanceKm(stop1, destination) as number;
      expect(total).toBeCloseTo(leg1 + leg2, 6);
      expect(total as number).toBeGreaterThan(approximateDistanceKm(pickup, destination) as number);
    });

    test('3 stops sums all 4 legs in sequential order', () => {
      const total = calculateMultiStopDistanceKm(pickup, [stop1, stop2, stop3], destination);
      const expected =
        (approximateDistanceKm(pickup, stop1) as number) +
        (approximateDistanceKm(stop1, stop2) as number) +
        (approximateDistanceKm(stop2, stop3) as number) +
        (approximateDistanceKm(stop3, destination) as number);
      expect(total).toBeCloseTo(expected, 6);
    });

    test('handles stops with missing coordinates gracefully and returns null when < 2 points have coords', () => {
      const manualStop = manualLocation('Lonavala', 'Expressway Exit');
      const partial = calculateMultiStopDistanceKm(pickup, [manualStop], destination);
      expect(partial).toBeCloseTo(approximateDistanceKm(pickup, destination) as number, 6);

      expect(calculateMultiStopDistanceKm(manualLocation('Pune'), [manualStop], manualLocation('Mumbai'))).toBeNull();
      expect(calculateMultiStopDistanceKm(pickup, [], manualLocation('Mumbai'))).toBeNull();
    });
  });

  describe('2. Keyless Google Maps Direction URL Builders', () => {
    test('buildPickupNavigationUrl omits origin (live GPS) and prefers coordinates', () => {
      const url = buildPickupNavigationUrl(pickup);
      expect(url).toBe('https://www.google.com/maps/dir/?api=1&destination=16.705%2C74.2433&travelmode=driving');
      expect(url).not.toContain('origin=');

      const fallbackUrl = buildPickupNavigationUrl(manualLocation('Rajarampuri', '6th Lane, Rajarampuri'));
      expect(fallbackUrl).toBe(
        'https://www.google.com/maps/dir/?api=1&destination=6th%20Lane%2C%20Rajarampuri&travelmode=driving'
      );
    });

    test('buildMultiStopRouteUrl omits waypoints for 0 stops and formats pipe-separated waypoints for 1-3 stops', () => {
      const zeroStopLive = buildMultiStopRouteUrl(pickup, [], destination, true);
      expect(zeroStopLive).not.toContain('origin=');
      expect(zeroStopLive).not.toContain('waypoints=');
      expect(zeroStopLive).toContain('destination=18.5308%2C73.8475');
      expect(zeroStopLive).toContain('travelmode=driving');

      const previewRoute = buildMultiStopRouteUrl(pickup, [stop1, stop2, stop3], destination, false);
      expect(previewRoute).toContain('origin=16.705%2C74.2433');
      expect(previewRoute).toContain('destination=18.5308%2C73.8475');
      expect(previewRoute).toContain(
        `waypoints=${encodeURIComponent('17.2896,74.1818|17.6805,74.0183|18.4575,73.8677')}`
      );
    });

    test('buildSingleStopNavigationUrl builds direct GPS navigation URL to any stop', () => {
      const url = buildSingleStopNavigationUrl(stop2);
      expect(url).toBe('https://www.google.com/maps/dir/?api=1&destination=17.6805%2C74.0183&travelmode=driving');
    });
  });

  describe('3. Privacy-Safe Root Booking vs Private Trip Subcollection Persistence', () => {
    test('bookingLocationFields & privateTripDocument separate stopAreas and exact stops cleanly', () => {
      const rootFields = bookingLocationFields({ pickup, stops: [stop1, stop2], destination }, true);
      expect(rootFields.stopAreas).toEqual(['Karad', 'Satara']);
      expect(rootFields.stopsCount).toBe(2);
      expect((rootFields as any).stops).toBeUndefined();
      expect(rootFields.pickupLocation).toBe('Shahupuri');
      expect(rootFields.destination).toBe('Shivajinagar');
      expect(rootFields.hasPrivateTripDetails).toBe(true);

      const privDoc = privateTripDocument({ pickup, stops: [stop1, stop2], destination }, '2026-12-06T08:00:00Z');
      expect(privDoc.stops).toHaveLength(2);
      expect(privDoc.stops?.[0].address).toBe('ST Stand Road, Karad');
      expect(privDoc.stops?.[1].lat).toBe(17.6805);
    });

    test('rejects more than MAX_INTERMEDIATE_STOPS (5)', () => {
      expect(() =>
        bookingLocationFields({ pickup, stops: [stop1, stop2, stop3, stop1, stop2, stop3], destination }, true)
      ).toThrow();
      expect(MAX_INTERMEDIATE_STOPS).toBe(5);
    });

    test('BookingService.createBookingRequest writes stopAreas on root booking and exact stops inside private/trip', async () => {
      // Seed an active driver who is cleared for Outstation trips
      mockStoredDocs.set('users/drv_phase3', {
        role: 'driver',
        status: 'active',
        outstationFastTrackApproved: true,
      });

      const booking = await BookingService.createBookingRequest(
        {
          customerId: 'cust_phase3',
          driverId: 'drv_phase3',
          date: '15 Dec 2026',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: pickup.area,
          serviceType: 'outstation_daily',
          tripType: 'outstation',
          daysCount: 1,
          estimatedRate: 1500,
          indicativePrice: 1500,
          rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
        },
        {
          requestId: 'req_multi_1',
          trip: { pickup, stops: [stop1, stop2], destination },
        }
      );

      const rootDoc = mockStoredDocs.get('bookings/req_multi_1');
      const privDoc = mockStoredDocs.get('bookings/req_multi_1/private/trip');

      expect(rootDoc).toBeDefined();
      expect(rootDoc.stopAreas).toEqual(['Karad', 'Satara']);
      expect(rootDoc.stopsCount).toBe(2);
      expect(rootDoc.stops).toBeUndefined();
      expect(rootDoc.pickupLocation).toBe('Shahupuri');
      expect(booking.stopAreas).toEqual(['Karad', 'Satara']);

      expect(privDoc).toBeDefined();
      expect(privDoc.stops).toHaveLength(2);
      expect(privDoc.stops[0].address).toBe('ST Stand Road, Karad');
      expect(privDoc.stops[1].address).toBe('Powai Naka Circle, Satara');
      expect(privDoc.pickup.address).toBe('Plot 12, Shahupuri 3rd Lane, Kolhapur');
      expect(privDoc.destination.address).toBe('FC Road Main Gate, Shivajinagar, Pune');
    });

    test('legacy 2-point bookings remain backward compatible without stopAreas or stops', async () => {
      mockStoredDocs.set('users/drv_phase3', { role: 'driver', status: 'active' });

      const legacy = await BookingService.createBookingRequest(
        {
          customerId: 'cust_phase3',
          driverId: 'drv_phase3',
          date: '16 Dec 2026',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: pickup.area,
          serviceType: 'local_daily',
          tripType: 'local',
          daysCount: 1,
          estimatedRate: 1300,
          indicativePrice: 1300,
          rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
        },
        {
          requestId: 'req_legacy_1',
          trip: { pickup, destination },
        }
      );

      const rootDoc = mockStoredDocs.get('bookings/req_legacy_1');
      const privDoc = mockStoredDocs.get('bookings/req_legacy_1/private/trip');
      expect(rootDoc.stopAreas).toBeUndefined();
      expect(rootDoc.stopsCount).toBeUndefined();
      expect(privDoc.stops).toBeUndefined();
      expect(legacy.stopsCount).toBeUndefined();
    });
  });

  describe('4. Pre-Acceptance Privacy Guard in RequestDetails', () => {
    test('pre-acceptance driver cannot view exact trip locations and RequestDetails uses masked area labels', () => {
      expect(canViewExactTripLocation({ status: 'requested' }, 'driver')).toBe(false);
      expect(canViewExactTripLocation({ status: 'negotiating' }, 'driver')).toBe(false);
      expect(canViewExactTripLocation({ status: 'accepted' }, 'driver')).toBe(true);

      const src = fs.readFileSync(
        path.join(__dirname, '..', 'src', 'screens', 'driver', 'RequestDetails.tsx'),
        'utf8'
      );
      expect(src).toContain('canViewExactTripLocation(booking, \'driver\')');
      expect(src).toContain('canViewExact ? stop.address : stop.area');
      expect(src).toContain('booking.stopAreas');
    });
  });
});
