import { BookingService, sanitizeForFirestore } from '../src/services/bookingService';
import { RateCardService } from '../src/services/rateCardService';
import { NotificationService } from '../src/services/notificationService';
import { DEFAULT_STANDARD_RATE_CARD } from '../src/utils/pricingUtils';
import { Booking } from '../src/types';

// In-memory mock database for testing
const mockDocsMap = new Map<string, any>();
const mockSetDoc = jest.fn(async (docRef: any, data: any) => {
  // Simulate strict Firestore check: undefined values are prohibited in Firestore!
  const checkUndefined = (val: any, path: string = ''): void => {
    if (val === undefined) {
      throw new Error(`FirebaseError: Function setDoc() called with invalid data. Unsupported field value: undefined (found in field ${path})`);
    }
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      for (const [k, v] of Object.entries(val)) {
        checkUndefined(v, path ? `${path}.${k}` : k);
      }
    }
  };
  checkUndefined(data);
  mockDocsMap.set(docRef.id, { ...data, id: docRef.id });
});

const mockGetDoc = jest.fn(async (docRef: any) => {
  const data = mockDocsMap.get(docRef.id);
  return {
    exists: () => !!data,
    data: () => data,
    id: docRef.id,
  };
});

const mockGetDocs = jest.fn(async (queryObj: any) => {
  let docs = Array.from(mockDocsMap.values());
  if (queryObj && queryObj.whereClause) {
    const { field, op, val } = queryObj.whereClause;
    if (op === '==') {
      docs = docs.filter(d => d[field] === val);
    }
  }
  return {
    docs: docs.map(d => ({
      id: d.id,
      data: () => d,
      exists: () => true,
    })),
    size: docs.length,
    empty: docs.length === 0,
  };
});

let mockDocCounter = 1;
const mockDoc = jest.fn((...args: any[]) => {
  let path = '';
  let id = '';
  if (args[0] && typeof args[0] === 'object' && args[0].name) {
    // doc(collection(db, 'bookings'))
    id = args[1] || `${args[0].name}_doc_${mockDocCounter++}`;
    path = `${args[0].name}/${id}`;
  } else {
    // doc(db, 'collection', 'id')
    id = args[2] || `doc_${mockDocCounter++}`;
    path = args.slice(1).join('/');
  }
  return { id, path };
});

const mockCollection = jest.fn((_db: any, name: string) => ({ name }));
const mockQuery = jest.fn((coll: any, whereClause: any) => ({ coll, whereClause }));
const mockWhere = jest.fn((field: string, op: string, val: any) => ({ field, op, val }));

const mockGetDocsFromServer = jest.fn((queryObj: any) => mockGetDocs(queryObj));

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: (db: unknown, name: string) => mockCollection(db, name),
  doc: (...args: any[]) => mockDoc(...args),
  setDoc: (docRef: any, data: any) => mockSetDoc(docRef, data),
  getDoc: (docRef: any) => mockGetDoc(docRef),
  getDocs: (queryObj: any) => mockGetDocs(queryObj),
  getDocsFromServer: (queryObj: any) => mockGetDocsFromServer(queryObj),
  updateDoc: jest.fn(),
  query: (coll: any, whereClause: any) => mockQuery(coll, whereClause),
  where: (field: string, op: string, val: any) => mockWhere(field, op, val),
  writeBatch: jest.fn(),
  runTransaction: jest.fn(),
  deleteDoc: jest.fn(),
}));

let mockCurrentUser: { uid: string; displayName?: string } | null = {
  uid: 'customer_uid_100',
  displayName: 'Priya Sharma',
};

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    get currentUser() {
      return mockCurrentUser;
    },
  })),
}));

describe('Booking Request Critical Bug Fix & Flow Verification', () => {
  const defaultSetDoc = async (docRef: any, data: any) => {
    const checkUndefined = (val: any, path: string = ''): void => {
      if (val === undefined) {
        throw new Error(`FirebaseError: Function setDoc() called with invalid data. Unsupported field value: undefined (found in field ${path})`);
      }
      if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
        for (const [k, v] of Object.entries(val)) {
          checkUndefined(v, path ? `${path}.${k}` : k);
        }
      }
    };
    checkUndefined(data);
    mockDocsMap.set(docRef.id, { ...data, id: docRef.id });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockDocsMap.clear();
    mockDocCounter = 1;
    mockSetDoc.mockImplementation(defaultSetDoc);
    mockCurrentUser = {
      uid: 'customer_uid_100',
      displayName: 'Priya Sharma',
    };
  });

  describe('1. Data Sanitization (Preventing Firestore "undefined" Crashes)', () => {
    test('removes all top-level undefined properties', () => {
      const raw = {
        customerId: 'cust_123',
        driverId: 'drv_456',
        estimatedReturnTime: undefined,
        distanceKm: undefined,
        foodArrangement: undefined,
        foodAllowanceAmount: undefined,
        pickupLocation: 'Shivaji Nagar, Pune',
      };

      const cleaned = sanitizeForFirestore(raw);

      expect(cleaned).toEqual({
        customerId: 'cust_123',
        driverId: 'drv_456',
        pickupLocation: 'Shivaji Nagar, Pune',
      });
      expect(cleaned).not.toHaveProperty('estimatedReturnTime');
      expect(cleaned).not.toHaveProperty('distanceKm');
      expect(cleaned).not.toHaveProperty('foodArrangement');
      expect(cleaned).not.toHaveProperty('foodAllowanceAmount');
    });

    test('recursively removes nested undefined properties', () => {
      const raw = {
        id: 'book_1',
        rateCardSnapshot: {
          dailyRateLocal: 800,
          dailyRateOutstation: 1000,
          multiDayDiscountDailyRate: undefined,
          termsAndConditions: undefined,
        },
      };

      const cleaned = sanitizeForFirestore(raw);

      expect(cleaned.rateCardSnapshot).toEqual({
        dailyRateLocal: 800,
        dailyRateOutstation: 1000,
      });
      expect(cleaned.rateCardSnapshot).not.toHaveProperty('multiDayDiscountDailyRate');
      expect(cleaned.rateCardSnapshot).not.toHaveProperty('termsAndConditions');
    });

    test('preserves valid zero, false, empty string, array, and date values', () => {
      const raw = {
        daysCount: 0,
        isMultiDay: false,
        additionalRequirements: '',
        nullField: null,
        tags: ['urgent', 'local'],
      };

      const cleaned = sanitizeForFirestore(raw);

      expect(cleaned.daysCount).toBe(0);
      expect(cleaned.isMultiDay).toBe(false);
      expect(cleaned.additionalRequirements).toBe('');
      expect(cleaned.nullField).toBeNull();
      expect(cleaned.tags).toEqual(['urgent', 'local']);
    });
  });

  describe('2. Validation & Authentication Fail-Safes', () => {
    test('rejects booking creation when customer ID is missing or unknown', async () => {
      await expect(
        BookingService.createBookingRequest({
          customerId: '',
          driverId: 'driver_456',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Pune Station',
          serviceType: 'local_daily',
          estimatedRate: 800,
        })
      ).rejects.toThrow('User authentication required');

      await expect(
        BookingService.createBookingRequest({
          customerId: 'unknown',
          driverId: 'driver_456',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Pune Station',
          serviceType: 'local_daily',
          estimatedRate: 800,
        })
      ).rejects.toThrow('User authentication required');
    });

    test('rejects booking creation when driver ID is missing', async () => {
      await expect(
        BookingService.createBookingRequest({
          customerId: 'customer_uid_100',
          driverId: '',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Pune Station',
          serviceType: 'local_daily',
          estimatedRate: 800,
        })
      ).rejects.toThrow('No driver selected');
    });

    test('rejects booking creation when trip date is missing', async () => {
      await expect(
        BookingService.createBookingRequest({
          customerId: 'customer_uid_100',
          driverId: 'driver_456',
          date: '',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Pune Station',
          serviceType: 'local_daily',
          estimatedRate: 800,
        })
      ).rejects.toThrow('Trip date is required');
    });

    test('rejects booking creation when pickup location is missing', async () => {
      await expect(
        BookingService.createBookingRequest({
          customerId: 'customer_uid_100',
          driverId: 'driver_456',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: '',
          serviceType: 'local_daily',
          estimatedRate: 800,
        })
      ).rejects.toThrow('Pickup location is required');
    });
  });

  describe('3. Successful Booking Request Lifecycle', () => {
    test('creates booking with requested status, timestamps, and rate card snapshot without throwing on undefined fields', async () => {
      const payload: Omit<Booking, 'id' | 'status'> = {
        customerId: 'customer_uid_100',
        customerName: 'Priya Sharma',
        driverId: 'driver_789',
        date: '2026-10-25',
        startDate: '2026-10-25',
        endDate: '2026-10-25',
        isMultiDay: false,
        daysCount: 1,
        tripType: 'local',
        destination: 'Local',
        startTime: '09:00 AM',
        estimatedPickupTime: '09:00 AM',
        estimatedReturnTime: undefined, // Simulates optional field not filled
        distanceKm: undefined,          // Simulates optional field not filled
        foodArrangement: undefined,     // Simulates optional field not filled
        foodAllowanceAmount: undefined, // Simulates optional field not filled
        accommodation: undefined,       // Simulates optional field not filled
        additionalRequirements: undefined,
        durationHours: 8,
        pickupLocation: 'Koregaon Park, Pune',
        serviceType: 'local_daily',
        indicativePrice: 1300,
        estimatedRate: 1300,
      };

      const result = await BookingService.createBookingRequest(payload);

      // Verify the returned booking
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.status).toBe('requested');
      expect(result.customerId).toBe('customer_uid_100');
      expect(result.driverId).toBe('driver_789');
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
      expect(result.rateCardSnapshot).toBeDefined();
      expect(result.rateCardSnapshot?.dailyRateLocal).toBe(800);
      expect(result.foodAllowanceAmount).toBe(500);
      expect(result.indicativePrice).toBe(1300);

      // Verify what was stored in mock Firestore
      expect(mockDocsMap.has(result.id)).toBe(true);
      const storedBooking = mockDocsMap.get(result.id);
      expect(storedBooking).toBeDefined();
      expect(storedBooking.status).toBe('requested');
      expect(storedBooking.pickupLocation).toBe('Koregaon Park, Pune');
      // Proved: Stored document does NOT have undefined fields
      expect(storedBooking).not.toHaveProperty('estimatedReturnTime');
      expect(storedBooking).not.toHaveProperty('distanceKm');
    });
  });

  describe('4. Firestore Errors & Rejection Handling', () => {
    test('propagates Firestore permission-denied error without leaving hanging promises', async () => {
      mockSetDoc.mockImplementation(async (docRef: any, data: any) => {
        if (docRef.path && docRef.path.includes('bookings')) {
          const err = new Error('The caller does not have permission to execute the specified operation.');
          (err as any).code = 'firestore/permission-denied';
          throw err;
        }
        mockDocsMap.set(docRef.id, { ...data, id: docRef.id });
      });

      await expect(
        BookingService.createBookingRequest({
          customerId: 'customer_uid_100',
          driverId: 'driver_789',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Deccan Gymkhana, Pune',
          serviceType: 'local_daily',
          estimatedRate: 1300,
          rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
        })
      ).rejects.toThrow('The caller does not have permission');
    });

    test('propagates network connection failure without crashing the runtime', async () => {
      mockSetDoc.mockImplementation(async (docRef: any, data: any) => {
        if (docRef.path && docRef.path.includes('bookings')) {
          const err = new Error('A network error (such as timeout, interrupted connection or unreachable host) has occurred.');
          (err as any).code = 'firestore/unavailable';
          throw err;
        }
        mockDocsMap.set(docRef.id, { ...data, id: docRef.id });
      });

      await expect(
        BookingService.createBookingRequest({
          customerId: 'customer_uid_100',
          driverId: 'driver_789',
          date: '2026-10-25',
          startTime: '09:00 AM',
          durationHours: 8,
          pickupLocation: 'Hadapsar, Pune',
          serviceType: 'local_daily',
          estimatedRate: 1300,
          rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
        })
      ).rejects.toThrow('A network error');
    });
  });

  describe('5. Driver Request Discoverability & Query Integrity', () => {
    test('ensures newly created request is discoverable by the assigned driver and excluded from other drivers', async () => {
      // Create request for Driver A
      const bookingA = await BookingService.createBookingRequest({
        customerId: 'customer_uid_100',
        customerName: 'Priya Sharma',
        driverId: 'driver_A',
        date: '2026-10-26',
        startTime: '10:00 AM',
        durationHours: 8,
        pickupLocation: 'Bavdhan, Pune',
        serviceType: 'local_daily',
        estimatedRate: 1300,
      });

      // Create request for Driver B
      const bookingB = await BookingService.createBookingRequest({
        customerId: 'customer_uid_100',
        customerName: 'Priya Sharma',
        driverId: 'driver_B',
        date: '2026-10-27',
        startTime: '08:00 AM',
        durationHours: 8,
        pickupLocation: 'Viman Nagar, Pune',
        serviceType: 'local_daily',
        estimatedRate: 1300,
      });

      // Query requests as Driver A
      const driverARequests = await BookingService.getDriverRequests('driver_A');
      expect(driverARequests.length).toBe(1);
      expect(driverARequests[0].id).toBe(bookingA.id);
      expect(driverARequests[0].status).toBe('requested');
      expect(driverARequests[0].driverId).toBe('driver_A');

      // Query requests as Driver B
      const driverBRequests = await BookingService.getDriverRequests('driver_B');
      expect(driverBRequests.length).toBe(1);
      expect(driverBRequests[0].id).toBe(bookingB.id);
      expect(driverBRequests[0].status).toBe('requested');
      expect(driverBRequests[0].driverId).toBe('driver_B');

      // Query requests as Driver C (who has no requests)
      const driverCRequests = await BookingService.getDriverRequests('driver_C');
      expect(driverCRequests.length).toBe(0);
    });
  });

  describe('6. RateCardService Fallback & Timeout Protection', () => {
    test('returns cached standard rates immediately on Firestore timeout or failure', async () => {
      let timer: any;
      mockGetDoc.mockImplementationOnce(async (docRef: any) => {
        // Return a promise that resolves after 200ms
        await new Promise<void>(resolve => {
          timer = setTimeout(resolve, 200);
        });
        return { exists: () => false, data: () => undefined, id: docRef?.id || 'rate_card' };
      });

      const start = Date.now();
      const card = await RateCardService.getRateCard(20); // 20ms test timeout
      const elapsed = Date.now() - start;

      clearTimeout(timer);
      expect(card).toBeDefined();
      expect(card.dailyRateLocal).toBe(800);
      expect(card.dailyRateOutstation).toBe(1000);
      expect(elapsed).toBeLessThan(150); // Proves it didn't wait 200ms
    });
  });

  describe('7. Loading State & Duplicate Click Prevention Logic', () => {
    test('simulates UI double-click guard: drops duplicate rapid calls while first call is in flight', async () => {
      let isSubmitting = false;
      const isSubmittingRef = { current: false };
      let executionCount = 0;

      const simulateSubmitButtonPress = async () => {
        if (isSubmitting || isSubmittingRef.current) {
          return { dropped: true };
        }
        isSubmittingRef.current = true;
        isSubmitting = true;

        try {
          executionCount++;
          // Simulate network flight time
          await new Promise<void>(resolve => setTimeout(resolve, 20));
          return { dropped: false, success: true };
        } finally {
          isSubmitting = false;
          isSubmittingRef.current = false;
        }
      };

      // Customer taps twice rapidly in parallel
      const [res1, res2] = await Promise.all([
        simulateSubmitButtonPress(),
        simulateSubmitButtonPress(),
      ]);

      expect(executionCount).toBe(1);
      // One request proceeded, the second was cleanly dropped
      expect(res1.dropped ? res2.dropped : res1.dropped).toBe(false);
      expect(res1.dropped ? res1.dropped : res2.dropped).toBe(true);

      // Loading state is cleanly reset to false
      expect(isSubmitting).toBe(false);
      expect(isSubmittingRef.current).toBe(false);
    });

    test('simulates UI failure cleanup: always resets loading state in finally block to permit user retry', async () => {
      let isSubmitting = false;
      const isSubmittingRef = { current: false };
      let caughtError: any = null;

      const simulateFailingSubmit = async () => {
        if (isSubmitting || isSubmittingRef.current) return;
        isSubmittingRef.current = true;
        isSubmitting = true;

        try {
          throw new Error('Network timeout during booking submission');
        } catch (e: any) {
          caughtError = e;
        } finally {
          isSubmitting = false;
          isSubmittingRef.current = false;
        }
      };

      await simulateFailingSubmit();

      expect(caughtError).toBeDefined();
      expect(caughtError.message).toBe('Network timeout during booking submission');
      // Crucial verification: button is NOT stuck on "Sending request..."
      expect(isSubmitting).toBe(false);
      expect(isSubmittingRef.current).toBe(false);
    });
  });

  describe('a booking write that hangs', () => {
    const payload = {
      customerId: 'customer_uid_100',
      driverId: 'drv_slow',
      date: '25 Dec 2030',
      startTime: '09:00 AM',
      durationHours: 8,
      pickupLocation: 'Shahupuri',
      tripType: 'local',
      rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
    } as Omit<Booking, 'id' | 'status'>;
    const send = (requestId: string) =>
      BookingService.createBookingRequest(payload, { requestId, writeTimeoutMs: 20 });
    const hangOnce = (saveFirst: boolean) =>
      mockSetDoc.mockImplementationOnce((ref: any, data: any) => {
        if (saveFirst) mockDocsMap.set(ref.id, data);
        return new Promise(() => {});
      });

    test('ends with "not saved" when the server does not have it', async () => {
      hangOnce(false);
      await expect(send('slow_1')).rejects.toMatchObject({ code: 'booking_not_saved' });
    });

    test('succeeds when the server has it after all', async () => {
      hangOnce(true);
      await expect(send('slow_2')).resolves.toMatchObject({ id: 'slow_2', status: 'requested' });
    });

    test('says the outcome is unknown when the server cannot be reached, never "not saved"', async () => {
      hangOnce(false);
      mockGetDocsFromServer.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
      await expect(send('slow_3')).rejects.toMatchObject({ code: 'booking_outcome_unknown' });
    });
  });

  describe('5th-trip loyalty waiver', () => {
    const seedCompletedTrips = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        mockDocsMap.set(`done_${i}`, { id: `done_${i}`, customerId: 'customer_uid_100', driverId: 'drv_old', status: 'completed', date: '1 Jan 2026' });
      }
    };
    const send = (extra: Partial<Booking> = {}) =>
      BookingService.createBookingRequest({
        customerId: 'customer_uid_100',
        driverId: 'drv_loyal',
        date: '25 Dec 2030',
        startTime: '09:00 AM',
        durationHours: 8,
        pickupLocation: 'Shahupuri',
        tripType: 'local',
        rateCardSnapshot: DEFAULT_STANDARD_RATE_CARD,
        ...extra,
      } as Omit<Booking, 'id' | 'status'>);

    test('stores the waiver on the 5th booking even when the screen did not claim it', async () => {
      seedCompletedTrips(4);
      expect(await send()).toMatchObject({ platformFeeWaived: true, loyaltyWaiverReason: 'fifth_trip_milestone' });
    });

    test('stores no waiver fields on other trips and rejects an outdated claim', async () => {
      seedCompletedTrips(5);
      const booking = await send();
      expect(booking.platformFeeWaived).toBeUndefined();
      expect(mockDocsMap.get(booking.id)).not.toHaveProperty('platformFeeWaived');
      await expect(send({ driverId: 'drv_two', platformFeeWaived: true })).rejects.toMatchObject({ code: 'loyalty_changed' });
    });
  });
});
