/**
 * Multi-role lifecycles through the real services and utilities. Only the Firestore transport, the
 * signed-in user and the clock are replaced; firestore.rules has its own end-to-end emulator suite
 * in scripts/test_firestore_e2e_emulator.js.
 */
const mockSession = { uid: '' };
const mockStore = new Map<string, any>();
const mockCache = new Map<string, string>();

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => ({
    get currentUser() {
      const uid = mockSession.uid;
      return uid ? { uid, email: `${uid}@example.test`, displayName: uid, getIdToken: async () => 't', delete: async () => {} } : null;
    },
  }),
  createUserWithEmailAndPassword: async () => ({ user: { uid: mockSession.uid, delete: async () => {} } }),
  signOut: async () => {},
}));
jest.mock('@react-native-google-signin/google-signin', () => ({ GoogleSignin: {}, statusCodes: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (k: string) => mockCache.get(k) ?? null,
  setItem: async (k: string, v: string) => { mockCache.set(k, v); },
  removeItem: async (k: string) => { mockCache.delete(k); },
}));
/** In-memory Firestore: copies on read and write, and refuses what the native SDK refuses. */
jest.mock('@react-native-firebase/firestore', () => {
  let ids = 0;
  let lock: Promise<unknown> = Promise.resolve();
  const op = (kind: string, value?: unknown) => ({ __op: kind, value });
  const copy = (v: any, at = 'document'): any => {
    if (v === undefined) throw new Error(`Unsupported field value: undefined (${at})`);
    if (Array.isArray(v)) return v.map((x, i) => copy(x, `${at}[${i}]`));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x, `${at}.${k}`)]));
    return v;
  };
  const doc = (parent: any, ...rest: string[]) => {
    const path = [parent.path, ...rest].filter(Boolean).join('/');
    const full = parent.kind === 'collection' && rest.length === 0 ? `${path}/auto${++ids}` : path;
    return { kind: 'doc', path: full, id: full.split('/').pop()! };
  };
  const collection = (parent: any, ...rest: string[]) => ({ kind: 'collection', path: [parent.path, ...rest].filter(Boolean).join('/'), filters: [] as any[] });
  const snapshot = (ref: any) => {
    const data = mockStore.get(ref.path);
    return { id: ref.id, ref, exists: () => data !== undefined, data: () => (data === undefined ? undefined : copy(data)) };
  };
  const set = (ref: any, data: any) => { mockStore.set(ref.path, copy(data)); };
  const update = (ref: any, data: any) => {
    const next = mockStore.get(ref.path);
    if (!next) throw Object.assign(new Error(`No document to update: ${ref.path}`), { code: 'firestore/not-found' });
    const merged = { ...next };
    for (const [k, v] of Object.entries<any>(data)) {
      const list = merged[k] ?? [];
      if (v?.__op === 'delete') delete merged[k];
      else if (v?.__op === 'union') merged[k] = [...list.filter((x: any) => x !== v.value), v.value];
      else if (v?.__op === 'remove') merged[k] = list.filter((x: any) => x !== v.value);
      else merged[k] = copy(v, k);
    }
    mockStore.set(ref.path, merged);
  };
  const run = (q: any) => {
    const depth = q.path.split('/').length + 1;
    let docs = [...mockStore.keys()]
      .filter((p) => p.startsWith(`${q.path}/`) && p.split('/').length === depth)
      .map((path) => snapshot({ kind: 'doc', path, id: path.split('/').pop() }));
    for (const f of q.filters) {
      if (f.limit) docs = docs.slice(0, f.limit);
      else if (f.op) docs = docs.filter((d) => (f.op === 'in' ? f.value.includes(d.data()[f.field]) : d.data()[f.field] === f.value));
    }
    return { docs, size: docs.length, empty: docs.length === 0 };
  };
  const writer = () => {
    const writes: (() => void)[] = [];
    const add = (fn: any) => (ref: any, data?: any) => { writes.push(() => fn(ref, data)); };
    const flush = () => {
      const before = new Map(mockStore);
      try {
        writes.forEach((w) => w());
      } catch (e) {
        mockStore.clear();
        before.forEach((v, k) => mockStore.set(k, v));
        throw e;
      }
    };
    return { api: { set: add(set), update: add(update), delete: add((ref: any) => mockStore.delete(ref.path)) }, flush };
  };
  return {
    getFirestore: () => ({ kind: 'db', path: '' }),
    doc,
    collection,
    query: (c: any, ...filters: any[]) => ({ ...c, filters: [...c.filters, ...filters] }),
    where: (field: string, operator: string, value: unknown) => ({ field, op: operator, value }),
    limit: (n: number) => ({ limit: n }),
    orderBy: () => ({}),
    deleteField: () => op('delete'),
    arrayUnion: (v: unknown) => op('union', v),
    arrayRemove: (v: unknown) => op('remove', v),
    getDoc: async (ref: any) => snapshot(ref),
    getDocs: async (q: any) => run(q),
    getDocsFromServer: async (q: any) => run(q),
    getCountFromServer: async (q: any) => ({ data: () => ({ count: run(q).size }) }),
    setDoc: async (ref: any, data: any) => set(ref, data),
    updateDoc: async (ref: any, data: any) => update(ref, data),
    deleteDoc: async (ref: any) => { mockStore.delete(ref.path); },
    addDoc: async (c: any, data: any) => { const ref = doc(c); set(ref, data); return ref; },
    writeBatch: () => { const w = writer(); return { ...w.api, commit: async () => w.flush() }; },
    // Transactions run one after another, which is what Firestore's retries amount to.
    runTransaction: (_db: any, body: any) => {
      const attempt = lock.then(async () => {
        const w = writer();
        const result = await body({ ...w.api, get: async (ref: any) => snapshot(ref) });
        w.flush();
        return result;
      });
      lock = attempt.catch(() => {});
      return attempt;
    },
    onSnapshot: (target: any, next: any) => { next(target.kind === 'doc' ? snapshot(target) : run(target)); return () => {}; },
  };
});

import { AdminService } from '../src/services/adminService';
import { AuthService } from '../src/services/authService';
import { BookingService } from '../src/services/bookingService';
import { ChatService } from '../src/services/chatService';
import { CustomerRetentionService } from '../src/services/customerRetentionService';
import { CustomerVerificationService } from '../src/services/customerVerificationService';
import { DriverService } from '../src/services/driverService';
import { OutstationGateService } from '../src/services/outstationGateService';
import { ReferenceService } from '../src/services/referenceService';
import { ReviewService } from '../src/services/reviewService';
import { TravelCompanyService } from '../src/services/travelCompanyService';
import { TripCreditService } from '../src/services/tripCreditService';
import { TwoWayReviewService } from '../src/services/twoWayReviewService';
import { UserPrivateService } from '../src/services/userPrivateService';
import type { Booking } from '../src/types';
import { buildConfirmedTermsSummary, getChatPhase } from '../src/utils/chatModeUtils';
import { evaluateCustomerTrustTiers } from '../src/utils/customerTrustUtils';
import { evaluateDriverBoostStatus } from '../src/utils/driverBoostUtils';
import { computeSmoothedRating } from '../src/utils/driverReviewRatings';
import { getExpectedStartTripOtp, verifyStartTripOtp } from '../src/utils/handoverSafetyUtils';
import { buildCustomerConsentFields } from '../src/utils/legalTermsContent';
import { buildLiveTrackingUrl, createLiveShareSession } from '../src/utils/liveTrackingUtils';
import { calculateLiveTripMeter } from '../src/utils/liveTripMeterUtils';
import { manualLocation } from '../src/utils/locationUtils';
import { calculateMonthlyEarningsSummary } from '../src/utils/pdfReportGenerator';
import { buildReputationInput, computeReputation } from '../src/utils/reputationEngine';
import { buildPriorityBackupSearchParams, evaluateCustomerLoyalty } from '../src/utils/retentionAndLoyaltyUtils';
import { addTrustedContact, loadTrustedContacts, saveTrustedContacts } from '../src/utils/safetyShareUtils';
import { buildEmergencyContactWhatsAppUrl } from '../src/utils/safetySuiteUtils';
import { formatIsoToDisplay } from '../src/utils/scheduleUtils';
import { computeMonthlySettlementLedger, evaluateTravelVolumeWaiver, filterBroadcastsForDriver, getISTMonthKey } from '../src/utils/travelCompanyUtils';
import { isDriverVerifiedForPayouts } from '../src/utils/upiUtils';

// --- World ----------------------------------------------------------------------------------------

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(400)}`;
const ADMIN = 'admin';
let phones = 9800000000;

const advance = (ms: number) => { jest.setSystemTime(Date.now() + ms); };
const isoDay = (days = 0) => new Date(Date.now() + 5.5 * HOUR + days * DAY).toISOString().slice(0, 10);
const as = async <T>(uid: string, task: () => Promise<T>): Promise<T> => {
  mockSession.uid = uid;
  return task();
};
const stored = (path: string) => mockStore.get(path);
const booking = (id: string) => stored(`bookings/${id}`) as Booking;
const code = (task: Promise<unknown>) => task.then(() => 'succeeded', (e) => e.code ?? e.message);

const signUp = (uid: string, role: 'customer' | 'driver') => {
  phones += 1;
  const data = { fullName: uid, phone: String(phones), phoneVerified: true, email: `${uid}@example.test`, password: 'x' };
  return as(uid, () => (role === 'driver' ? AuthService.registerDriver(data) : AuthService.registerCustomer(data)));
};
const submission = (uid: string) => ({
  photoUrl: 'https://example.test/p.jpg', drivingLicenceNumber: 'MH0920110012345', governmentIdType: 'pan' as const, governmentIdNumber: 'ABCDE1234F',
  documents: (['driving_licence_front', 'government_id_front'] as const).map((docType) => ({
    docType, storagePath: `driverVerification/${uid}/${docType}/1.jpg`, fileUrl: 'https://example.test/d.jpg',
  })),
});
const verifiedDriver = async (uid: string) => {
  await signUp(uid, 'driver');
  await as(uid, () => DriverService.submitVerification(uid, submission(uid)));
  await as(ADMIN, () => AdminService.updateVerificationStatus(uid, 'verified'));
};

const requestTrip = (customerId: string, driverId: string, startsIn = 0, { days = 1, ...extra }: { days?: number } & Partial<Booking> = {}) => {
  const [start, end] = [formatIsoToDisplay(isoDay(startsIn)), formatIsoToDisplay(isoDay(startsIn + days - 1))];
  return as(customerId, () =>
    BookingService.createBookingRequest(
      {
        customerId, customerName: customerId, driverId, date: start, startDate: start, endDate: end,
        isMultiDay: days > 1, daysCount: days, durationHours: 8 * days, startTime: '09:00 AM', tripType: 'local',
        tripDirection: 'round_trip', vehicleType: 'sedan', transmission: 'manual', carModel: 'Honda City',
        carRegistrationNumber: 'MH 09 AB 1234', foodArrangement: 'provided_by_customer', bookingMode: 'self',
        ...buildCustomerConsentFields(), ...extra,
      } as any,
      { requestId: BookingService.newRequestId(), trip: { pickup: manualLocation('Rajarampuri', '12 Rajarampuri'), destination: manualLocation('Panhala') } }
    )
  );
};
const accept = (driver: string, id: string) => as(driver, () => BookingService.acceptBookingViaServer(id));
const pay = (customer: string, id: string) =>
  as(customer, () => BookingService.confirmBookingDepositPayment(id, { paymentMode: 'razorpay_test_demo', paymentId: `pay_${id}` }));
const payWithCredit = (customer: string, id: string, from: string) =>
  as(customer, () => BookingService.confirmBookingDepositPayment(id, { paymentMode: 'replacement_credit_carryover', paymentId: `credit_${from}`, carriedOverFromBookingId: from }));
const cancel = (uid: string, id: string, by: 'cancelled_by_customer' | 'cancelled_by_driver') => as(uid, () => BookingService.updateStatus(id, by));
const handover = () => ({
  driverStartSelfieUri: PHOTO, selfieCapturedAt: new Date().toISOString(), dashboardFuelPhotoUri: PHOTO, startOdometerKm: '41000',
  conditionStatus: 'pre_existing_marks' as const, preExistingMarksNote: 'Scratch on the left door',
  essentialsCheck: { rcInsurancePucPresent: true, fastagActive: true, spareWheelAndJackPresent: true },
});
const start = async (id: string) => {
  const { customerId, driverId } = booking(id);
  await as(driverId, () => BookingService.requestTripStart(id, handover()));
  await as(customerId, () => BookingService.confirmTripStart(id, undefined, { handoverConfirmed: true }));
};
const finish = async (id: string) => {
  const { customerId, driverId } = booking(id);
  await as(driverId, () => BookingService.requestTripCompletion(id, { postTripHandover: { endOdometerKm: 41080, odometerPhotoUri: PHOTO } }));
  await as(customerId, () => BookingService.confirmTripCompletion(id, undefined, { status: 'confirmed_ok' }));
};
const confirmed = async (customer: string, driver: string, startsIn = 0, extra: Parameters<typeof requestTrip>[3] = {}) => {
  const { id } = await requestTrip(customer, driver, startsIn, extra);
  await accept(driver, id);
  await pay(customer, id);
  return id;
};
/** A whole trip today; the clock then moves to the same time tomorrow. */
const drive = async (customer: string, driver: string, hours = 5, extra: Parameters<typeof requestTrip>[3] = {}) => {
  const id = await confirmed(customer, driver, 0, extra);
  await start(id);
  advance(hours * HOUR);
  await finish(id);
  advance(DAY - hours * HOUR);
  return id;
};
const reviewBoth = async (id: string, stars = 5) => {
  const { customerId, driverId } = booking(id);
  await as(customerId, () => ReviewService.submitReview(id, stars, 'Good'));
  await as(driverId, () => TwoWayReviewService.submitDriverCustomerReview({ bookingId: id, rating: 5 }));
};
/** What the driver's own home screen computes. */
const driverGate = (uid: string) =>
  as(uid, async () => OutstationGateService.getFromBookings((await DriverService.getDriverById(uid))!));
/** What any customer sees in search results. */
const publicCard = (viewer: string, uid: string) =>
  as(viewer, async () => (await DriverService.getAvailableDrivers(formatIsoToDisplay(isoDay(50)), '09:00 AM', 8)).find((d) => d.id === uid)!);

beforeEach(async () => {
  jest.useFakeTimers({
    now: Date.parse('2027-01-10T04:00:00.000Z'), // 09:30 IST
    doNotFake: ['hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'],
  });
  mockStore.clear();
  mockCache.clear();
  (globalThis as any).fetch = jest.fn(async () => ({ ok: false, status: 404 }));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockStore.set(`users/${ADMIN}`, { id: ADMIN, role: 'admin', name: 'Admin', status: 'active' });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// --- Scenarios ------------------------------------------------------------------------------------

describe('Scenario A: a complete trip', () => {
  beforeEach(async () => {
    await signUp('asha', 'customer');
    await verifiedDriver('ravi');
  });

  /** 2-day outstation trip with a negotiated wage of 2,100 plus 1,000 food allowance. */
  const negotiated = async () => {
    await as(ADMIN, () => OutstationGateService.setFastTrack('ravi', true));
    const { id } = await requestTrip('asha', 'ravi', 1, { days: 2, tripType: 'outstation', foodArrangement: 'allowance' });
    await as('asha', () => ChatService.proposePrice({ bookingId: id, amount: 2100, proposedBy: 'customer', proposedByName: 'Asha' }));
    await as('ravi', () => ChatService.respondToOffer({ bookingId: id, response: 'accept', responderRole: 'driver', responderName: 'Ravi' }));
    return id;
  };

  it('keeps the garage and emergency contact private and records consent on the request', async () => {
    const car = { id: 'c1', carModel: 'Honda City', registrationNumber: 'MH 09 AB 1234', fuelType: 'petrol', transmission: 'manual', vehicleType: 'sedan', isDefault: true } as const;
    await as('asha', () => UserPrivateService.savePrivateGarage('asha', { savedCars: [car] }));
    await as('asha', () => UserPrivateService.saveEmergencyContact('asha', { name: 'Meena', phone: '9822011111' }));
    expect(JSON.stringify(stored('users/asha'))).not.toMatch(/MH 09|9822011111/);

    const { id } = await requestTrip('asha', 'ravi', 1);
    expect(booking(id)).toMatchObject({ status: 'requested', customerTermsAcceptedAt: expect.any(String), termsVersion: expect.any(String) });
    expect(JSON.stringify(booking(id))).not.toContain('12 Rajarampuri');
    expect(stored(`bookings/${id}/private/trip`).pickup.address).toBe('12 Rajarampuri');
  });

  it('recalculates the fare after a counter-offer without touching the 200 + 10 deposit, then locks the chat', async () => {
    const id = await negotiated();
    expect(booking(id)).toMatchObject({
      status: 'awaiting_confirmation_payment', agreedDriverWage: 2100, agreedPrice: 3100,
      driverSettlementAmount: 200, platformFeeAmount: 10, confirmationDepositAmount: 210, collectFromCustomerAmount: 2900,
    });
    const late = { bookingId: id, amount: 1500, proposedBy: 'customer' as const, proposedByName: 'Asha' };
    expect(await code(as('asha', () => ChatService.proposePrice(late)))).toBe('negotiation_locked_after_accept');
    expect(await code(as('ravi', () => ChatService.respondToOffer({ bookingId: id, response: 'counter', counterAmount: 9, responderRole: 'driver', responderName: 'Ravi' })))).toBe('negotiation_locked_after_accept');
    await as('asha', () => ChatService.sendMessage({ bookingId: id, text: 'Gate 2', senderRole: 'customer', senderName: 'Asha' }));
    expect(getChatPhase(booking(id).status)).toBe('coordination');
    expect(buildConfirmedTermsSummary(booking(id))).toMatchObject({
      hasAgreedTerms: true, confirmedFare: 3100, advancePaid: 200, isAdvancePaid: false, remainingBalance: 2900,
      formattedDateRange: `${formatIsoToDisplay(isoDay(1))} - ${formatIsoToDisplay(isoDay(2))}`,
    });
  });

  it('runs payment, start, extension, check-in, completion and settlement on one set of figures', async () => {
    const id = await negotiated();
    await pay('asha', id);
    expect(booking(id)).toMatchObject({ status: 'accepted', escrowStatus: 'held' });
    expect(await code(as('ravi', () => BookingService.requestTripStart(id, handover())))).toBe('trip_start_date_locked');
    advance(DAY);

    const otp = getExpectedStartTripOtp(booking(id));
    expect([verifyStartTripOtp(otp, otp), verifyStartTripOtp('0000', otp)]).toEqual([true, false]);
    await as('ravi', () => BookingService.requestTripStart(id, handover()));
    expect(booking(id)).toMatchObject({ status: 'accepted', driverStartSelfie: { capturedBy: 'ravi' }, preTripHandover: { startOdometerKm: 41000, conditionStatus: 'pre_existing_marks' } });
    expect(await code(as('ravi', () => BookingService.requestTripStart(id, handover())))).toBe('handover_locked');
    expect(await code(as('asha', () => BookingService.confirmTripStart(id)))).toBe('handover_unconfirmed');
    await as('asha', () => BookingService.confirmTripStart(id, undefined, { handoverConfirmed: true }));
    expect(booking(id)).toMatchObject({ status: 'in_progress', startOdometerKm: 41000, preTripCustomerConfirmation: { confirmedBy: 'asha' } });

    const share = await as('asha', () => createLiveShareSession({ ownerName: 'Asha', ownerRole: 'customer', counterpartyName: 'Ravi', bookingId: id, pickupLabel: 'A', destinationLabel: 'B' } as any));
    const trip = booking(id);
    const link = decodeURIComponent(buildEmergencyContactWhatsAppUrl({
      emergencyContact: { name: 'Meena', phone: '9822011111' }, driverName: 'Ravi', carSummary: trip.carModel!,
      carRegistrationNumber: trip.carRegistrationNumber, tripStartedAt: trip.tripStartedAt, liveTrackingUrl: share.url,
    })!);
    for (const part of ['wa.me/919822011111', 'Ravi', 'Honda City', 'MH 09 AB 1234', buildLiveTrackingUrl(share.token)]) expect(link).toContain(part);
    expect(share.url).toContain('track.html');

    // The 10 rupee fee is never taken from the driver.
    expect(calculateLiveTripMeter(booking(id))).toMatchObject({ grossTotal: 3100, driverDepositAdvance: 200, balancePayableToDriver: 2900 });
    await as('asha', () => BookingService.requestTripExtension(id, 'asha', { newEndDate: isoDay(2) }));
    expect(await code(finish(id))).toBe('extension_pending_block');
    await as('ravi', () => BookingService.respondToTripExtension(id, 'ravi', 'approve'));
    // One more outstation day: 1,000 wage + 500 food.
    expect(calculateLiveTripMeter(booking(id))).toMatchObject({ grossTotal: 4600, balancePayableToDriver: 4400, foodAllowanceAmount: 1500 });
    expect(buildConfirmedTermsSummary(booking(id))).toMatchObject({ confirmedFare: 4600, advancePaid: 200, remainingBalance: 4400, isExtended: true });
    await as('ravi', () => BookingService.recordDriverSafeArrivalCheckIn(id, 'ravi'));
    expect(await code(as('ravi', () => BookingService.recordDriverSafeArrivalCheckIn(id, 'ravi')))).toBe('already_checked_in');

    advance(2 * DAY + 9 * HOUR); // 57 h against 56 h duty and 15 min grace: one overtime hour
    await finish(id);
    const done = booking(id);
    expect(done).toMatchObject({
      status: 'completed', escrowStatus: 'released_to_driver', driverCompensationAmount: 200,
      postTripHandover: { startOdometerKm: 41000, endOdometerKm: 41080, totalDistanceKm: 80, customerSignOffStatus: 'confirmed_ok' },
      finalSettlement: { overtimeAmount: 100, grossTotal: 4700, platformFeePaid: 10, balancePayableToDriver: 4500 },
    });
    expect(buildConfirmedTermsSummary(done).remainingBalance).toBe(4500);

    // The driver's monthly statement must show the same money, extension and overtime included.
    const statement = calculateMonthlyEarningsSummary([done], { id: 'ravi' }, 2027, 1);
    expect(statement).toMatchObject({ totalGrossRevenue: 4700, totalFoodAllowance: 1500, totalDriverEarnings: 3200, totalPlatformSettlements: 200, totalDirectCashUpiCollected: 4500 });

    await as('asha', () => TripCreditService.syncOwn('asha', 'customer', [done]));
    await as('ravi', () => TripCreditService.syncOwn('ravi', 'driver', [done]));
    expect(stored(`trip_credits/${id}_asha`)).toMatchObject({ role: 'customer' });
    expect(stored(`trip_credits/${id}_ravi`)).toMatchObject({ role: 'driver', countsAsLocal: false });
  });

  it('reveals reviews when both sides wrote one, or after 48 hours', async () => {
    const first = await confirmed('asha', 'ravi');
    await start(first);
    advance(5 * HOUR);
    await finish(first);
    advance(HOUR);
    await as('asha', () => ReviewService.submitReview(first, 5, 'Great'));
    expect(await ReviewService.getDriverReviews('ravi')).toHaveLength(0);
    expect((await publicCard('asha', 'ravi')).reviewCount).toBe(0);
    await as('ravi', () => TwoWayReviewService.submitDriverCustomerReview({ bookingId: first, rating: 5 }));
    expect(await ReviewService.getDriverReviews('ravi')).toHaveLength(1);
    expect(await publicCard('asha', 'ravi')).toMatchObject({ avgRating: 5, reviewCount: 1 });
    expect(computeSmoothedRating(5, 1)).toBe(4.25);

    advance(18 * HOUR);
    await signUp('bilal', 'customer');
    const second = await drive('bilal', 'ravi');
    await as('bilal', () => ReviewService.submitReview(second, 4, 'Fine'));
    expect(await ReviewService.getDriverReviews('ravi')).toHaveLength(1);
    advance(2 * DAY);
    expect(await ReviewService.getDriverReviews('ravi')).toHaveLength(2);

    const profile = (await DriverService.getDriverById('ravi'))!;
    const metrics = await as('ravi', () => BookingService.getDriverLiveMetrics('ravi'));
    const gate = await driverGate('ravi');
    const boost = evaluateDriverBoostStatus({
      driver: profile, outstationEligibility: gate, ratingSummary: { averageRating: profile.avgRating, uniqueReviewCount: profile.reviewCount },
      completionRatePercent: metrics.completionRate, recentTripsLast30Days: metrics.recentCompletedLast30Days, uniqueCustomerCount: metrics.uniqueCustomerCount,
    });
    expect(boost).toMatchObject({ outstation: { remainingLocalTrips: 3, remainingReviews: 1 }, recentTripsLast30Days: 2 });
  });
});

describe('Scenario B: cancellations, credit and loyalty', () => {
  beforeEach(async () => {
    await signUp('asha', 'customer');
    for (const d of ['ravi', 'sunil', 'vijay']) await verifiedDriver(d);
  });

  it('refunds 200 and keeps the 10 fee when the customer cancels early, without minting credit', async () => {
    const id = await confirmed('asha', 'ravi', 3);
    await cancel('asha', id, 'cancelled_by_customer');
    expect(booking(id)).toMatchObject({ refundAmount: 200, driverCompensationAmount: 0, escrowStatus: 'refunded_to_customer' });
    // The money went back to the customer, so it cannot also pay for another booking.
    const next = await requestTrip('asha', 'sunil', 3);
    await accept('sunil', next.id);
    expect(await code(payWithCredit('asha', next.id, id))).toBe('credit_unavailable');
  });

  it('pays the driver 200 when the customer cancels late', async () => {
    const id = await confirmed('asha', 'ravi', 0, { startTime: '03:00 PM' });
    advance(20 * 60 * 1000);
    await cancel('asha', id, 'cancelled_by_customer');
    expect(booking(id)).toMatchObject({ refundAmount: 0, driverCompensationAmount: 200, escrowStatus: 'forfeited_to_driver' });
  });

  it('turns a driver cancellation into one full, single-use credit and offers other drivers', async () => {
    const lost = await confirmed('asha', 'ravi', 3);
    await cancel('ravi', lost, 'cancelled_by_driver');
    expect(booking(lost)).toMatchObject({ refundAmount: 210, driverCompensationAmount: 0, creditCarryoverEligible: true });

    const params = buildPriorityBackupSearchParams(booking(lost), null, 2)!;
    expect(params).toMatchObject({ excludedDriverIds: ['ravi'], carriedOverFromBookingId: lost, isReplacement: true });
    const backups = (await as('asha', () => DriverService.getAvailableDrivers(params.startDate, params.time!, 8, params.endDate)))
      .filter((d) => d.verificationStatus === 'verified' && !params.excludedDriverIds.includes(d.id));
    expect(backups.map((d) => d.id).sort()).toEqual(['sunil', 'vijay']);

    const link = { isReplacement: true, originalBookingId: lost, replacementAttemptCount: 1, carriedOverFromBookingId: lost };
    const second = await requestTrip('asha', 'sunil', 3, link);
    const third = await requestTrip('asha', 'vijay', 5, link);
    await accept('sunil', second.id);
    await accept('vijay', third.id);
    const results = await Promise.all([second.id, third.id].map((id) => code(payWithCredit('asha', id, lost))));
    expect(results).toEqual(['succeeded', 'credit_unavailable']);
    expect(booking(second.id)).toMatchObject({ status: 'accepted', escrowStatus: 'held', confirmationDepositAmount: 210, paymentMode: 'replacement_credit_carryover' });
    // The credit covers the whole deposit, so only the driver's balance is left to pay.
    expect(booking(lost).refundAmount! - booking(second.id).confirmationDepositAmount!).toBe(0);
    expect(booking(second.id).collectFromCustomerAmount).toBe(booking(second.id).agreedPrice! - 200);
    expect(booking(lost)).toMatchObject({ creditCarryoverEligible: false, creditUsedByBookingId: second.id });
    expect(booking(third.id).status).toBe('awaiting_confirmation_payment');
    await pay('asha', third.id);
    expect(booking(third.id).paymentMode).toBe('razorpay_test_demo');
  });

  it('does not accept a credit that is smaller than the deposit', async () => {
    const { id } = await requestTrip('asha', 'ravi', 3);
    await as('asha', () => ChatService.proposePrice({ bookingId: id, amount: 30, proposedBy: 'customer', proposedByName: 'Asha' }));
    await as('ravi', () => ChatService.respondToOffer({ bookingId: id, response: 'accept', responderRole: 'driver', responderName: 'Ravi' }));
    await pay('asha', id);
    await cancel('ravi', id, 'cancelled_by_driver');
    const next = await requestTrip('asha', 'sunil', 3);
    await accept('sunil', next.id);
    expect(await code(payWithCredit('asha', next.id, id))).toBe('credit_unavailable');
    expect(booking(id).creditCarryoverEligible).toBe(true);
  });

  it('waives the platform fee on the 5th trip only, and then awards Loyal Rider', async () => {
    for (let i = 0; i < 4; i += 1) expect(booking(await drive('asha', 'ravi')).platformFeeWaived).toBeUndefined();
    const fifth = await drive('asha', 'ravi');
    expect(booking(fifth)).toMatchObject({
      platformFeeWaived: true, loyaltyWaiverReason: 'fifth_trip_milestone', platformFeeAmount: 0, driverSettlementAmount: 200,
      confirmationDepositAmount: 200, driverCompensationAmount: 200,
    });
    const { agreedPrice, finalSettlement } = booking(fifth);
    expect(200 + finalSettlement!.balancePayableToDriver).toBe(agreedPrice);
    const { loyalty } = await as('asha', () => CustomerRetentionService.load('asha'));
    expect(loyalty).toMatchObject({ completedTripsCount: 5, isLoyalRider: true, isNextTripFeeWaived: false });
    expect(evaluateCustomerLoyalty(4).isLoyalRider).toBe(false);
  });
});

describe('Scenario C: outstation gate and customer trust', () => {
  const customers = ['asha', 'bilal', 'chitra'];
  beforeEach(async () => {
    for (const c of customers) await signUp(c, 'customer');
    await verifiedDriver('ravi');
  });

  it('unlocks on the 5th full local trip, counts one vote per customer and still credits repeat trips', async () => {
    for (const c of [...customers, 'asha']) await reviewBoth(await drive(c, 'ravi'));
    expect(await driverGate('ravi')).toMatchObject({ unlocked: false, localTripsCount: 4, ratingMet: true, reviewsMet: true });
    expect((await publicCard('asha', 'ravi')).outstationCleared).toBe(false);
    expect(await code(requestTrip('asha', 'ravi', 9, { tripType: 'outstation' }))).toBe('outstation_unlock_required');
    // A request that was already waiting cannot be accepted either.
    const waiting = await requestTrip('asha', 'ravi', 9);
    mockStore.set(`bookings/${waiting.id}`, { ...booking(waiting.id), tripType: 'outstation' });
    expect(await code(accept('ravi', waiting.id))).toBe('outstation_unlock_required');
    await cancel('asha', waiting.id, 'cancelled_by_customer');

    const short = await drive('bilal', 'ravi', 2);
    expect(booking(short).status).toBe('completed');
    expect(await code(as('bilal', () => ReviewService.submitReview(short, 5, 'x')))).toMatch(/at least 4 hours/);
    expect(await driverGate('ravi')).toMatchObject({ unlocked: false, localTripsCount: 4 });

    await drive('chitra', 'ravi');
    expect(await driverGate('ravi')).toMatchObject({ unlocked: true, unlockedByFastTrack: false, localTripsCount: 5, reviewCount: 3 });
    expect((await publicCard('asha', 'ravi')).outstationCleared).toBe(true);
    const far = await requestTrip('asha', 'ravi', 9, { tripType: 'outstation', days: 2 });
    await accept('ravi', far.id);
    expect(booking(far.id).status).toBe('awaiting_confirmation_payment');

    const standing = async () => {
      const profile = (await DriverService.getDriverById('ravi'))!;
      const metrics = await as('ravi', () => BookingService.getDriverLiveMetrics('ravi'));
      return { votes: profile.reviewCount, recent: metrics.recentCompletedLast30Days, score: computeReputation(buildReputationInput(profile, metrics)).score };
    };
    const before = await standing();
    for (let i = 0; i < 3; i += 1) await reviewBoth(await drive('bilal', 'ravi'));
    const after = await standing();
    expect(after).toMatchObject({ votes: before.votes, recent: before.recent + 3 });
    expect(after.score).toBeGreaterThan(before.score);
  });

  it('lets Admin fast-track a veteran at once', async () => {
    await verifiedDriver('sunil');
    expect((await driverGate('sunil')).unlocked).toBe(false);
    await as(ADMIN, () => OutstationGateService.setFastTrack('sunil', true));
    expect(await driverGate('sunil')).toMatchObject({ unlocked: true, unlockedByFastTrack: true });
    expect((await requestTrip('asha', 'sunil', 2, { tripType: 'outstation' })).status).toBe('requested');
  });

  it('moves a customer from Phone Verified to Verified Owner to Trusted Regular', async () => {
    const tiers = async () => {
      const summary = await as('ravi', () => TwoWayReviewService.getCustomerReputationSummary('asha'));
      const { phoneVerified, customerOwnerVerified } = stored('users/asha');
      return evaluateCustomerTrustTiers({ phoneVerified, customerOwnerVerified, completedTripsCount: summary.provenTripsCount, averageRating: summary.averageRating });
    };
    expect(await tiers()).toMatchObject({ highestLevel: 1, earnedBadges: ['phone_verified'] });

    await as('asha', () => CustomerVerificationService.submit('asha', { docType: 'vehicle_rc', photoUri: PHOTO, vehicleNumber: 'mh09ab1234' }));
    expect((await tiers()).highestLevel).toBe(1);
    expect(JSON.stringify(stored('customer_verifications/asha'))).not.toMatch(/aadhaar/i);
    await as(ADMIN, () => CustomerVerificationService.review('asha', true));
    expect((await tiers()).highestLevel).toBe(2);

    await reviewBoth(await drive('asha', 'ravi'));
    expect((await tiers()).highestLevel).toBe(2);
    await reviewBoth(await drive('asha', 'ravi'));
    expect(await tiers()).toMatchObject({ highestLevel: 3, earnedBadges: ['phone_verified', 'verified_owner', 'trusted_regular'] });
  });
});

describe('Scenario D: travel company', () => {
  const AGENCY = 'agency';
  const company = { companyName: 'Kolhapur Travels', contactPersonName: 'Asif', cityArea: 'Kolhapur', fleetSize: 2, docType: 'gst_certificate' as const, docPhotoUri: PHOTO };
  const car = (n: number) => ({ carModel: 'Toyota Innova', registrationNumber: `MH 09 CD 000${n}`, vehicleType: 'muv', transmission: 'manual', fuelType: 'diesel' }) as const;
  const fleet = (v: { id: string; registrationNumber: string }): Partial<Booking> => ({
    isTravelCompanyBooking: true, companyName: company.companyName, fleetVehicleId: v.id, carRegistrationNumber: v.registrationNumber,
  });
  const register = async () => {
    await as(AGENCY, () => AuthService.registerTravelCompany({ fullName: 'Asif', phone: '9811111111', email: 'a@example.test', password: 'x', company }));
    for (const d of ['ravi', 'sunil']) await verifiedDriver(d);
    return {
      a: await as(AGENCY, () => TravelCompanyService.addFleetVehicle(AGENCY, car(1))),
      b: await as(AGENCY, () => TravelCompanyService.addFleetVehicle(AGENCY, car(2))),
    };
  };

  it('starts pending with a business document, and the convoy runs once Admin approves', async () => {
    const { a, b } = await register();
    // The dispatch and broadcast blocks for a pending company live in firestore.rules (emulator suite).
    expect(stored(`users/${AGENCY}`)).toMatchObject({ role: 'travel_company', travelCompanyVerified: false, verificationStatus: 'pending' });
    expect(JSON.stringify([...mockStore])).not.toMatch(/aadhaar/i);
    expect(await as(AGENCY, () => TravelCompanyService.listFleetVehicles(AGENCY))).toHaveLength(2);
    await as(ADMIN, () => TravelCompanyService.approveTravelCompanyVerification(AGENCY));
    expect(stored(`users/${AGENCY}`)).toMatchObject({ travelCompanyVerified: true, verificationStatus: 'verified' });

    for (const d of ['ravi', 'sunil']) await as(ADMIN, () => OutstationGateService.setFastTrack(d, true));
    await as(AGENCY, () => TravelCompanyService.createFleetBroadcast({ id: AGENCY, companyName: company.companyName }, {
      title: 'Wedding convoy', driversNeeded: 2, carCount: 2, startDate: isoDay(5), endDate: isoDay(6), pickupArea: 'Kolhapur', dropArea: 'Pune',
      tripType: 'outstation', notes: '', audience: 'outstation_pool', targetDriverIds: [],
    }));
    let open: any[] = [];
    TravelCompanyService.subscribeOpenFleetBroadcastsForDriver((items) => { open = items; });
    expect(filterBroadcastsForDriver(open, { id: 'x', isVerified: true, outstationCleared: false })).toHaveLength(0);
    const [need] = filterBroadcastsForDriver(open, { id: 'ravi', isVerified: true, outstationCleared: true });
    await as('ravi', () => TravelCompanyService.expressInterestInBroadcast(need.id, 'ravi'));
    expect(stored(`fleet_broadcasts/${need.id}`).interestedDriverIds).toEqual(['ravi']);

    const trip = { days: 2, tripType: 'outstation' as const };
    const one = await confirmed(AGENCY, 'ravi', 5, { ...fleet(a), ...trip });
    const two = await confirmed(AGENCY, 'sunil', 5, { ...fleet(b), ...trip });
    expect([booking(one).startDate, booking(one).status]).toEqual([booking(two).startDate, booking(two).status]);
    await verifiedDriver('vijay');
    expect(await code(requestTrip(AGENCY, 'vijay', 6, fleet(a)))).toBe('fleet_vehicle_busy');
  });

  it('waives the fee from the 11th trip of the month and the ledger matches every settlement', async () => {
    const { a, b } = await register();
    await as(ADMIN, () => TravelCompanyService.approveTravelCompanyVerification(AGENCY));
    const ids: string[] = [];
    for (let i = 0; i < 9; i += 1) {
      // Every third trip runs 11 hours, which adds 300 of overtime to the final bill.
      ids.push(await drive(AGENCY, i % 2 ? 'sunil' : 'ravi', i % 3 === 0 ? 11 : 5, fleet(i % 2 ? b : a)));
    }
    const extended = await confirmed(AGENCY, 'ravi', 0, { ...fleet(a), foodArrangement: 'allowance' });
    await start(extended);
    await as(AGENCY, () => BookingService.requestTripExtension(extended, AGENCY, { newEndDate: isoDay(1) }));
    await as('ravi', () => BookingService.respondToTripExtension(extended, 'ravi', 'approve'));
    advance(DAY + 5 * HOUR);
    const mine = () => as(AGENCY, () => TravelCompanyService.getCompanyBookings(AGENCY));
    expect(evaluateTravelVolumeWaiver(await mine(), AGENCY)).toMatchObject({ completedThisMonth: 9, feeWaived: false });
    await finish(extended);
    advance(19 * HOUR);
    ids.push(extended);
    expect(ids.every((id) => booking(id).platformFeeAmount === 10)).toBe(true);

    const eleventh = await drive(AGENCY, 'sunil', 5, fleet(b));
    ids.push(eleventh);
    expect(booking(eleventh)).toMatchObject({
      platformFeeWaived: true, loyaltyWaiverReason: 'travel_partner_monthly_volume', platformFeeAmount: 0, driverSettlementAmount: 200, confirmationDepositAmount: 200,
    });

    const bookings = await mine();
    const { rows, totals } = computeMonthlySettlementLedger(bookings, AGENCY, getISTMonthKey());
    const settled = ids.map((id) => booking(id).finalSettlement!);
    const sum = (pick: (s: (typeof settled)[number]) => number) => settled.reduce((n, s) => n + pick(s), 0);
    expect(settled.filter((s) => s.overtimeAmount === 300)).toHaveLength(3);
    for (const row of rows) {
      const s = booking(row.bookingId).finalSettlement!;
      expect(row).toMatchObject({ tripFare: s.grossTotal, advancePaid: s.driverDepositAdvance, platformFee: s.platformFeePaid, driverBalance: s.balancePayableToDriver });
    }
    expect(totals).toEqual({
      tripCount: 11, totalFare: sum((s) => s.grossTotal), totalAdvancesPaid: 2200, totalPlatformFees: 100, totalFeeSavings: 10,
      totalDriverBalances: sum((s) => s.balancePayableToDriver), totalAgencyOutlay: sum((s) => s.grossTotal) + 100,
    });
    // The two drivers' statements add up to the same balances the agency sees.
    const collected = ['ravi', 'sunil'].map((d) => calculateMonthlyEarningsSummary(bookings.filter((x) => x.driverId === d), { id: d }, 2027, 1).totalDirectCashUpiCollected);
    expect(collected[0] + collected[1]).toBe(totals.totalDriverBalances);
  });
});

describe('Scenario E: verification, private data and references', () => {
  it('keeps ID numbers private and unlocks payouts only after Admin approves', async () => {
    await signUp('ravi', 'driver');
    await as('ravi', () => DriverService.submitVerification('ravi', submission('ravi')));
    const card = async () => (await DriverService.getDriverById('ravi'))!;
    expect(JSON.stringify([stored('users/ravi'), await card()])).not.toMatch(/MH0920110012345|ABCDE1234F/);
    expect(await as('ravi', () => UserPrivateService.getIdentityNumbers('ravi'))).toEqual({ drivingLicenceNumber: 'MH0920110012345', governmentIdNumber: 'ABCDE1234F' });
    expect(isDriverVerifiedForPayouts(await card())).toBe(false);

    expect((await as(ADMIN, () => AdminService.getPendingVerifications())).map((d) => d.id)).toEqual(['ravi']);
    expect(await as(ADMIN, () => AdminService.getDriverVerificationDocuments('ravi'))).toHaveLength(2);
    await as(ADMIN, () => AdminService.updateVerificationStatus('ravi', 'rejected', 'Blurred photo'));
    expect(isDriverVerifiedForPayouts(await card())).toBe(false);
    await as('ravi', () => DriverService.submitVerification('ravi', submission('ravi')));
    await as(ADMIN, () => AdminService.updateVerificationStatus('ravi', 'verified'));
    expect(isDriverVerifiedForPayouts(await card())).toBe(true);
    // An area left empty used to make the whole save fail.
    await as('ravi', () => DriverService.updateProfile('ravi', { upiId: 'ravi@okaxis', serviceArea: undefined }));
    expect((await card()).upiId).toBe('ravi@okaxis');
  });

  it('moves old public trusted contacts to the private document and syncs both ways', async () => {
    await signUp('asha', 'customer');
    const old = { id: 't1', name: 'Kiran', phone: '919822022222', relation: 'spouse' as const };
    mockStore.set('users/asha', { ...stored('users/asha'), trustedContacts: [old] });
    expect(await loadTrustedContacts('asha')).toEqual([old]);
    expect(stored('users/asha')).not.toHaveProperty('trustedContacts');
    expect(stored('users/asha/private/trusted_contacts').contacts).toEqual([old]);

    const added = addTrustedContact([old], { name: 'Dev', phone: '98220 33333', relation: 'friend' });
    expect(added.ok && (await saveTrustedContacts('asha', added.contacts)).synced).toBe(true);
    mockCache.clear();
    expect((await loadTrustedContacts('asha')).map((c) => c.phone)).toEqual(['919822022222', '919822033333']);
    await saveTrustedContacts('asha', []);
    expect(await loadTrustedContacts('asha')).toEqual([]);
  });

  it('saves, shows and withdraws a customer reference', async () => {
    await signUp('asha', 'customer');
    const input = { driverId: 'ravi', customerId: 'asha', customerName: 'Asha Patil', bookingId: 'b1', rating: 5, quote: ' Safe ', tripDate: '2027-01-10', consentGiven: true };
    await expect(ReferenceService.addReference({ ...input, consentGiven: false })).rejects.toThrow(/consent/i);
    const { id } = await as('asha', () => ReferenceService.addReference(input));
    expect(await ReferenceService.getDriverReferences('ravi')).toEqual([expect.objectContaining({ id, customerDisplayName: 'Asha P.', quote: 'Safe', tripDateMonth: 'January 2027' })]);
    await expect(ReferenceService.withdrawReferenceConsent(id, 'other')).rejects.toThrow(/your own/);
    await as('asha', () => ReferenceService.withdrawReferenceConsent(id, 'asha'));
    expect(await ReferenceService.getDriverReferences('ravi')).toEqual([]);
  });
});
