/* eslint-env node, es2020 */
/**
 * Adversarial security suite for firestore.rules. Runs only against the local Firestore emulator.
 *
 *   firebase emulators:exec --only firestore --project demo-sparedriver \
 *     "node scripts/test_firestore_rules_security.js"
 *
 * It talks to the emulator over REST with unsigned test tokens, so it needs no npm package and can
 * never reach a live project. Every attack must be DENIED and every authorized counterpart ALLOWED.
 */
const HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-sparedriver';
if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(HOST) || !PROJECT.startsWith('demo-')) {
  console.error('Refusing to run: this suite needs a local emulator and a demo- project id.');
  process.exit(2);
}
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const BASE = `http://${HOST}/v1/${ROOT}`;

// --- REST helpers ---------------------------------------------------------------------------

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenFor = (uid) => {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    sub: uid,
    user_id: uid,
    iat: now,
    exp: now + 3600,
    firebase: { sign_in_provider: 'password', identities: {} },
  })}.`;
};
const OWNER = Symbol('rules bypass, for seeding only');
const headers = (who) => ({
  'Content-Type': 'application/json',
  ...(who === OWNER ? { Authorization: 'Bearer owner' } : who ? { Authorization: `Bearer ${tokenFor(who)}` } : {}),
});

const encode = (v) => {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: encodeFields(v) } };
};
const encodeFields = (o) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, encode(v)]));

const post = async (who, path, body) => {
  const res = await fetch(`http://${HOST}/v1/${ROOT}${path}`, {
    method: 'POST',
    headers: headers(who),
    body: JSON.stringify(body),
  });
  return { status: res.status, text: await res.text() };
};

/** Firestore write shapes matching the client SDK's setDoc, updateDoc and deleteDoc. */
const set = (path, data) => ({ update: { name: `${ROOT}/${path}`, fields: encodeFields(data) } });
const update = (path, data) => ({
  update: {
    name: `${ROOT}/${path}`,
    fields: encodeFields(Object.fromEntries(Object.entries(data).filter(([, v]) => v !== DELETE))),
  },
  updateMask: { fieldPaths: Object.keys(data) },
  currentDocument: { exists: true },
});
const del = (path) => ({ delete: `${ROOT}/${path}` });
const DELETE = Symbol('deleteField');

const commit = (who, ...writes) => post(who, ':commit', { writes });
const get = async (who, path) => {
  const res = await fetch(`${BASE}/${path}`, { headers: headers(who) });
  return { status: res.status, text: await res.text() };
};
const list = (who, collectionId, field, value) =>
  post(who, ':runQuery', {
    structuredQuery: {
      from: [{ collectionId }],
      ...(field
        ? { where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: encode(value) } } }
        : {}),
    },
  });
const seed = async (docs) => {
  const res = await commit(OWNER, ...Object.entries(docs).map(([p, d]) => set(p, d)));
  if (res.status !== 200) throw new Error(`Seeding failed: ${res.text}`);
};

// --- Assertions -----------------------------------------------------------------------------

const tally = {};
const failures = [];
let area = '';
const section = (name) => {
  area = name;
  tally[area] = tally[area] || { allow: 0, deny: 0, failed: 0 };
};
const record = (kind, label, ok, res) => {
  tally[area][kind] += 1;
  if (ok) return;
  tally[area].failed += 1;
  failures.push(`[${area}] expected ${kind.toUpperCase()}: ${label} -> HTTP ${res.status} ${res.text.slice(0, 300)}`);
};
// Only a rules refusal (403) is a DENY: a 400 or 404 would mean that the test itself is broken.
// Rules that hit the evaluation limit also answer 403, so that is reported as a failure.
const deny = async (label, op) => {
  const res = await op;
  record('deny', label, res.status === 403 && !/maximum of 1000 expressions/i.test(res.text), res);
};
// A missing document answers 404 only after the rules allowed the read.
const allow = async (label, op) => {
  const res = await op;
  record('allow', label, res.status === 200 || res.status === 404, res);
};

// --- Fixtures -------------------------------------------------------------------------------

const NOW = '2026-12-27T06:00:00.000Z';
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(4000)}`;
const TOKEN = 'a'.repeat(32);
const ADMIN = 'admin1';
const CUST = 'custA';
const STRANGER = 'custB';
const DRV = 'drvA';
const DRV2 = 'drvB';
const DRV_NEW = 'drvNew';
const TC = 'tcVerified';
const TC_NEW = 'tcPending';

const profile = (id, role, extra = {}) => ({
  id, role, email: `${id}@example.test`, name: id, phone: '9876543210', status: 'active',
  rating: 5, completedTrips: 0, reputationScore: 100, level: 1, createdAt: NOW, ...extra,
});
const company = { companyName: 'Kolhapur Travels', contactPersonName: 'Asha', cityArea: 'Kolhapur', fleetSize: 5 };
const tcVerification = (uid, status = 'pending') => ({
  uid, ...company, phone: '9876543210', docType: 'visiting_card', photoUri: PHOTO, status, submittedAt: NOW,
});
const custVerification = (uid, status = 'pending') => ({
  uid, docType: 'vehicle_rc', photoUri: PHOTO, vehicleNumber: 'MH 09 AB 1234', status, submittedAt: NOW,
});
const rateCard = {
  version: '1.0', dailyRateLocal: 800, multiDayDiscountDailyRate: 900, dailyRateOutstation: 1000,
  extraHourRate: 100, foodAllowancePerDay: 500, confirmationDepositAmount: 210, platformBookingFee: 10,
};

/** Every field that BookingReview + BookingService.createBookingRequest write for a full request. */
const newBooking = (id, extra = {}) => ({
  id, customerId: CUST, customerName: 'Asha', driverId: DRV, status: 'requested',
  date: '30 Dec 2026', startDate: '2026-12-30', endDate: '2026-12-31', isMultiDay: true, daysCount: 2,
  startTime: '09:00 AM', durationHours: 16, tripType: 'local', tripDirection: 'round_trip',
  vehicleType: 'sedan', carModel: 'Honda City', carRegistrationNumber: 'MH 09 AB 1234', transmission: 'manual',
  pickupLocation: 'Rajarampuri', pickupArea: 'Rajarampuri', destination: 'Shahupuri', destinationArea: 'Shahupuri',
  stopAreas: ['Tarabai Park'], stopsCount: 1, hasPrivateTripDetails: true, distanceKm: 12.4,
  foodArrangement: 'allowance', foodAllowanceAmount: 1000, baseDriverWage: 1800, overtimeHours: 0,
  overtimeAmount: 0, nightCount: 1, nightAllowanceAmount: 0, returnTransitAmount: 0, distanceSurchargeAmount: 0,
  haltAgreement: { mealsArrangement: 'allowance_500', returnType: 'round_trip', overnightStay: 'customer_arranges', lockedAtAcceptance: false },
  indicativePrice: 2800, estimatedRate: 2800, rateCardSnapshot: rateCard, serviceType: 'local_daily',
  replacementAttemptCount: 0, bookingMode: 'self', createdAt: NOW, updatedAt: NOW, ...extra,
});
const offer = (bookingId, proposedBy, amount = 1500, status = 'pending') => ({
  id: 'offer_1', bookingId, amount, proposedBy, proposedByName: proposedBy, status, createdAt: NOW,
});
const deposit = {
  confirmationDepositAmount: 210, platformFeeAmount: 10, driverSettlementAmount: 200,
};
const locked = { ...newBooking('x').haltAgreement, lockedAtAcceptance: true };
/** buildStandardAcceptanceUpdate */
const acceptUpdate = (extra = {}) => ({
  status: 'awaiting_confirmation_payment', agreedPrice: 2800, agreedAt: NOW, agreedVia: 'standard',
  escrowStatus: 'pending_payment', ...deposit, collectFromCustomerAmount: 2600, paymentDeadlineAt: NOW,
  haltAgreement: locked, ...extra,
});
const awaiting = (id, extra = {}) => newBooking(id, { ...acceptUpdate(), ...extra });
/** buildDepositPaymentConfirmationUpdate */
const payUpdate = (extra = {}) => ({
  status: 'accepted', escrowStatus: 'held', ...deposit, collectFromCustomerAmount: 2600,
  paymentMode: 'razorpay_test_demo', paymentId: 'pay_123', paidAt: NOW, updatedAt: NOW, ...extra,
});
const accepted = (id, extra = {}) => awaiting(id, { ...payUpdate(), ...extra });
const essentials = { rcInsurancePucPresent: true, fastagActive: true, spareWheelAndJackPresent: true };
const startUpdate = (by = DRV) => ({
  startConfirmation: { status: 'pending', requestedBy: 'driver', requestedAt: NOW },
  driverStartSelfie: { photoUri: PHOTO, capturedAt: NOW, capturedBy: by },
  preTripHandover: {
    startOdometerKm: 41000, dashboardFuelPhotoUri: PHOTO, conditionStatus: 'no_visible_marks',
    essentialsCheck: essentials, submittedAt: NOW, submittedBy: by,
  },
  updatedAt: NOW,
});
const confirmation = (by = CUST) => ({ confirmed: true, confirmedAt: NOW, confirmedBy: by });
const arrived = (id, extra = {}) => accepted(id, { ...startUpdate(), ...extra });
const startConfirm = {
  status: 'in_progress', tripStartedAt: NOW, startOdometerKm: 41000,
  startConfirmation: { status: 'confirmed', requestedBy: 'driver', requestedAt: NOW, confirmedBy: 'customer', confirmedAt: NOW },
  preTripCustomerConfirmation: confirmation(), updatedAt: NOW,
};
const inProgress = (id, extra = {}) => arrived(id, { ...startConfirm, ...extra });
const postTrip = {
  startOdometerKm: 41000, endOdometerKm: 41080, totalDistanceKm: 80, odometerPhotoUri: PHOTO,
  exteriorPhotoUris: [PHOTO], submittedAt: NOW, submittedBy: DRV, customerSignOffStatus: 'pending',
};
const completionRequest = {
  completionConfirmation: { status: 'pending', requestedBy: 'driver', requestedAt: NOW, odometerReading: 41080 },
  postTripHandover: postTrip, updatedAt: NOW,
};
const ending = (id, extra = {}) => inProgress(id, { ...completionRequest, ...extra });
const completionConfirm = (extra = {}) => ({
  status: 'completed', completedAt: NOW,
  completionConfirmation: { ...completionRequest.completionConfirmation, status: 'confirmed', confirmedBy: 'customer', confirmedAt: NOW },
  postTripHandover: { ...postTrip, customerSignOffStatus: 'confirmed_ok', customerRespondedAt: NOW },
  finalSettlement: { nightCharges: 0, extraKmCharge: 0, isIndicativeIntermediarySummary: true, grossTotal: 2800, balancePayableToDriver: 2600, completedAt: NOW },
  escrowStatus: 'released_to_driver', driverCompensationAmount: 200, updatedAt: NOW, ...extra,
});
const completed = (id, extra = {}) => ending(id, { ...completionConfirm(), ...extra });
const cancelByCustomer = (extra = {}) => ({
  status: 'cancelled_by_customer', escrowStatus: 'refunded_to_customer', refundAmount: 200,
  driverCompensationAmount: 0, cancellationPolicyOutcome: 'free_cancel_over_8h', updatedAt: NOW, ...extra,
});
const cancelByDriver = (extra = {}) => ({
  status: 'cancelled_by_driver', escrowStatus: 'refunded_to_customer', refundAmount: 210,
  driverCompensationAmount: 0, cancellationPolicyOutcome: 'driver_cancelled_refund',
  creditCarryoverEligible: true, updatedAt: NOW, ...extra,
});
const extension = (extra = {}) => ({
  newEndDate: '2027-01-01', addedDays: 1, newTotalDays: 3, dailyRateUsed: 900, foodAllowanceAdded: 500,
  suggestedExtraAmount: 1400, extraBonusAmount: 0, proposedExtraAmount: 1400, proposedTotalAmount: 4200,
  newBalanceDue: 4000, requestedBy: 'customer', requestedAt: NOW, status: 'pending', ...extra,
});
const extensionApproval = (extra = {}) => ({
  status: 'accepted', endDate: '2027-01-01', daysCount: 3, isMultiDay: true, agreedPrice: 4200,
  estimatedRate: 4200, indicativePrice: 4200, collectFromCustomerAmount: 4000,
  extensionHistory: [{ previousTotalAmount: 2800, newTotalAmount: 4200, addedAmount: 1400 }],
  pendingExtension: null, updatedAt: NOW, ...extra,
});
const broadcast = (extra = {}) => ({
  companyId: TC, companyName: company.companyName, title: 'Wedding convoy', driversNeeded: 3, carCount: 3,
  startDate: '2026-12-30', endDate: '2026-12-31', pickupArea: 'Kolhapur', dropArea: 'Pune', tripType: 'outstation',
  notes: '', audience: 'preferred', targetDriverIds: [DRV], interestedDriverIds: [], status: 'open',
  createdAt: NOW, updatedAt: NOW, ...extra,
});
const fleetBooking = (id, extra = {}) =>
  newBooking(id, { customerId: TC, isTravelCompanyBooking: true, companyName: company.companyName, fleetVehicleId: 'car1', ...extra });
const message = (bookingId, senderId, senderRole, extra = {}) => ({
  id: 'm', bookingId, senderId, senderRole, senderName: 'x', text: 'Hello', createdAt: NOW, type: 'chat', ...extra,
});
const block = (extra = {}) => ({
  id: 'blk', driverId: DRV, type: 'BOOKED', date: '30 Dec 2026', startDate: '2026-12-30', endDate: '2026-12-31',
  startTime: '09:00 AM', endTime: '05:00 PM', bookingId: 'bAccepted', ...extra,
});
const review = (bookingId, by, about, extra = {}) => ({
  id: `${bookingId}_${by}`, bookingId, reviewerUid: by, revieweeUid: about, rating: 5, reviewText: 'Good',
  createdAt: NOW, isVerifiedTrip: true, ...extra,
});
const customerReview = (extra = {}) => ({
  bookingId: 'bDone', driverId: DRV, customerId: CUST, rating: 5, positiveTags: [], cautionTags: [], createdAt: NOW, ...extra,
});

async function seedWorld() {
  await seed({
    [`users/${ADMIN}`]: profile(ADMIN, 'admin'),
    [`users/${CUST}`]: profile(CUST, 'customer'),
    [`users/${STRANGER}`]: profile(STRANGER, 'customer'),
    [`users/${DRV}`]: profile(DRV, 'driver', { verificationStatus: 'verified', reviewCount: 10, rating: 4.8, completedTrips: 12 }),
    [`users/${DRV2}`]: profile(DRV2, 'driver', { verificationStatus: 'verified' }),
    [`users/${DRV_NEW}`]: profile(DRV_NEW, 'driver', { verificationStatus: 'unverified' }),
    [`users/${TC}`]: profile(TC, 'travel_company', { ...company, name: company.companyName, travelCompanyVerified: true, verificationStatus: 'verified' }),
    [`users/${TC_NEW}`]: profile(TC_NEW, 'travel_company', { ...company, name: company.companyName, travelCompanyVerified: false, verificationStatus: 'pending' }),
    [`users/${CUST}/private/safety`]: { emergencyContact: { name: 'Baba', phone: '9876543211' }, updatedAt: NOW },
    [`users/${CUST}/private/garage`]: { savedCars: [], defaultPickupArea: '', updatedAt: NOW },
    [`users/${DRV}/private/identity`]: { drivingLicenceNumber: 'MH1220180012345', governmentIdNumber: 'ABCDE1234F', updatedAt: NOW },
    [`users/${TC}/fleet_vehicles/car1`]: { carModel: 'Innova', registrationNumber: 'MH 09 AB 1234' },
    [`users/${TC_NEW}/fleet_vehicles/car1`]: { carModel: 'Innova', registrationNumber: 'MH 09 AB 9999' },
    [`customer_verifications/${CUST}`]: custVerification(CUST),
    'customer_verifications/custApproved': custVerification('custApproved', 'approved'),
    [`travel_company_verifications/${TC_NEW}`]: tcVerification(TC_NEW),
    [`travel_company_verifications/${TC}`]: tcVerification(TC, 'approved'),
    [`driverVerifications/${DRV}/documents/driving_licence_front`]: { type: 'driving_licence_front' },
    'fleet_broadcasts/fb1': broadcast(),
    'fleet_broadcasts/fbPool': broadcast({ audience: 'outstation_pool', targetDriverIds: [] }),
    'fleet_broadcasts/fbClosed': broadcast({ status: 'closed' }),
    [`driver_avoid_pairs/${DRV}_${CUST}`]: { driverId: DRV, customerId: CUST, createdAt: NOW },
    'customer_review_notes/bNote': { bookingId: 'bNote', driverId: DRV, customerId: CUST, note: 'Private', createdAt: NOW },
    'system_settings/rate_card': rateCard,
    [`liveTripShares/${TOKEN}`]: { ownerUid: DRV, bookingId: 'bProgress', active: true, lat: 16.7, lng: 74.2, updatedAt: 1 },
    'phone_registry/9876543210': { role: 'customer', createdAt: NOW },
    'reports/r1': { reporterUid: CUST, status: 'open', category: 'rude', description: 'Private report' },
    'notifications/n1': { recipientUid: CUST, read: false, title: 'Hi', message: 'x' },
    'digilocker_sessions/d1': { driverId: DRV, status: 'verified_pending_admin' },
    'customer_references/ref1': { driverId: DRV, customerId: CUST, consentGiven: true },
    'reference_contact_requests/rq1': { driverId: DRV, requesterCustomerId: CUST, status: 'pending' },
    'trip_credits/bOld_x': { uid: 'x', bookingId: 'bOld', role: 'driver', countsAsLocal: true, createdAt: NOW },
    [`reviews/bOld_${CUST}`]: review('bOld', CUST, DRV),
    'blocks/blk1': block(),
    'blocks/blkPersonal': { id: 'blkPersonal', driverId: DRV, type: 'UNAVAILABLE', date: '2026-12-29', startTime: '09:00 AM', endTime: '05:00 PM' },
    'bookings/bRequested': newBooking('bRequested'),
    'bookings/bRequested/private/trip': { pickup: { address: 'Flat 4', area: 'Rajarampuri' }, updatedAt: NOW },
    'bookings/bAccepted': accepted('bAccepted'),
    'bookings/bAccepted/private/trip': { pickup: { address: 'Flat 4', area: 'Rajarampuri' }, updatedAt: NOW },
    'bookings/bAccepted/messages/m1': message('bAccepted', CUST, 'customer'),
    'bookings/bProgress': inProgress('bProgress'),
    'bookings/bDone': completed('bDone'),
    'bookings/bNote': completed('bNote'),
    'bookings/bCancelled': accepted('bCancelled', cancelByDriver()),
  });
}

/** Runs one attack or one legal step on its own copy of a booking, so tests never affect each other. */
let counter = 0;
const onBooking = async (make, extra, run) => {
  counter += 1;
  const id = `t${counter}`;
  await seed({ [`bookings/${id}`]: make(id, extra) });
  return run(`bookings/${id}`, id);
};
const tamper = (make, extra, who, data) => onBooking(make, extra, (path) => commit(who, update(path, data)));

// --- 1. Unauthenticated ---------------------------------------------------------------------

async function unauthenticated() {
  section('Unauthenticated access');
  const targets = {
    users: `users/${CUST}`, bookings: 'bookings/bAccepted', reviews: `reviews/bOld_${CUST}`,
    customer_reviews: 'customer_reviews/bDone', customer_verifications: `customer_verifications/${CUST}`,
    travel_company_verifications: `travel_company_verifications/${TC}`, fleet_broadcasts: 'fleet_broadcasts/fb1',
    trip_credits: 'trip_credits/bOld_x', system_settings: 'system_settings/rate_card',
    driver_avoid_pairs: `driver_avoid_pairs/${DRV}_${CUST}`, customer_review_notes: 'customer_review_notes/bNote',
    notifications: 'notifications/n1', reports: 'reports/r1', blocks: 'blocks/blk1',
    digilocker_sessions: 'digilocker_sessions/d1', customer_references: 'customer_references/ref1',
    reference_contact_requests: 'reference_contact_requests/rq1',
  };
  for (const [name, path] of Object.entries(targets)) {
    await deny(`read ${name}`, get(null, path));
    await deny(`list ${name}`, list(null, name));
    await deny(`write ${name}`, commit(null, set(`${name}/evil`, { ownerUid: 'x', customerId: 'x', role: 'admin' })));
    await deny(`delete ${name}`, commit(null, del(path)));
  }
  for (const path of [
    `users/${CUST}/private/safety`, `users/${CUST}/private/garage`, `users/${DRV}/private/identity`,
    `users/${TC}/fleet_vehicles/car1`, 'bookings/bAccepted/private/trip', 'bookings/bAccepted/messages/m1',
    `driverVerifications/${DRV}/documents/driving_licence_front`,
  ]) await deny(`read ${path}`, get(null, path));
  await deny('list live trip shares', list(null, 'liveTripShares'));
  await deny('write live trip share', commit(null, set(`liveTripShares/${'b'.repeat(32)}`, { ownerUid: 'x', active: true, bookingId: 'b' })));
  await deny('move someone\'s live share', commit(null, update(`liveTripShares/${TOKEN}`, { lat: 0 })));
  await deny('enumerate phone registry', list(null, 'phone_registry'));
  await deny('claim a phone number', commit(null, set('phone_registry/9000000001', { role: 'driver', createdAt: NOW })));
  await allow('family opens one live share by its secret token', get(null, `liveTripShares/${TOKEN}`));
  await allow('sign-up checks one exact phone number', get(null, 'phone_registry/9876543210'));
}

// --- 2. Privilege escalation ----------------------------------------------------------------

async function privilegeEscalation() {
  section('Privilege escalation');
  const self = (uid, data) => commit(uid, update(`users/${uid}`, data));
  for (const [label, data] of [
    ['isVerified', { isVerified: true }],
    ['verificationStatus verified', { verificationStatus: 'verified' }],
    ['verificationStatus pending without documents', { verificationStatus: 'pending' }],
    ['outstationFastTrackApproved', { outstationFastTrackApproved: true }],
    ['role admin', { role: 'admin' }],
    ['role customer', { role: 'customer' }],
    ['rating', { rating: 4.9 }],
    ['reviewCount', { reviewCount: 500 }],
    ['completedTrips', { completedTrips: 500 }],
    ['reputationScore', { reputationScore: 9999 }],
    ['level', { level: 99 }],
    ['endorsedBadges', { endorsedBadges: ['night_expert'] }],
    ['nonSmokerAdminClearedAt', { nonSmokerAdminClearedAt: NOW }],
    ['verifiedAt', { verifiedAt: NOW }],
    ['status', { status: 'suspended' }],
    ['email', { email: 'evil@example.test' }],
    ['rate below the Admin floor', { rateCard: { local: 1, multiDay: 900, outstation: 1000 } }],
    ['rate above the 5,000 cap', { rateCard: { local: 800, multiDay: 900, outstation: 99999 } }],
    ['Aadhaar number', { aadhaarNumber: '123412341234' }],
    ['public licence number', { drivingLicenceNumber: 'MH1220180012345' }],
    ['public ID number', { governmentIdNumber: 'ABCDE1234F' }],
    ['public trusted contacts', { trustedContacts: [{ name: 'x', phone: '9876543210' }] }],
    ['AI review summary', { aiReviewSummary: 'Best driver', aiReviewSummaryUpdatedAt: NOW, aiReviewSummaryReviewCount: 9, aiReviewSummarySource: 'gemini' }],
  ]) await deny(`driver sets own ${label}`, self(DRV_NEW, data));
  for (const [label, data] of [
    ['customerOwnerVerified', { customerOwnerVerified: true }],
    ['role admin', { role: 'admin' }],
    ['role driver', { role: 'driver' }],
    ['travelCompanyVerified', { travelCompanyVerified: true }],
    ['public emergency contact', { emergencyContact: { name: 'x', phone: '9876543210' } }],
    ['public garage', { savedCars: [{ id: '1' }] }],
  ]) await deny(`customer sets own ${label}`, self(CUST, data));
  for (const [label, data] of [
    ['travelCompanyVerified', { travelCompanyVerified: true }],
    ['verificationStatus', { verificationStatus: 'verified' }],
    ['role admin', { role: 'admin' }],
  ]) await deny(`company sets own ${label}`, self(TC_NEW, data));
  await deny('approved company changes companyName', self(TC, { companyName: 'Other Travels' }));
  await deny('approved company changes display name', self(TC, { name: 'Other Travels' }));

  const signup = (uid, role, extra) => commit(uid, set(`users/${uid}`, profile(uid, role, extra)));
  await deny('sign up as admin', signup('s1', 'admin'));
  await deny('sign up as a driver with isVerified', signup('s2', 'driver', { isVerified: true }));
  await deny('sign up as a verified driver', signup('s3', 'driver', { verificationStatus: 'verified' }));
  await deny('sign up with fast-track', signup('s4', 'driver', { outstationFastTrackApproved: true }));
  await deny('sign up with a review count', signup('s5', 'driver', { reviewCount: 200 }));
  await deny('sign up with endorsed badges', signup('s6', 'driver', { endorsedBadges: ['night_expert'] }));
  await deny('sign up with an owner badge', signup('s7', 'customer', { customerOwnerVerified: true }));
  await deny('sign up as a verified company', signup('s8', 'travel_company', { ...company, travelCompanyVerified: true, verificationStatus: 'pending' }));
  await deny('sign up under another uid', commit('s9', set('users/s10', profile('s10', 'customer'))));
  await deny('customer writes the rate card', commit(CUST, update('system_settings/rate_card', { dailyRateLocal: 1 })));
  await deny('driver approves own verification document record', commit(DRV, set(`driverVerifications/${DRV}`, { status: 'verified' })));
  await deny('driver replaces a document after verification', commit(DRV, set(`driverVerifications/${DRV}/documents/driving_licence_front`, { type: 'driving_licence_front' })));
  await deny('driver writes own schedule lock', commit(DRV, set(`drivers/${DRV}/schedule_locks/2026-12-30`, { a: 1 })));
  await deny('admin verifies own account', commit(ADMIN, update(`users/${ADMIN}`, { verificationStatus: 'verified' })));
  await deny('unverified driver sets a payout UPI ID', commit(DRV_NEW, update(`users/${DRV_NEW}`, { upiId: 'new@okaxis' })));
  await deny('sign up with a payout UPI ID', signup('s9', 'driver', { verificationStatus: 'unverified', upiId: 'new@okaxis' }));
  await allow('verified driver sets a payout UPI ID', commit(DRV, update(`users/${DRV}`, { upiId: 'ok@okaxis' })));
  await allow('driver removes the payout UPI ID', commit(DRV, update(`users/${DRV}`, { upiId: DELETE })));

  await allow('customer signs up', signup('n1', 'customer', { phoneVerified: true }));
  await allow('driver signs up', signup('n2', 'driver', { phoneVerified: true, experienceYears: 3, indicativeRate: 100, dailyRateLocal: 800, dailyRateOutstation: 1000, verificationStatus: 'unverified' }));
  await allow('company signs up with its document in one batch', commit('n3',
    set('users/n3', profile('n3', 'travel_company', { ...company, name: company.companyName, travelCompanyVerified: false, verificationStatus: 'pending' })),
    set('travel_company_verifications/n3', tcVerification('n3')),
    set('phone_registry/9000000003', { role: 'travel_company', createdAt: NOW })));
  for (const [who, uid, role, phone] of [['customer', CUST, 'customer', '9000000011'], ['driver', DRV, 'driver', '9000000012']]) {
    const change = update(`users/${uid}`, { phone: `+91${phone}`, phoneVerified: true });
    await deny(`stranger changes a ${who}'s phone number`, commit(STRANGER, change));
    await deny(`signed-out visitor changes a ${who}'s phone number`, commit(null, change));
    await allow(`${who} changes own phone number`, commit(uid, change));
    await allow(`${who} reserves the new number`, commit(uid, set(`phone_registry/${phone}`, { role, createdAt: NOW })));
    await deny(`stranger takes over the ${who}'s reserved number`, commit(STRANGER, set(`phone_registry/${phone}`, { role: 'driver', createdAt: NOW })));
    await deny(`stranger frees the ${who}'s reserved number`, commit(STRANGER, del(`phone_registry/${phone}`)));
  }
  await deny('reserve a number with extra personal data', commit(CUST, set('phone_registry/9000000013', { role: 'customer', createdAt: NOW, uid: CUST })));
  await allow('driver edits own name', self(DRV_NEW, { name: 'सुनील पाटील', experienceYears: 4 }));
  await allow('driver saves a valid rate card', self(DRV_NEW, { rateCard: { local: 850, multiDay: 950, outstation: 1100 }, dailyRateLocal: 850 }));
  await allow('driver uploads the required documents', commit(DRV_NEW, ...['driving_licence_front', 'government_id_front'].map((type) =>
    set(`driverVerifications/${DRV_NEW}/documents/${type}`, {
      type, storagePath: `driverVerification/${DRV_NEW}/${type}/1.jpg`, contentType: 'image/jpeg', sizeBytes: 5000,
      status: 'pending', ...(type.startsWith('government') ? { governmentIdType: 'pan' } : {}),
    }))));
  await allow('driver submits for review', self(DRV_NEW, {
    photoUrl: 'x', verificationStatus: 'pending', verificationSubmittedAt: NOW, verificationConsentAt: NOW,
    verificationProvider: 'manual', verificationMethod: 'document_upload', verificationReference: null,
  }));
  await allow('admin verifies the driver', commit(ADMIN, update(`users/${DRV_NEW}`, { verificationStatus: 'verified' })));
  await allow('admin approves fast-track', commit(ADMIN, update(`users/${DRV_NEW}`, { outstationFastTrackApproved: true })));
  await allow('admin awards the owner badge', commit(ADMIN, update(`users/${CUST}`, { customerOwnerVerified: true })));
}

// --- 3. IDOR and privacy --------------------------------------------------------------------

async function idor() {
  section('IDOR and privacy isolation');
  for (const [label, path] of [
    ['emergency contact', `users/${CUST}/private/safety`],
    ['garage', `users/${CUST}/private/garage`],
    ['driver identity numbers', `users/${DRV}/private/identity`],
    ['fleet vehicle', `users/${TC}/fleet_vehicles/car1`],
    ['owner verification', `customer_verifications/${CUST}`],
    ['company verification', `travel_company_verifications/${TC}`],
    ['driver documents', `driverVerifications/${DRV}/documents/driving_licence_front`],
    ['avoid pair', `driver_avoid_pairs/${DRV}_${CUST}`],
    ['admin review note', 'customer_review_notes/bNote'],
    ['booking', 'bookings/bAccepted'],
    ['exact pickup', 'bookings/bAccepted/private/trip'],
    ['chat message', 'bookings/bAccepted/messages/m1'],
    ['notification', 'notifications/n1'],
    ['report', 'reports/r1'],
    ['DigiLocker session', 'digilocker_sessions/d1'],
    ['contact request', 'reference_contact_requests/rq1'],
  ]) {
    await deny(`stranger reads victim's ${label}`, get(STRANGER, path));
    await deny(`stranger overwrites victim's ${label}`, commit(STRANGER, update(path, { hacked: true })));
  }
  for (const c of ['bookings', 'customer_verifications', 'travel_company_verifications', 'customer_review_notes', 'driver_avoid_pairs', 'notifications', 'reports', 'fleet_broadcasts', 'digilocker_sessions'])
    await deny(`stranger lists ${c}`, list(STRANGER, c));
  await deny('stranger lists victim\'s bookings', list(STRANGER, 'bookings', 'customerId', CUST));
  await deny('stranger lists live shares', list(STRANGER, 'liveTripShares'));
  await deny('stranger edits victim\'s profile', commit(STRANGER, update(`users/${CUST}`, { name: 'x' })));
  await deny('stranger deletes victim\'s profile', commit(STRANGER, del(`users/${CUST}`)));
  await deny('customer reads the admin note about them', get(CUST, 'customer_review_notes/bNote'));
  await deny('driver reads the exact pickup before payment', get(DRV, 'bookings/bRequested/private/trip'));
  await deny('company reads another company\'s car', get(TC_NEW, `users/${TC}/fleet_vehicles/car1`));

  await deny('driver B reads driver A\'s request', get(DRV2, 'bookings/bRequested'));
  await deny('driver B accepts driver A\'s request', tamper(newBooking, {}, DRV2, acceptUpdate()));
  await deny('driver B takes over driver A\'s request', tamper(newBooking, {}, DRV2, { driverId: DRV2 }));
  await deny('driver B cancels driver A\'s trip', tamper(accepted, {}, DRV2, cancelByDriver()));
  await deny('stranger cancels victim\'s trip', tamper(accepted, {}, STRANGER, cancelByCustomer()));
  await deny('stranger books as the victim', commit(STRANGER, set('bookings/spoof', newBooking('spoof'))));
  const interest = (who, path, ids) => commit(who, update(`fleet_broadcasts/${path}`, { interestedDriverIds: ids }));
  await deny('driver B adds driver A\'s interest', interest(DRV2, 'fbPool', [DRV]));
  await deny('driver B adds both drivers', interest(DRV2, 'fbPool', [DRV, DRV2]));
  await deny('driver B answers a broadcast meant for driver A', interest(DRV2, 'fb1', [DRV2]));
  await deny('driver answers a closed broadcast', interest(DRV, 'fbClosed', [DRV]));
  await deny('customer adds interest', interest(CUST, 'fbPool', [CUST]));
  await deny('stranger publishes a live link on a booking', commit(STRANGER, set('bookings/bAccepted/live_share/driver', { ownerUid: STRANGER, token: TOKEN, updatedAt: NOW })));
  await deny('stranger hijacks a live share', commit(STRANGER, update(`liveTripShares/${TOKEN}`, { ownerUid: STRANGER })));
  await deny('stranger notifies the victim', commit(STRANGER, set('notifications/spam', { recipientUid: CUST, read: false, title: 'x', message: 'y' })));
  await deny('stranger chats on the victim\'s booking', commit(STRANGER, set('bookings/bAccepted/messages/s', message('bAccepted', STRANGER, 'customer'))));
  await deny('driver chats as the customer uid', commit(DRV, set('bookings/bAccepted/messages/s', message('bAccepted', CUST, 'customer'))));
  await deny('driver labels a message as the customer\'s', commit(DRV, set('bookings/bAccepted/messages/s2', message('bAccepted', DRV, 'customer'))));
  await deny('driver sends a 100,000 character message', commit(DRV, set('bookings/bAccepted/messages/s3', message('bAccepted', DRV, 'driver', { text: 'x'.repeat(100000) }))));

  await deny('customer blocks another driver\'s calendar', commit(CUST, set('blocks/evil', block({ driverId: DRV2 }))));
  await deny('stranger blocks the driver\'s calendar', commit(STRANGER, set('blocks/evil', block())));
  await deny('driver moves a block onto another driver', commit(DRV, update('blocks/blkPersonal', { driverId: DRV2 })));
  await deny('stranger deletes a block', commit(STRANGER, del('blocks/blk1')));
  await deny('stranger reviews a trip they were not on', commit(STRANGER, set(`reviews/bDone_${STRANGER}`, review('bDone', STRANGER, DRV))));
  await deny('customer reviews an unfinished trip', commit(CUST, set(`reviews/bAccepted_${CUST}`, review('bAccepted', CUST, DRV))));
  await deny('customer reviews twice under another id', commit(CUST, set('reviews/second', review('bDone', CUST, DRV))));
  await deny('customer gives a 6 star review', commit(CUST, set(`reviews/bDone_${CUST}`, review('bDone', CUST, DRV, { rating: 6 }))));
  await deny('stranger rates the customer', commit(STRANGER, set('customer_reviews/bDone', customerReview({ driverId: STRANGER }))));
  await deny('driver leaks a private note into the public review', commit(DRV, set('customer_reviews/bDone', customerReview({ privateAdminNote: 'x' }))));
  await deny('driver publishes a credit for someone else\'s trip', commit(DRV2, set(`trip_credits/bDone_${DRV2}`, { uid: DRV2, bookingId: 'bDone', role: 'driver', countsAsLocal: true, createdAt: NOW })));
  await deny('driver publishes a credit for an unfinished trip', commit(DRV, set(`trip_credits/bAccepted_${DRV}`, { uid: DRV, bookingId: 'bAccepted', role: 'driver', countsAsLocal: true, createdAt: NOW })));
  await deny('driver writes a customer reference about themself', commit(DRV, set('customer_references/self', { driverId: DRV, customerId: DRV, consentGiven: true, rating: 5, quote: 'Best' })));
  await deny('customer moves a reference to another driver', commit(CUST, update('customer_references/ref1', { driverId: DRV2 })));
  await deny('driver moves a DigiLocker session to another driver', commit(DRV, update('digilocker_sessions/d1', { driverId: DRV2 })));
  await deny('driver changes who asked for contact', commit(DRV, update('reference_contact_requests/rq1', { requesterCustomerId: STRANGER })));
  const aggregate = (data) => commit(STRANGER, update(`users/${DRV}`, data));
  await deny('stranger inflates a driver\'s trip count', aggregate({ rating: 4.8, reviewCount: 11, completedTrips: 9999 }));
  await deny('stranger drops a 4.8 rating to 1.0 in one write', aggregate({ rating: 1, reviewCount: 11, completedTrips: 12 }));

  await allow('owner reads own emergency contact', get(CUST, `users/${CUST}/private/safety`));
  await allow('owner saves own garage', commit(CUST, set(`users/${CUST}/private/garage`, { savedCars: [], defaultPickupArea: 'Rajarampuri', updatedAt: NOW })));
  await deny('owner saves 11 cars', commit(CUST, set(`users/${CUST}/private/garage`, { savedCars: Array.from({ length: 11 }, (_, i) => ({ id: String(i) })), defaultPickupArea: '', updatedAt: NOW })));
  await allow('driver moves identity numbers out of the public profile', (async () => {
    await seed({ 'users/drvLegacy': profile('drvLegacy', 'driver', { drivingLicenceNumber: 'MH1', governmentIdNumber: 'A', trustedContacts: [] }) });
    return commit('drvLegacy',
      set('users/drvLegacy/private/identity', { drivingLicenceNumber: 'MH1', governmentIdNumber: 'A', updatedAt: NOW }),
      update('users/drvLegacy', { drivingLicenceNumber: DELETE, governmentIdNumber: DELETE, trustedContacts: DELETE }));
  })());
  await allow('customer caches a driver review summary', commit(CUST, update(`users/${DRV}`, { aiReviewSummary: 'Calm driver', aiReviewSummaryUpdatedAt: NOW, aiReviewSummaryReviewCount: 9, aiReviewSummarySource: 'extractive' })));
  await allow('driver saves own identity numbers', commit(DRV, set(`users/${DRV}/private/identity`, { drivingLicenceNumber: 'MH1220180012345', governmentIdNumber: 'ABCDE1234F', updatedAt: NOW })));
  await allow('admin reads driver identity numbers', get(ADMIN, `users/${DRV}/private/identity`));
  await allow('user saves own trusted contacts', commit(CUST, set(`users/${CUST}/private/trusted_contacts`, { contacts: [], updatedAt: NOW })));
  await allow('company reads own car', get(TC, `users/${TC}/fleet_vehicles/car1`));
  await allow('customer reads own booking', get(CUST, 'bookings/bAccepted'));
  await allow('driver reads own booking', get(DRV, 'bookings/bAccepted'));
  await allow('driver reads the exact pickup after payment', get(DRV, 'bookings/bAccepted/private/trip'));
  await allow('customer lists own bookings', list(CUST, 'bookings', 'customerId', CUST));
  await allow('customer reads own chat', get(CUST, 'bookings/bAccepted/messages/m1'));
  await allow('driver adds own interest', interest(DRV, 'fb1', [DRV]));
  await allow('driver withdraws own interest', interest(DRV, 'fb1', []));
  await allow('customer chats on own booking', commit(CUST, set('bookings/bAccepted/messages/c', message('bAccepted', CUST, 'customer'))));
  await allow('driver chats in Marathi on own booking', commit(DRV, set('bookings/bAccepted/messages/d', message('bAccepted', DRV, 'driver', { text: 'मी निघालो आहे' }))));
  await allow('customer notifies the driver', commit(CUST, set('notifications/ok', { recipientUid: DRV, read: false, title: 'x', message: 'y', bookingId: 'bAccepted' })));
  await allow('customer locks the booked driver\'s dates', commit(CUST, set('blocks/ok', block())));
  await allow('driver extends own block', commit(DRV, update('blocks/blk1', { endDate: '2027-01-01' })));
  await allow('customer reviews the driver and updates the average', commit(CUST,
    update(`users/${DRV}`, { rating: 4.8, completedTrips: 12, reviewCount: 11 }),
    set(`reviews/bDone_${CUST}`, review('bDone', CUST, DRV))));
  await allow('customer gives an honest 1 star review', commit(CUST, update(`users/${DRV}`, { rating: 4.5, completedTrips: 12, reviewCount: 12 })));
  await allow('driver rates the customer', commit(DRV, set('customer_reviews/bDone', customerReview())));
  await allow('driver sends a private note to Admin', commit(DRV, set('customer_review_notes/bDone', { bookingId: 'bDone', driverId: DRV, customerId: CUST, note: 'x', createdAt: NOW })));
  await allow('driver publishes a real trip credit', commit(DRV, set(`trip_credits/bDone_${DRV}`, { uid: DRV, bookingId: 'bDone', role: 'driver', countsAsLocal: true, createdAt: NOW })));
  await deny('customer gives a reference without a completed trip', commit(CUST, set('customer_references/bad', { driverId: DRV, customerId: CUST, bookingId: 'bAccepted', rating: 5, quote: 'x', consentGiven: true })));
  await allow('customer gives a reference', commit(CUST, set('customer_references/ok', { id: 'ok', driverId: DRV, customerId: CUST, bookingId: 'bDone', rating: 5, quote: 'x', consentGiven: true })));
  await allow('customer withdraws a reference', commit(CUST, update('customer_references/ref1', { consentWithdrawn: true, consentGiven: false, withdrawnAt: NOW })));
  await allow('driver cancels own DigiLocker session', commit(DRV, update('digilocker_sessions/d1', { status: 'cancelled', updatedAt: NOW })));
}

// --- 4. Financial and workflow tampering ----------------------------------------------------

async function financial() {
  section('Financial and workflow tampering');
  const create = (extra, who = CUST) => {
    counter += 1;
    return commit(who, set(`bookings/c${counter}`, newBooking(`c${counter}`, extra)));
  };
  for (const [label, extra] of [
    ['platform fee 0 without a waiver', { ...deposit, platformFeeAmount: 0, confirmationDepositAmount: 200 }],
    ['negative driver advance', { ...deposit, driverSettlementAmount: -1, confirmationDepositAmount: 9 }],
    ['driver advance above 200', { ...deposit, driverSettlementAmount: 201, confirmationDepositAmount: 211 }],
    ['mismatched deposit total', { ...deposit, confirmationDepositAmount: 100 }],
    ['waiver without a reason', { platformFeeWaived: true }],
    ['waiver with an invented reason', { platformFeeWaived: true, loyaltyWaiverReason: 'because' }],
    ['the travel partner waiver as a customer', { platformFeeWaived: true, loyaltyWaiverReason: 'travel_partner_monthly_volume' }],
    ['an agreed price', { agreedPrice: 1 }],
    ['status accepted', { status: 'accepted' }],
    ['escrow already held', { escrowStatus: 'held' }],
    ['a payment id', { paymentId: 'fake' }],
    ['a forged driver offer', { currentOffer: offer('x', 'driver', 1) }],
    ['zero fare', { estimatedRate: 0 }],
    ['a forged start request', { startConfirmation: { status: 'pending' } }],
    ['a forged completion request', { completionConfirmation: { status: 'pending' } }],
    ['a forged selfie', { driverStartSelfie: { photoUri: PHOTO } }],
    ['a forged extension', { pendingExtension: extension() }],
    ['a forged extension history', { extensionHistory: [{ previousTotalAmount: 1 }] }],
    ['a forged refund', { refundAmount: 210, creditCarryoverEligible: true }],
    ['company fields as a customer', { isTravelCompanyBooking: true, companyName: 'X', fleetVehicleId: 'car1' }],
    ['themself as the driver', { driverId: CUST }],
    ['a customer as the driver', { driverId: STRANGER }],
    ['11 stops', { stopsCount: 11 }],
  ]) await deny(`create a booking with ${label}`, create(extra));
  await deny('unverified company creates a fleet booking', commit(TC_NEW, set('bookings/tcBad', fleetBooking('tcBad', { customerId: TC_NEW }))));
  await deny('verified company books a car it does not own', commit(TC, set('bookings/tcBad2', fleetBooking('tcBad2', { fleetVehicleId: 'nope' }))));
  await deny('verified company uses another company name', commit(TC, set('bookings/tcBad3', fleetBooking('tcBad3', { companyName: 'Other' }))));
  await deny('unverified company posts a broadcast', commit(TC_NEW, set('fleet_broadcasts/bad', broadcast({ companyId: TC_NEW }))));
  await deny('customer posts a broadcast', commit(CUST, set('fleet_broadcasts/bad', broadcast({ companyId: CUST }))));
  await deny('company posts a broadcast with fake interest', commit(TC, set('fleet_broadcasts/bad', broadcast({ interestedDriverIds: [DRV] }))));
  await deny('company posts a broadcast for 21 drivers', commit(TC, set('fleet_broadcasts/bad', broadcast({ driversNeeded: 21 }))));
  await deny('company posts a broadcast that ends before it starts', commit(TC, set('fleet_broadcasts/bad', broadcast({ endDate: '2026-12-01' }))));

  const states = { requested: newBooking, awaiting: awaiting, accepted: accepted, 'in progress': inProgress };
  for (const [state, make] of Object.entries(states)) {
    for (const [who, uid] of [['customer', CUST], ['driver', DRV]]) {
      for (const data of [
        { confirmationDepositAmount: 1 }, { driverSettlementAmount: 0 }, { platformFeeAmount: 0 },
        { platformFeeWaived: true, loyaltyWaiverReason: 'fifth_trip_milestone' }, { carRegistrationNumber: 'MH 01 ZZ 1' },
        { agreedPrice: 1 }, { estimatedRate: 1 }, { customerId: uid === CUST ? STRANGER : DRV2 }, { driverId: DRV2 },
        { startDate: '2027-02-01' }, { endDate: '2027-02-01' },
      ]) await deny(`${who} changes ${Object.keys(data)[0]} on a ${state} booking`, tamper(make, {}, uid, data));
    }
  }

  const propose = (path, id, by, extra = {}) => update(path, { status: 'negotiating', currentOffer: offer(id, by), negotiationHistory: [offer(id, by)], ...extra });
  const proposeWith = (uid, by, extra) => onBooking(newBooking, {}, (p, id) => commit(uid, propose(p, id, by, extra)));
  await deny('offer that also reassigns the driver', proposeWith(CUST, 'customer', { driverId: DRV2 }));
  await deny('offer that also reassigns the customer', proposeWith(DRV, 'driver', { customerId: STRANGER }));
  await deny('offer that also moves the dates', proposeWith(CUST, 'customer', { endDate: '2027-02-01' }));
  await deny('offer that also plants a deposit', proposeWith(CUST, 'customer', { confirmationDepositAmount: 1 }));
  await deny('customer sends an offer as the driver', proposeWith(CUST, 'driver'));
  await deny('offer of zero rupees', onBooking(newBooking, {}, (p, id) => commit(CUST, propose(p, id, 'customer', { currentOffer: offer(id, 'customer', 0) }))));
  const negotiating = (by, amount) => (id, extra) => newBooking(id, { status: 'negotiating', currentOffer: offer(id, by, amount), negotiationHistory: [offer(id, by, amount)], ...extra });
  await deny('customer plants a driver offer through a trip edit', tamper(newBooking, { status: 'negotiating' }, CUST, { additionalRequirements: 'x', currentOffer: offer('x', 'driver', 1) }));
  await deny('customer rewrites the pending driver offer through a trip edit', tamper(negotiating('driver', 1500), {}, CUST, { currentOffer: offer('x', 'driver', 1, 'superseded') }));
  const acceptOffer = (id, amount, extra = {}) => acceptUpdate({ agreedVia: 'negotiated', agreedDriverWage: amount, agreedPrice: amount + 1000, collectFromCustomerAmount: amount + 800, currentOffer: offer(id, 'driver', amount, 'accepted'), negotiationHistory: [], ...extra });
  const acceptAs = (uid, by, extra) => onBooking(negotiating(by, 1500), {}, (p, id) => commit(uid, update(p, { ...acceptOffer(id, 1500, extra), currentOffer: offer(id, by, 1500, 'accepted') })));
  await deny('customer accepts own offer', acceptAs(CUST, 'customer'));
  await deny('customer accepts a lower total than offered', acceptAs(CUST, 'driver', { agreedPrice: 100 }));
  await deny('customer accepts with a zero driver advance', acceptAs(CUST, 'driver', { driverSettlementAmount: 0, confirmationDepositAmount: 10, collectFromCustomerAmount: 2500 }));
  await deny('customer accepts with a zero balance', acceptAs(CUST, 'driver', { collectFromCustomerAmount: 0 }));
  await deny('customer moves the dates while accepting', acceptAs(CUST, 'driver', { endDate: '2027-02-01' }));
  await deny('customer rewrites the halt agreement while accepting', acceptAs(CUST, 'driver', { haltAgreement: { ...locked, mealsArrangement: 'customer_provides' } }));
  for (const [label, extra] of [
    ['a higher price', { agreedPrice: 9000 }], ['an inflated balance', { collectFromCustomerAmount: 9000 }],
    ['fee 0 without a waiver', { platformFeeAmount: 0, confirmationDepositAmount: 200 }],
    ['new dates', { startDate: '2027-02-01' }], ['status accepted, skipping payment', { status: 'accepted' }],
    ['escrow already held', { escrowStatus: 'held' }], ['a new car plate', { carRegistrationNumber: 'MH 01 ZZ 1' }],
  ]) await deny(`driver accepts with ${label}`, tamper(newBooking, {}, DRV, acceptUpdate(extra)));
  await deny('customer accepts on behalf of the driver', tamper(newBooking, {}, CUST, acceptUpdate()));
  await deny('unverified driver accepts a Car Drop', (async () => {
    await seed({ 'users/drvU': profile('drvU', 'driver', { verificationStatus: 'unverified' }) });
    return tamper(newBooking, { driverId: 'drvU', bookingMode: 'car_drop' }, 'drvU', acceptUpdate());
  })());

  for (const [label, extra] of [
    ['a smaller deposit', { confirmationDepositAmount: 1 }], ['new dates', { endDate: '2027-02-01' }],
    ['a new halt agreement', { haltAgreement: { ...locked, returnType: 'one_way_drop' } }],
    ['an empty payment id', { paymentId: '' }], ['an unknown payment mode', { paymentMode: 'free' }],
    ['credit from no booking', { paymentMode: 'replacement_credit_carryover' }],
    ['credit from a booking that has none', { paymentMode: 'replacement_credit_carryover', carriedOverFromBookingId: 'bDone' }],
  ]) await deny(`customer pays with ${label}`, tamper(awaiting, {}, CUST, payUpdate(extra)));
  await deny('driver marks the deposit as paid', tamper(awaiting, {}, DRV, payUpdate()));
  await deny('customer skips acceptance and pays', tamper(newBooking, {}, CUST, payUpdate()));

  for (const status of ['awaiting', 'accepted', 'in progress']) {
    for (const [who, uid, role] of [['customer', CUST, 'customer'], ['driver', DRV, 'driver']]) {
      await deny(`${who} changes the offer on a ${status} booking`, onBooking(states[status], {}, (p, id) => commit(uid, propose(p, id, role))));
      await deny(`${who} sends a fare message on a ${status} booking`, onBooking(states[status], {}, (p, id) => commit(uid, set(`${p}/messages/o`, message(id, uid, role, { type: 'price_offer', offerAmount: 1 })))));
      await deny(`${who} hides an offer in a chat message on a ${status} booking`, onBooking(states[status], {}, (p, id) => commit(uid, set(`${p}/messages/o`, message(id, uid, role, { offerAmount: 1 })))));
    }
  }
  await deny('fake "offer accepted" notice', onBooking(awaiting, {}, (p, id) => commit(CUST, set(`${p}/messages/o`, message(id, CUST, 'customer', { type: 'offer_accepted', offerAmount: 1 })))));
  await deny('chat after the trip is completed', commit(CUST, set('bookings/bDone/messages/o', message('bDone', CUST, 'customer'))));

  await deny('driver replaces the start selfie', tamper(arrived, {}, DRV, { ...startUpdate(), driverStartSelfie: { photoUri: `${PHOTO}BB`, capturedAt: NOW, capturedBy: DRV } }));
  await deny('driver replaces the handover', tamper(arrived, {}, DRV, { ...startUpdate(), preTripHandover: { ...startUpdate().preTripHandover, startOdometerKm: 1 } }));
  await deny('driver replaces the handover during the trip', tamper(inProgress, {}, DRV, { preTripHandover: { ...startUpdate().preTripHandover, startOdometerKm: 1 }, updatedAt: NOW }));
  await deny('customer re-confirms the handover', tamper(inProgress, {}, CUST, { preTripCustomerConfirmation: { ...confirmation(), confirmedAt: 'later' }, updatedAt: NOW }));
  await deny('driver confirms the handover for the customer', tamper(inProgress, { preTripCustomerConfirmation: undefined }, DRV, { preTripCustomerConfirmation: confirmation(), updatedAt: NOW }));
  await deny('driver submits the handover as the customer', tamper(accepted, {}, DRV, startUpdate(CUST)));
  await deny('driver submits a handover without documents', tamper(accepted, {}, DRV, { ...startUpdate(), preTripHandover: { ...startUpdate().preTripHandover, essentialsCheck: { ...essentials, rcInsurancePucPresent: false } } }));
  await deny('driver starts the trip alone', tamper(arrived, {}, DRV, startConfirm));
  await deny('customer starts before the driver arrives', tamper(accepted, {}, CUST, startConfirm));
  await deny('customer changes the start odometer', tamper(arrived, {}, CUST, { ...startConfirm, startOdometerKm: 1 }));
  await deny('driver completes the trip alone', tamper(ending, {}, DRV, completionConfirm()));
  await deny('customer completes before the driver asks', tamper(inProgress, {}, CUST, completionConfirm()));
  await deny('customer completes and lowers the driver advance', tamper(ending, {}, CUST, completionConfirm({ driverSettlementAmount: 0 })));
  await deny('customer completes with no payout to the driver', tamper(ending, {}, CUST, completionConfirm({ driverCompensationAmount: 0 })));
  await deny('customer changes the end odometer', tamper(ending, {}, CUST, completionConfirm({ postTripHandover: { ...postTrip, endOdometerKm: 41001, customerSignOffStatus: 'confirmed_ok' } })));
  await deny('driver ends below the start odometer', tamper(inProgress, {}, DRV, { ...completionRequest, postTripHandover: { ...postTrip, endOdometerKm: 1 } }));
  await deny('completed booking is reopened', tamper(completed, {}, CUST, { status: 'accepted' }));

  await deny('customer refunds more than the deposit', tamper(accepted, {}, CUST, cancelByCustomer({ refundAmount: 9999 })));
  await deny('customer refunds the platform fee too', tamper(accepted, {}, CUST, cancelByCustomer({ refundAmount: 210 })));
  await deny('customer claims a refund without paying', tamper(awaiting, {}, CUST, cancelByCustomer()));
  await deny('customer gives themself carry-over credit', tamper(accepted, {}, CUST, cancelByCustomer({ creditCarryoverEligible: true })));
  await deny('driver cancels and keeps the advance', tamper(accepted, {}, DRV, cancelByDriver({ refundAmount: 0, driverCompensationAmount: 200 })));
  await deny('driver cancels and refunds only part', tamper(accepted, {}, DRV, cancelByDriver({ refundAmount: 10 })));
  await deny('driver cancels as the customer', tamper(accepted, {}, DRV, cancelByCustomer({ escrowStatus: 'forfeited_to_driver', refundAmount: 0, driverCompensationAmount: 200 })));
  const endEarly = { status: 'pending', reason: 'Reached early', requestedBy: 'customer', requestedAt: NOW };
  const endEarlyConfirm = (extra = {}) => ({
    status: 'cancelled_by_customer', cancellationReason: endEarly.reason, midTripCancelRequest: { ...endEarly, status: 'confirmed', confirmedAt: NOW },
    escrowStatus: 'forfeited_to_driver', refundAmount: 0, driverCompensationAmount: 200, cancellationPolicyOutcome: 'mid_trip_mutual_settled', updatedAt: NOW, ...extra,
  });
  await deny('driver inflates the early-end payout', tamper(inProgress, { midTripCancelRequest: endEarly }, DRV, endEarlyConfirm({ driverCompensationAmount: 5000 })));
  await deny('driver ends early without a request', tamper(inProgress, {}, DRV, endEarlyConfirm()));

  await deny('driver approves an extension at a higher price', tamper(accepted, { pendingExtension: extension() }, DRV, extensionApproval({ agreedPrice: 9000 })));
  await deny('driver approves an extension with an inflated balance', tamper(accepted, { pendingExtension: extension() }, DRV, extensionApproval({ collectFromCustomerAmount: 9000 })));
  await deny('customer approves own extension', tamper(accepted, { pendingExtension: extension() }, CUST, extensionApproval()));
  await deny('customer lowers the price through an extension', tamper(accepted, {}, CUST, { pendingExtension: extension({ proposedTotalAmount: 1 }), updatedAt: NOW }));

  await deny('owner edits an approved verification', commit('custApproved', set('customer_verifications/custApproved', custVerification('custApproved'))));
  await deny('customer approves own verification', commit(CUST, set(`customer_verifications/${CUST}`, custVerification(CUST, 'approved'))));
  await deny('company edits an approved verification', commit(TC, set(`travel_company_verifications/${TC}`, tcVerification(TC))));
  await deny('company approves own verification', commit(TC_NEW, set(`travel_company_verifications/${TC_NEW}`, tcVerification(TC_NEW, 'approved'))));
  await deny('customer files a company verification', commit(CUST, set(`travel_company_verifications/${CUST}`, tcVerification(CUST))));
  await deny('customer adds an ID number to a verification', commit(CUST, set(`customer_verifications/${CUST}`, { ...custVerification(CUST), aadhaarNumber: '1' })));
  await deny('customer uploads an oversized photo', commit(CUST, set(`customer_verifications/${CUST}`, { ...custVerification(CUST), photoUri: `data:image/jpeg;base64,${'A'.repeat(140000)}` })));

  // The complete legal lifecycle, exactly as the app writes it.
  await allow('customer creates a full request', create({}));
  await allow('customer creates a waived 5th-trip request', create({ platformFeeWaived: true, loyaltyWaiverReason: 'fifth_trip_milestone' }));
  await allow('customer creates a replacement request', create({ isReplacement: true, originalBookingId: 'bCancelled', replacementAttemptCount: 1, carriedOverFromBookingId: 'bCancelled' }));
  await allow('verified company books its own car', commit(TC, set('bookings/tcOk', fleetBooking('tcOk'))));
  await allow('verified company books with the volume waiver', commit(TC, set('bookings/tcOk2', fleetBooking('tcOk2', { platformFeeWaived: true, loyaltyWaiverReason: 'travel_partner_monthly_volume' }))));
  await allow('verified company posts a broadcast', commit(TC, set('fleet_broadcasts/ok', broadcast())));
  await allow('verified company closes a broadcast', commit(TC, update('fleet_broadcasts/ok', { status: 'closed', updatedAt: NOW })));
  await allow('customer edits the trip and supersedes an offer', tamper(negotiating('driver', 1500), {}, CUST, { additionalRequirements: 'Child seat', tripDetailsUpdatedAt: NOW }));
  await allow('customer edits the trip with a pending offer', onBooking(negotiating('driver', 1500), {}, (p, id) => commit(CUST, update(p, { destination: 'Panhala', destinationArea: 'Panhala', distanceKm: 20, tripDetailsUpdatedAt: NOW, currentOffer: offer(id, 'driver', 1500, 'superseded'), negotiationHistory: [offer(id, 'driver', 1500, 'superseded')] }))));
  await allow('customer proposes a fare', proposeWith(CUST, 'customer'));
  await allow('driver counters', onBooking(negotiating('customer', 1500), {}, (p, id) => commit(DRV, propose(p, id, 'driver'))));
  await allow('driver declines an offer', onBooking(negotiating('customer', 1500), {}, (p, id) => commit(DRV, update(p, { currentOffer: offer(id, 'customer', 1500, 'rejected'), negotiationHistory: [] }))));
  await allow('fare message during negotiation', onBooking(negotiating('customer', 1500), {}, (p, id) => commit(CUST, set(`${p}/messages/o`, message(id, CUST, 'customer', { type: 'price_offer', offerAmount: 1500 })))));
  await allow('customer accepts the driver\'s offer', acceptAs(CUST, 'driver'));
  await allow('driver accepts the customer\'s offer', acceptAs(DRV, 'customer'));
  await allow('driver accepts at the standard fare', tamper(newBooking, {}, DRV, acceptUpdate()));
  await allow('driver accepts a waived booking', tamper(newBooking, { platformFeeWaived: true, loyaltyWaiverReason: 'fifth_trip_milestone' }, DRV, acceptUpdate({ platformFeeAmount: 0, confirmationDepositAmount: 200 })));
  await allow('driver accepts a 150 rupee fare', tamper(newBooking, { indicativePrice: 150, estimatedRate: 150 }, DRV, acceptUpdate({ agreedPrice: 150, driverSettlementAmount: 150, confirmationDepositAmount: 160, collectFromCustomerAmount: 0 })));
  await allow('driver accepts and supersedes an offer', onBooking(negotiating('customer', 1500), {}, (p, id) => commit(DRV, update(p, acceptUpdate({ currentOffer: offer(id, 'customer', 1500, 'superseded'), negotiationHistory: [] })))));
  await allow('verified driver accepts a Car Drop', tamper(newBooking, { bookingMode: 'car_drop' }, DRV, acceptUpdate()));
  await allow('driver rejects a request', tamper(newBooking, {}, DRV, { status: 'rejected' }));
  await allow('customer pays the deposit', tamper(awaiting, {}, CUST, payUpdate()));
  const payWithCredit = (spend) => onBooking(awaiting, { carriedOverFromBookingId: 'bCancelled' }, (p, id) => commit(CUST,
    update(p, payUpdate({ paymentMode: 'replacement_credit_carryover', paymentId: 'credit_bCancelled', carriedOverFromBookingId: 'bCancelled' })),
    ...(spend ? [update('bookings/bCancelled', { creditCarryoverEligible: false, creditUsedByBookingId: id, updatedAt: NOW })] : [])));
  await deny('customer pays with credit but keeps it', payWithCredit(false));
  await deny('customer raises the refund while using credit', commit(CUST, update('bookings/bCancelled', { creditCarryoverEligible: false, creditUsedByBookingId: 'x', refundAmount: 9999 })));
  await allow('customer pays with real carry-over credit', payWithCredit(true));
  await deny('customer pays with the same credit again', payWithCredit(true));
  await deny('customer makes the used credit valid again', commit(CUST, update('bookings/bCancelled', { creditCarryoverEligible: true, updatedAt: NOW })));
  await seed({ 'bookings/bCancelled': accepted('bCancelled', { ...cancelByDriver(), refundAmount: 209 }) });
  await deny('customer pays with a credit one rupee short', payWithCredit(true));
  await allow('driver arrives with selfie and handover', tamper(accepted, {}, DRV, startUpdate()));
  await allow('customer confirms the start', tamper(arrived, {}, CUST, startConfirm));
  await allow('old Car Drop booking gets its OTP at the start', tamper(arrived, { bookingMode: 'car_drop' }, CUST, { ...startConfirm, dropoffOtp: '4821' }));
  await deny('start confirmation adds a malformed OTP', tamper(arrived, { bookingMode: 'car_drop' }, CUST, { ...startConfirm, dropoffOtp: 'any' }));
  await deny('start confirmation replaces the OTP', tamper(arrived, { bookingMode: 'car_drop', dropoffOtp: '1111' }, CUST, { ...startConfirm, dropoffOtp: '4821' }));
  await deny('start confirmation adds an OTP to another trip type', tamper(arrived, {}, CUST, { ...startConfirm, dropoffOtp: '4821' }));
  await allow('customer halts the start', tamper(arrived, {}, CUST, { startConfirmation: { status: 'safety_concern' }, safetyConcernReported: true, safetyConcernDetails: 'x', safetyReportedAt: NOW, updatedAt: NOW }));
  await allow('driver checks in safely', tamper(inProgress, {}, DRV, { driverSafeArrivalCheckIn: { checkedInAt: NOW, checkedInBy: DRV }, updatedAt: NOW }));
  await allow('driver requests completion', tamper(inProgress, {}, DRV, completionRequest));
  await allow('customer confirms completion', tamper(ending, {}, CUST, completionConfirm()));
  await allow('customer completes a legacy 190 + 10 trip', tamper(ending, { driverSettlementAmount: 190, confirmationDepositAmount: 200 }, CUST, completionConfirm({ driverCompensationAmount: 190 })));
  await allow('customer completes an old trip that has no deposit', onBooking((id) => {
    const b = ending(id);
    for (const k of ['confirmationDepositAmount', 'platformFeeAmount', 'driverSettlementAmount', 'escrowStatus']) delete b[k];
    return b;
  }, {}, (p) => { const u = completionConfirm(); delete u.escrowStatus; delete u.driverCompensationAmount; return commit(CUST, update(p, u)); }));
  await allow('customer cancels free', tamper(accepted, {}, CUST, cancelByCustomer()));
  await allow('customer cancels a legacy booking for the full 200', tamper(accepted, { driverSettlementAmount: 190, confirmationDepositAmount: 200 }, CUST, cancelByCustomer()));
  await allow('customer cancels late', tamper(accepted, {}, CUST, cancelByCustomer({ escrowStatus: 'forfeited_to_driver', refundAmount: 0, driverCompensationAmount: 200, cancellationPolicyOutcome: 'late_cancel_forfeited' })));
  await allow('customer cancels a request', tamper(newBooking, {}, CUST, { status: 'cancelled_by_customer' }));
  await allow('customer cancels before paying', tamper(awaiting, {}, CUST, cancelByCustomer({ escrowStatus: 'not_required', refundAmount: 0, cancellationPolicyOutcome: 'no_payment_made' })));
  await allow('driver cancels with a full refund', tamper(accepted, {}, DRV, cancelByDriver()));
  await allow('driver cancels a legacy booking', tamper(accepted, { driverSettlementAmount: 190, confirmationDepositAmount: 200 }, DRV, cancelByDriver({ refundAmount: 200 })));
  await allow('driver cancels before payment', tamper(awaiting, {}, DRV, { status: 'cancelled_by_driver', escrowStatus: 'not_required', refundAmount: 0, driverCompensationAmount: 0, cancellationPolicyOutcome: 'no_payment_made', updatedAt: NOW }));
  await allow('driver cancels during the trip', tamper(inProgress, {}, DRV, cancelByDriver()));
  await allow('customer asks to end early', tamper(inProgress, {}, CUST, { midTripCancelRequest: endEarly, updatedAt: NOW }));
  await allow('driver agrees to end early', tamper(inProgress, { midTripCancelRequest: endEarly }, DRV, endEarlyConfirm()));
  await allow('customer escalates for safety', tamper(inProgress, {}, CUST, { status: 'cancelled_by_customer', cancellationReason: 'Driver was dangerous', safetyEscalation: true, cancellationPenaltyFrozen: true, escrowStatus: 'held_under_dispute', refundAmount: 0, driverCompensationAmount: 0, cancellationPolicyOutcome: 'mid_trip_safety_dispute', updatedAt: NOW }));
  await allow('customer requests an extension', tamper(accepted, {}, CUST, { pendingExtension: extension(), updatedAt: NOW }));
  await allow('customer withdraws an extension', tamper(accepted, { pendingExtension: extension() }, CUST, { pendingExtension: null, updatedAt: NOW }));
  await allow('driver approves an extension', tamper(accepted, { pendingExtension: extension() }, DRV, extensionApproval()));
  await allow('driver approves an extension during the trip', tamper(ending, { pendingExtension: extension() }, DRV, extensionApproval({ status: 'in_progress', completionConfirmation: null })));
  await allow('driver declines an extension', tamper(accepted, { pendingExtension: extension() }, DRV, { pendingExtension: extension({ status: 'declined', respondedAt: NOW }), updatedAt: NOW }));
  await allow('admin resolves a disputed deposit', tamper(inProgress, { status: 'cancelled_by_customer', escrowStatus: 'held_under_dispute' }, ADMIN, { escrowStatus: 'released_to_driver', refundAmount: 0, driverCompensationAmount: 200, updatedAt: NOW }));
  await allow('rejected owner resubmits', (async () => {
    await seed({ 'customer_verifications/custRej': custVerification('custRej', 'rejected') });
    return commit('custRej', set('customer_verifications/custRej', custVerification('custRej')));
  })());
}

(async () => {
  await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await seedWorld();
  await unauthenticated();
  await privilegeEscalation();
  await idor();
  await financial();
  const sum = (k) => Object.values(tally).reduce((n, t) => n + t[k], 0);
  console.table({ ...tally, TOTAL: { allow: sum('allow'), deny: sum('deny'), failed: sum('failed') } });
  failures.forEach((f) => console.error(`FAIL ${f}`));
  const total = sum('allow') + sum('deny');
  console.log(`${total - failures.length}/${total} checks passed`);
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
