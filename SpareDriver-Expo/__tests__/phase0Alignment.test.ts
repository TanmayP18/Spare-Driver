import * as fs from 'fs';
import * as path from 'path';
import { translations, TranslationKey } from '../src/i18n/translations';
import { FEATURES } from '../src/config/features';
import { ChatService } from '../src/services/chatService';
import { ReviewService } from '../src/services/reviewService';
import { DriverService } from '../src/services/driverService';
import { NotificationService } from '../src/services/notificationService';
import { BookingService } from '../src/services/bookingService';
import { RateCardService } from '../src/services/rateCardService';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';

const mockStore = new Map<string, any>();

function mockBuildDocRef(...args: any[]) {
  if (args[0] && typeof args[0] === 'object' && args[0].collPath) {
    const id = args[1] || `auto_${mockStore.size + 1}`;
    return { id, path: `${args[0].collPath}/${id}` };
  }
  const segments = args.slice(1).map(String);
  return { id: segments[segments.length - 1], path: segments.join('/') };
}

function mockBuildCollRef(...args: any[]) {
  if (args[0] && typeof args[0] === 'object' && args[0].path && !args[0].collPath) {
    return { collPath: `${args[0].path}/${args[1]}` };
  }
  return { collPath: args.slice(1).map(String).join('/') };
}

const mockSetDoc = jest.fn(async (ref: any, data: any) => {
  mockStore.set(ref.path, { ...data });
});

const mockGetDoc = jest.fn(async (ref: any) => {
  const data = mockStore.get(ref.path);
  return {
    exists: () => data !== undefined,
    data: () => data,
    id: ref.id,
  };
});

const mockUpdateDoc = jest.fn(async (ref: any, updates: any) => {
  const cur = mockStore.get(ref.path) || {};
  mockStore.set(ref.path, { ...cur, ...updates });
});

const mockGetDocs = jest.fn(async (q: any) => {
  const collPath = q?.collPath || q?.coll?.collPath || '';
  const clauses = q?.clauses || (q?.whereClause ? [q.whereClause] : []);
  const rows: Array<{ id: string; data: any }> = [];
  for (const [docPath, data] of mockStore.entries()) {
    if (!docPath.startsWith(`${collPath}/`)) continue;
    const rest = docPath.slice(collPath.length + 1);
    if (rest.includes('/')) continue;
    const matches = clauses.every((c: any) => (c.op === '==' ? data[c.field] === c.val : true));
    if (matches) rows.push({ id: rest, data });
  }
  return {
    empty: rows.length === 0,
    size: rows.length,
    docs: rows.map((r) => ({ id: r.id, data: () => r.data, exists: () => true })),
  };
});

const mockRunTransaction = jest.fn(async (_db: any, fn: (tx: any) => Promise<any>) => {
  const tx = {
    get: async (ref: any) => mockGetDoc(ref),
    set: (ref: any, data: any) => {
      mockStore.set(ref.path, { ...data });
    },
    update: (ref: any, updates: any) => {
      const cur = mockStore.get(ref.path) || {};
      mockStore.set(ref.path, { ...cur, ...updates });
    },
  };
  return fn(tx);
});

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: (...args: any[]) => mockBuildCollRef(...args),
  doc: (...args: any[]) => mockBuildDocRef(...args),
  setDoc: (ref: any, data: any) => mockSetDoc(ref, data),
  getDoc: (ref: any) => mockGetDoc(ref),
  getDocs: (q: any) => mockGetDocs(q),
  updateDoc: (ref: any, updates: any) => mockUpdateDoc(ref, updates),
  query: (coll: any, ...clauses: any[]) => ({ coll, clauses }),
  where: (field: string, op: string, val: any) => ({ field, op, val }),
  orderBy: jest.fn(),
  onSnapshot: jest.fn(),
  writeBatch: jest.fn(),
  deleteDoc: jest.fn(),
  runTransaction: (db: any, fn: any) => mockRunTransaction(db, fn),
}));

let mockActiveUser = { uid: 'cust_1', displayName: 'Customer One' };

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    get currentUser() {
      return mockActiveUser;
    },
  })),
}));

describe('Phase 0 Alignment: UI Hygiene, Negotiation, Reviews, Notifications & Private Trip', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
    mockActiveUser = { uid: 'cust_1', displayName: 'Customer One' };
  });

  test('TranslationKey type export, approxKm {km} interpolation, and RegisterFormScreen localization wiring', () => {
    const key: TranslationKey = 'approxKm';
    expect(translations[key].en).toContain('{km}');
    expect(translations[key].mr).toContain('{km}');
    expect(translations[key].hi).toContain('{km}');

    const bookingReviewSrc = fs.readFileSync(
      path.join(__dirname, '..', 'src', 'screens', 'customer', 'BookingReview.tsx'),
      'utf8'
    );
    expect(bookingReviewSrc).toContain("t('approxKm', { km:");
    expect(bookingReviewSrc).not.toContain("t('approxKm', { distance:");

    const registerSrc = fs.readFileSync(
      path.join(__dirname, '..', 'src', 'screens', 'auth', 'RegisterFormScreen.tsx'),
      'utf8'
    );
    expect(registerSrc).toContain("t('platformStandardRatesApply')");
    expect(registerSrc).toContain("t('platformStandardRatesSummary', {");
    expect(registerSrc).toContain("t('allDriversStandardRatesNote')");
    expect(registerSrc).toContain("from 'react-native-safe-area-context'");
  });

  test('ChatService rejects proposals on accepted bookings and preserves estimatedRate on offer accept', async () => {
    mockStore.set('bookings/b_accepted', {
      id: 'b_accepted',
      customerId: 'cust_1',
      driverId: 'drv_1',
      date: '2026-12-10',
      status: 'accepted',
      estimatedRate: 1300,
      agreedPrice: 1300,
    });

    await expect(
      ChatService.proposePrice({
        bookingId: 'b_accepted',
        amount: 1100,
        proposedBy: 'customer',
        proposedByName: 'Customer One',
      })
    ).rejects.toThrow(/Cannot negotiate price on a accepted booking/i);

    mockStore.set('bookings/b_neg', {
      id: 'b_neg',
      customerId: 'cust_1',
      driverId: 'drv_1',
      date: '2026-12-11',
      startDate: '2026-12-11',
      endDate: '2026-12-11',
      startTime: '09:00 AM',
      durationHours: 8,
      status: 'negotiating',
      estimatedRate: 1300,
      indicativePrice: 1300,
      currentOffer: {
        id: 'offer_1',
        bookingId: 'b_neg',
        amount: 1450,
        proposedBy: 'driver',
        status: 'pending',
        createdAt: '2026-12-04T10:00:00Z',
      },
      negotiationHistory: [
        {
          id: 'offer_1',
          bookingId: 'b_neg',
          amount: 1450,
          proposedBy: 'driver',
          status: 'pending',
          createdAt: '2026-12-04T10:00:00Z',
        },
      ],
    });

    const res = await ChatService.respondToOffer({
      bookingId: 'b_neg',
      response: 'accept',
      responderRole: 'customer',
      responderName: 'Customer One',
    });

    expect(res).toMatchObject({ status: 'accept', agreedPrice: 1450 });
    const updatedBooking = mockStore.get('bookings/b_neg');
    expect(updatedBooking.status).toBe('awaiting_confirmation_payment');
    expect(updatedBooking.escrowStatus).toBe('pending_payment');
    expect(updatedBooking.agreedPrice).toBe(1450);
    expect(updatedBooking.agreedVia).toBe('negotiated');
    expect(updatedBooking.estimatedRate).toBe(1300);
  });

  test('ReviewService writes deterministic ${bookingId}_${reviewerUid} ID and DriverService maps actual reviewCount', async () => {
    mockStore.set('users/drv_1', {
      id: 'drv_1',
      role: 'driver',
      name: 'Ramesh',
      rating: 5.0,
      completedTrips: 7,
      reviewCount: 1,
    });
    mockStore.set('bookings/bk_99', {
      id: 'bk_99',
      customerId: 'cust_1',
      driverId: 'drv_1',
      status: 'completed',
      completedAt: '2026-01-05T10:00:00.000Z', // past the 48h blind window
    });

    const review = await ReviewService.submitReview('bk_99', 4, 'Smooth highway drive');

    expect(review.id).toBe('bk_99_cust_1');
    expect(mockStore.get('reviews/bk_99_cust_1')).toMatchObject({
      id: 'bk_99_cust_1',
      bookingId: 'bk_99',
      reviewerUid: 'cust_1',
      revieweeUid: 'drv_1',
      rating: 4,
    });

    const updatedDriver = mockStore.get('users/drv_1');
    expect(updatedDriver.reviewCount).toBe(2);
    expect(updatedDriver.completedTrips).toBe(7);

    const mappedDriver = await DriverService.getDriverById('drv_1');
    // Live rating comes from the one real review record, not the stored aggregate.
    expect(mappedDriver?.reviewCount).toBe(1);
    expect(mappedDriver?.avgRating).toBe(4);

    await expect(ReviewService.submitReview('bk_99', 5, 'Duplicate')).rejects.toThrow(
      /already reviewed/i
    );
  });

  test('NotificationService sets both bookingId and relatedBookingId for rules compatibility', async () => {
    await NotificationService.createNotification({
      recipientUid: 'drv_1',
      type: 'new_booking',
      title: 'New Booking Request',
      message: 'Request for 2026-12-12',
      relatedBookingId: 'bk_123',
    });

    const createdNotifs = Array.from(mockStore.entries()).filter(([k]) => k.startsWith('notifications/'));
    expect(createdNotifs).toHaveLength(1);
    expect(createdNotifs[0][1].bookingId).toBe('bk_123');
    expect(createdNotifs[0][1].relatedBookingId).toBe('bk_123');
  });

  test('FEATURES.privateTripDetails is enabled, isolated on creation, and wired in DriverBookingDetails', async () => {
    expect(FEATURES.privateTripDetails).toBe(true);

    jest.spyOn(RateCardService, 'getRateCardForBooking').mockResolvedValue(DEFAULT_STANDARD_RATE_CARD);
    mockStore.set('users/drv_1', { id: 'drv_1', role: 'driver', status: 'active' });

    const created = await BookingService.createBookingRequest(
      {
        customerId: 'cust_1',
        driverId: 'drv_1',
        date: '2026-12-15',
        startDate: '2026-12-15',
        endDate: '2026-12-15',
        daysCount: 1,
        tripType: 'local',
        startTime: '09:00 AM',
        durationHours: 8,
        pickupLocation: 'Tarabai Park, Kolhapur',
        serviceType: 'local_daily',
        estimatedRate: 1300,
      },
      {
        trip: {
          pickup: {
            area: 'Tarabai Park',
            address: 'Flat 12, Lotus Residency, Tarabai Park, Kolhapur',
            lat: 16.705,
            lng: 74.2433,
            source: 'places',
          },
          destination: {
            area: 'Rankala Lake',
            address: 'Rankala Lake East Gate, Kolhapur',
            lat: 16.6901,
            lng: 74.2123,
            source: 'places',
          },
        },
      }
    );

    const savedBooking = mockStore.get(`bookings/${created.id}`);
    expect(savedBooking.hasPrivateTripDetails).toBe(true);
    expect(savedBooking.pickupLocation).toBe('Tarabai Park');

    const privateDoc = await BookingService.getPrivateTripDetails(created.id);
    expect(privateDoc?.pickup?.address).toBe('Flat 12, Lotus Residency, Tarabai Park, Kolhapur');
    expect(privateDoc?.destination?.address).toBe('Rankala Lake East Gate, Kolhapur');

    const driverBookingDetailsSrc = fs.readFileSync(
      path.join(__dirname, '..', 'src', 'screens', 'driver', 'DriverBookingDetails.tsx'),
      'utf8'
    );
    expect(driverBookingDetailsSrc).toContain('BookingService.getPrivateTripDetails');
    expect(driverBookingDetailsSrc).toContain('privateTrip?.pickup?.address || booking.pickupLocation');
  });
});
