/* eslint-env node, es2020 */
/**
 * End-to-end workflow suite. Runs only against the local Firestore emulator.
 *
 *   firebase emulators:exec --only firestore --project demo-sparedriver \
 *     "node scripts/test_firestore_e2e_emulator.js"
 *
 * It loads the app's real services from src/ and runs whole multi-user journeys through the Firebase
 * web SDK, so every write is checked by firestore.rules exactly as the app sends it. Services often
 * catch a refused write and only log it, so each refusal is recorded here and fails the run unless a
 * step expects it. No request can leave this machine.
 */
const { AsyncLocalStorage } = require('async_hooks');
const fs = require('fs');
const Module = require('module');
const path = require('path');
const ts = require('typescript');

const HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-sparedriver';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(HOST) || !PROJECT.startsWith('demo-')) {
  console.error('Refusing to run: this suite needs a local emulator and a demo- project id.');
  process.exit(2);
}
const { initializeApp } = require('firebase/app');
const web = require('firebase/firestore');
web.setLogLevel('silent');

// --- Simulated clock: only app code sees it, so trips can start tomorrow and last five hours ------

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const RealDate = Date;
/** 10 Jan 2027, 09:30 IST. */
let clockOffset = RealDate.parse('2027-01-10T04:00:00.000Z') - RealDate.now();
class SimDate extends RealDate {
  constructor(...args) {
    if (args.length) super(...args);
    else super(RealDate.now() + clockOffset);
  }
  static now() {
    return RealDate.now() + clockOffset;
  }
}
const advance = (ms) => { clockOffset += ms; };
const isoDay = (days = 0) => new SimDate(SimDate.now() + 5.5 * HOUR + days * DAY).toISOString().slice(0, 10);

// --- Signed-in user, tracked per async call chain, so late side effects keep the right identity ----

const session = new AsyncLocalStorage();
const BYPASS = 'rules bypass, for seeding and inspection only';
const databases = new Map();
const dbFor = (uid) => {
  if (!databases.has(uid)) {
    const db = web.getFirestore(initializeApp({ projectId: PROJECT, apiKey: 'demo' }, uid));
    const [host, port] = HOST.split(':');
    web.connectFirestoreEmulator(db, host, Number(port), { mockUserToken: uid === BYPASS ? 'owner' : { user_id: uid } });
    databases.set(uid, db);
  }
  return databases.get(uid);
};
const as = (uid, task) => session.run({ uid }, task);

const refusals = [];
const isDenied = (e) => e?.code === 'permission-denied';
const watch = (op, call) => async (...args) => {
  try {
    return await call(...args);
  } catch (e) {
    const store = session.getStore();
    if (isDenied(e) && !store?.expectDenied) refusals.push(`${store?.uid} ${op}: ${String(e.message).slice(0, 220)}`);
    throw e;
  }
};
const sdk = { ...web, getFirestore: () => dbFor(session.getStore().uid) };
for (const op of ['getDoc', 'getDocs', 'getCountFromServer', 'setDoc', 'addDoc', 'updateDoc', 'deleteDoc', 'runTransaction']) {
  sdk[op] = watch(op, web[op]);
}
sdk.writeBatch = (db) => {
  const batch = web.writeBatch(db);
  batch.commit = watch('batch.commit', batch.commit.bind(batch));
  return batch;
};
const auth = {
  get currentUser() {
    const uid = session.getStore()?.uid;
    return uid ? { uid, email: `${uid}@example.test`, displayName: names[uid] ?? uid, getIdToken: async () => 'none', delete: async () => {} } : null;
  },
};

// --- Loader: compiles src/ on demand and swaps the native modules ---------------------------------

const cache = new Map();
const inert = new Proxy(function stub() {}, { get: (_t, key) => (key === '__esModule' ? true : inert), apply: () => undefined });
const STUBS = {
  '@react-native-firebase/firestore': sdk,
  '@react-native-firebase/auth': {
    getAuth: () => auth,
    createUserWithEmailAndPassword: async () => ({ user: auth.currentUser }),
    signOut: async () => {},
  },
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => cache.get(k) ?? null,
      setItem: async (k, v) => { cache.set(k, v); },
      removeItem: async (k) => { cache.delete(k); },
    },
  },
};
const load = Module._load;
Module._load = function patched(request, parent, isMain) {
  if (STUBS[request]) return STUBS[request];
  if (/^(react-native$|expo-|@react-native-google-signin)/.test(request)) return inert;
  return load.call(this, request, parent, isMain);
};
const quiet = { ...console, log() {}, warn() {}, error() {} };
globalThis.__e2e = {
  Date: SimDate,
  console: quiet,
  // The Cloud Function is not deployed in production either; the app then accepts on the client.
  fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
};
Module._extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  module._compile(`const { Date, console, fetch } = globalThis.__e2e; ${outputText}`, filename);
};
const app = (file) => require(path.join(__dirname, '..', 'src', `${file}.ts`));

const { AuthService } = app('services/authService');
const { AdminService } = app('services/adminService');
const { BookingService } = app('services/bookingService');
const { ChatService } = app('services/chatService');
const { CustomerService } = app('services/customerService');
const { CustomerRetentionService } = app('services/customerRetentionService');
const { CustomerVerificationService } = app('services/customerVerificationService');
const { DriverService } = app('services/driverService');
const { NotificationService } = app('services/notificationService');
const { OutstationGateService } = app('services/outstationGateService');
const { PreferredDriversService } = app('services/preferredDriversService');
const { ReferenceService } = app('services/referenceService');
const { ReviewService } = app('services/reviewService');
const { TravelCompanyService } = app('services/travelCompanyService');
const { TripCreditService } = app('services/tripCreditService');
const { TwoWayReviewService } = app('services/twoWayReviewService');
const { UserPrivateService } = app('services/userPrivateService');
const TrustedContacts = app('utils/safetyShareUtils');
const LiveTracking = app('utils/liveTrackingUtils');
const { buildEmergencyContactWhatsAppUrl } = app('utils/safetySuiteUtils');
const { buildPriorityBackupSearchParams } = app('utils/retentionAndLoyaltyUtils');
const { buildCustomerConsentFields } = app('utils/legalTermsContent');
const { computeMonthlySettlementLedger, getISTMonthKey } = app('utils/travelCompanyUtils');
const { formatIsoToDisplay } = app('utils/scheduleUtils');
const { manualLocation } = app('utils/locationUtils');

// --- Checks ---------------------------------------------------------------------------------------

const tally = {};
const failures = [];
let area = '';
const section = (name) => { area = name; tally[name] = { allowed: 0, denied: 0, verified: 0, failed: 0 }; };
const record = (kind, label, problem) => {
  tally[area][kind] += 1;
  if (!problem) return;
  tally[area].failed += 1;
  failures.push(`[${area}] ${label}: ${problem}`);
};
/** A legitimate step: it must succeed. Later steps rely on it, so a failure stops the journey. */
const ok = async (label, uid, task) => {
  try {
    const value = await as(uid, task);
    record('allowed', label);
    return value;
  } catch (e) {
    record('allowed', label, `expected success, got ${e.code ?? ''} ${e.message}`);
    throw new Error(`Journey stopped at "${label}"`);
  }
};
/** A raw client write or read that firestore.rules itself must refuse. */
const denied = async (label, uid, task) => {
  try {
    await session.run({ uid, expectDenied: true }, task);
    record('denied', label, 'expected a rules refusal, but it was allowed');
  } catch (e) {
    const byRules = isDenied(e) && !/maximum of 1000 expressions/i.test(e.message);
    record('denied', label, byRules ? null : `expected a rules refusal, got ${e.code} ${e.message}`);
  }
};
/** A step the service itself must stop with this error code. */
const refused = async (label, uid, code, task) => {
  try {
    await as(uid, task);
    record('denied', label, `expected ${code}, but it succeeded`);
  } catch (e) {
    record('denied', label, e.code === code ? null : `expected ${code}, got ${e.code} ${e.message}`);
  }
};
const same = (label, actual, expected) => {
  const [a, b] = [JSON.stringify(actual), JSON.stringify(expected)];
  record('verified', label, a === b ? null : `expected ${b}, got ${a}`);
};

const ref = (p) => sdk.doc(sdk.getFirestore(), p);
const read = async (p) => (await sdk.getDoc(ref(p))).data();
const patch = (p, data) => sdk.updateDoc(ref(p), data);
const put = (p, data) => sdk.setDoc(ref(p), data);
/** Current server state, whoever may read it. */
const peek = (p) => as(BYPASS, () => read(p));
const pick = (o, ...keys) => Object.fromEntries(keys.map((k) => [k, o?.[k]]));

// --- People and trips -----------------------------------------------------------------------------

const ADMIN = 'admin';
const ASHA = 'asha';
const BILAL = 'bilal';
const CHITRA = 'chitra';
const STRANGER = 'stranger';
const RAVI = 'ravi';
const SUNIL = 'sunil';
const VIJAY = 'vijay';
const AGENCY = 'agency';
const names = { [ASHA]: 'Asha Patil', [BILAL]: 'Bilal Shaikh', [CHITRA]: 'Chitra Rao', [RAVI]: 'Ravi Jadhav', [SUNIL]: 'Sunil More', [VIJAY]: 'Vijay Kale' };
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(4000)}`;
let phones = 9800000000;

const signUp = (uid, role) => {
  phones += 1;
  const data = { fullName: names[uid] ?? uid, phone: String(phones), phoneVerified: true, email: `${uid}@example.test`, password: 'x' };
  return role === 'driver' ? AuthService.registerDriver(data) : AuthService.registerCustomer(data);
};

/** The same fields and options that BookingReview sends. */
const requestTrip = (customerId, driverId, startsIn, { days = 1, ...extra } = {}) => {
  const [start, end] = [isoDay(startsIn), isoDay(startsIn + days - 1)];
  return BookingService.createBookingRequest(
    {
      customerId, customerName: names[customerId], driverId,
      date: formatIsoToDisplay(start), startDate: formatIsoToDisplay(start), endDate: formatIsoToDisplay(end),
      isMultiDay: days > 1, daysCount: days, durationHours: 8 * days, startTime: '09:00 AM',
      tripType: 'local', tripDirection: 'round_trip', vehicleType: 'sedan', transmission: 'manual',
      carModel: 'Honda City', carRegistrationNumber: 'MH 09 AB 1234', foodArrangement: 'provided_by_customer',
      destination: 'Local', bookingMode: 'self', serviceType: 'local_daily',
      ...buildCustomerConsentFields(new SimDate()), ...extra,
    },
    {
      requestId: BookingService.newRequestId(),
      trip: { pickup: manualLocation('Rajarampuri', '12 Rajarampuri 5th Lane'), stops: [], destination: manualLocation('Shahupuri') },
    },
  );
};
const accept = (id) => BookingService.acceptBookingViaServer(id);
const pay = (id) => BookingService.confirmBookingDepositPayment(id, { paymentMode: 'razorpay_test_demo', paymentId: `pay_${id}` });
const payWithCredit = (id, from) =>
  BookingService.confirmBookingDepositPayment(id, { paymentMode: 'replacement_credit_carryover', paymentId: `credit_${from}`, carriedOverFromBookingId: from });
const handover = (extra = {}) => ({
  startOdometerKm: '41000', dashboardFuelPhotoUri: PHOTO, driverStartSelfieUri: PHOTO, selfieCapturedAt: new SimDate().toISOString(),
  conditionStatus: 'pre_existing_marks', preExistingMarksNote: 'Scratch on the left door', preExistingMarksPhotoUri: PHOTO,
  essentialsCheck: { rcInsurancePucPresent: true, fastagActive: true, spareWheelAndJackPresent: false }, ...extra,
});
const finish = (id, extra = {}) =>
  BookingService.requestTripCompletion(id, {
    odometerReading: 41080,
    postTripHandover: { endOdometerKm: 41080, odometerPhotoUri: PHOTO, exteriorPhotoUris: [PHOTO, PHOTO], driverNote: 'Parked in the porch', ...extra },
  });

/** Accept, pay and, when asked, drive the whole trip. The clock ends after the trip. */
const book = async (customer, driver, startsIn, extra) => {
  const { id } = await as(customer, () => requestTrip(customer, driver, startsIn, extra));
  await as(driver, () => accept(id));
  return id;
};
const start = async (id, customer, driver) => {
  await as(driver, () => BookingService.requestTripStart(id, handover()));
  await as(customer, () => BookingService.confirmTripStart(id, undefined, { handoverConfirmed: true }));
};
const drive = async (customer, driver, hours = 5) => {
  const id = await book(customer, driver, 0);
  await as(customer, () => pay(id));
  await start(id, customer, driver);
  advance(hours * HOUR);
  await as(driver, () => finish(id));
  await as(customer, () => BookingService.confirmTripCompletion(id, undefined, { status: 'confirmed_ok' }));
  await as(driver, async () => {
    const own = await sdk.getDocs(sdk.query(sdk.collection(sdk.getFirestore(), 'bookings'), sdk.where('driverId', '==', driver)));
    await TripCreditService.syncOwn(driver, 'driver', own.docs.map((d) => ({ ...d.data(), id: d.id })));
  });
  advance(DAY - hours * HOUR);
  return id;
};

// --- Journeys -------------------------------------------------------------------------------------

async function accounts() {
  section('Accounts and private data');
  await as(BYPASS, () => put(`users/${ADMIN}`, { id: ADMIN, role: 'admin', name: 'Admin', email: 'a@example.test', status: 'active' }));
  for (const uid of [ASHA, BILAL, CHITRA, STRANGER]) await ok(`${uid} registers as a customer`, uid, () => signUp(uid, 'customer'));
  for (const uid of [RAVI, SUNIL, VIJAY]) await ok(`${uid} registers as a driver`, uid, () => signUp(uid, 'driver'));

  const car = { id: 'car1', carModel: 'Honda City', registrationNumber: 'MH 09 AB 1234', fuelType: 'petrol', transmission: 'manual', vehicleType: 'sedan', isDefault: true };
  await ok('customer saves My Garage', ASHA, () => UserPrivateService.savePrivateGarage(ASHA, { savedCars: [car], defaultPickupArea: 'Rajarampuri' }));
  await ok('customer saves the emergency contact', ASHA, () => UserPrivateService.saveEmergencyContact(ASHA, { name: 'Meena', phone: '9822011111' }));
  same('garage reads back', (await as(ASHA, () => UserPrivateService.getPrivateGarage(ASHA))).savedCars, [car]);
  await denied('stranger reads the garage', STRANGER, () => read(`users/${ASHA}/private/garage`));
  await denied('stranger reads the emergency contact', STRANGER, () => read(`users/${ASHA}/private/safety`));

  // Trusted contacts, including the old public copy of accounts made before the private document.
  const old = { id: 'tc1', name: 'Kiran', phone: '919822022222', relation: 'spouse' };
  await as(BYPASS, () => patch(`users/${ASHA}`, { trustedContacts: [old] }));
  same('old public contacts are loaded', await ok('owner loads trusted contacts', ASHA, () => TrustedContacts.loadTrustedContacts(ASHA)), [old]);
  same('old public copy is gone', 'trustedContacts' in (await peek(`users/${ASHA}`)), false);
  same('private copy holds the contacts', (await peek(`users/${ASHA}/private/trusted_contacts`)).contacts, [old]);
  const added = TrustedContacts.addTrustedContact([old], { name: 'Dev', phone: '98220 33333', relation: 'friend' });
  same('contacts sync to the server', (await ok('owner saves trusted contacts', ASHA, () => TrustedContacts.saveTrustedContacts(ASHA, added.contacts))).synced, true);
  cache.clear();
  same('a second phone sees both contacts', (await as(ASHA, () => TrustedContacts.loadTrustedContacts(ASHA))).map((c) => c.phone), ['919822022222', '919822033333']);
  await ok('driver saves trusted contacts too', RAVI, () => TrustedContacts.saveTrustedContacts(RAVI, [old]));
  await denied('stranger reads trusted contacts', STRANGER, () => read(`users/${ASHA}/private/trusted_contacts`));
  await denied('stranger overwrites trusted contacts', STRANGER, () => put(`users/${ASHA}/private/trusted_contacts`, { contacts: [] }));
  await denied('owner puts contacts back in the public profile', ASHA, () => patch(`users/${ASHA}`, { trustedContacts: [old] }));

  // A changed number, exactly as the two profile screens save it after the OTP.
  await ok('customer changes their phone number', ASHA, () => CustomerService.updateVerifiedPhone(ASHA, names[ASHA], '9833300001'));
  await ok('driver changes their phone number', RAVI, () => DriverService.updateVerifiedPhone(RAVI, { name: names[RAVI] }, '9833300002'));
  same('customer profile holds the new number', pick(await peek(`users/${ASHA}`), 'phone', 'phoneVerified'), { phone: '+919833300001', phoneVerified: true });
  same('driver profile holds the new number', pick(await peek(`users/${RAVI}`), 'phone', 'phoneVerified'), { phone: '+919833300002', phoneVerified: true });
  same('both new numbers are reserved for their role', [(await peek('phone_registry/9833300001'))?.role, (await peek('phone_registry/9833300002'))?.role], ['customer', 'driver']);
  await denied('stranger changes the customer phone number', STRANGER, () => patch(`users/${ASHA}`, { phone: '+919833300003', phoneVerified: true }));
  await denied('stranger changes the driver phone number', STRANGER, () => patch(`users/${RAVI}`, { phone: '+919833300003', phoneVerified: true }));
  await denied('stranger takes over a reserved number', STRANGER, () => put('phone_registry/9833300001', { role: 'driver', createdAt: new SimDate().toISOString() }));
  await denied('stranger frees a reserved number', STRANGER, () => sdk.deleteDoc(ref('phone_registry/9833300002')));
}

async function driverVerification() {
  section('Driver verification');
  const submission = (uid) => ({
    photoUrl: 'https://example.test/p.jpg', drivingLicenceNumber: 'MH0920110012345', dlExpiryDate: '2035-05-01', dlVehicleClasses: ['LMV'],
    governmentIdType: 'pan', governmentIdNumber: 'ABCDE1234F',
    documents: ['driving_licence_front', 'driving_licence_back', 'government_id_front'].map((docType) => ({
      docType, storagePath: `driverVerification/${uid}/${docType}/1767000000000.jpg`, fileUrl: 'https://example.test/d.jpg', sizeBytes: 90000, contentType: 'image/jpeg',
    })),
  });
  await denied('unverified driver sets a payout UPI ID', RAVI, () => patch(`users/${RAVI}`, { upiId: 'ravi@okaxis' }));
  await ok('driver submits documents', RAVI, () => DriverService.submitVerification(RAVI, submission(RAVI)));
  const profile = await peek(`users/${RAVI}`);
  same('driver is pending', profile.verificationStatus, 'pending');
  same('no ID number is public', [profile.drivingLicenceNumber, profile.governmentIdNumber], [undefined, undefined]);
  await denied('stranger reads the ID numbers', STRANGER, () => read(`users/${RAVI}/private/identity`));
  await denied('stranger lists the documents', STRANGER, () => sdk.getDocs(sdk.collection(sdk.getFirestore(), 'driverVerifications', RAVI, 'documents')));
  await denied('driver approves themself', RAVI, () => patch(`users/${RAVI}`, { verificationStatus: 'verified' }));
  await denied('driver swaps a document during review', RAVI, () => patch(`driverVerifications/${RAVI}/documents/driving_licence_front`, { fileUrl: 'x' }));

  same('admin sees the driver in the queue', (await ok('admin lists pending drivers', ADMIN, () => AdminService.getPendingVerifications())).map((d) => d.id), [RAVI]);
  same('admin sees three documents', (await ok('admin reads the documents', ADMIN, () => AdminService.getDriverVerificationDocuments(RAVI))).length, 3);
  same('admin reads the licence number', (await ok('admin reads the ID numbers', ADMIN, () => UserPrivateService.getIdentityNumbers(RAVI))).drivingLicenceNumber, 'MH0920110012345');
  await ok('admin rejects with a reason', ADMIN, () => AdminService.updateVerificationStatus(RAVI, 'rejected', 'Licence photo is blurred'));
  await ok('driver submits again', RAVI, () => DriverService.submitVerification(RAVI, submission(RAVI)));
  await ok('admin approves', ADMIN, () => AdminService.updateVerificationStatus(RAVI, 'verified'));
  await ok('verified driver saves a payout UPI ID', RAVI, () => DriverService.updateProfile(RAVI, { upiId: 'ravi@okaxis' }));
  await ok('driver saves a profile with no service area', RAVI, () => DriverService.updateProfile(RAVI, { about: 'Careful', serviceArea: undefined, baseLocation: undefined }));
  await ok('driver sets a rate card', RAVI, () => DriverService.updateDriverRateCard(RAVI, { local: 900, multiDay: 950, outstation: 1100 }));
  same('customer sees the verified driver with UPI', pick(await as(ASHA, () => DriverService.getDriverById(RAVI)), 'verificationStatus', 'upiId'), { verificationStatus: 'verified', upiId: 'ravi@okaxis' });
  for (const uid of [SUNIL, VIJAY]) {
    await ok(`${uid} submits documents`, uid, () => DriverService.submitVerification(uid, submission(uid)));
    await ok(`admin approves ${uid}`, ADMIN, () => AdminService.updateVerificationStatus(uid, 'verified'));
  }
}

async function happyPath() {
  section('Booking, chat lock and full trip');
  const { id } = await ok('customer sends a request', ASHA, () => requestTrip(ASHA, RAVI, 1, { days: 2, foodArrangement: 'allowance' }));
  const p = `bookings/${id}`;
  same('exact address is private', (await as(ASHA, () => BookingService.getPrivateTripDetails(id)))?.pickup.address, '12 Rajarampuri 5th Lane');
  await denied('driver reads the exact address before paying', RAVI, () => read(`${p}/private/trip`));
  await denied('stranger reads the booking', STRANGER, () => read(p));
  await ok('customer edits the open request', ASHA, () => BookingService.updateTripDetails(id, { destination: manualLocation('Panhala'), additionalRequirements: 'Child seat' }));

  await ok('driver proposes a fare', RAVI, () => ChatService.proposePrice({ bookingId: id, amount: 2200, proposedBy: 'driver', proposedByName: 'Ravi' }));
  await ok('customer counters', ASHA, () => ChatService.respondToOffer({ bookingId: id, response: 'counter', counterAmount: 2000, responderRole: 'customer', responderName: 'Asha' }));
  await denied('customer accepts their own offer', ASHA, () => patch(p, { status: 'awaiting_confirmation_payment', agreedPrice: 1 }));
  await ok('driver declines the counter-offer', RAVI, () => ChatService.respondToOffer({ bookingId: id, response: 'reject', responderRole: 'driver', responderName: 'Ravi' }));
  await ok('customer proposes again', ASHA, () => ChatService.proposePrice({ bookingId: id, amount: 2100, proposedBy: 'customer', proposedByName: 'Asha', note: 'Two easy days' }));
  await ok('driver accepts the offer', RAVI, () => ChatService.respondToOffer({ bookingId: id, response: 'accept', responderRole: 'driver', responderName: 'Ravi' }));
  // 2,100 wage + 2 days of 500 food allowance; the advance and fee do not depend on the fare.
  const terms = { agreedPrice: 3100, driverSettlementAmount: 200, platformFeeAmount: 10, confirmationDepositAmount: 210, collectFromCustomerAmount: 2900 };
  same('accepted terms', pick(await peek(p), ...Object.keys(terms)), terms);

  const offer = (type) => () => put(`${p}/messages/late_${type}`, {
    id: 'x', bookingId: id, senderId: ASHA, senderRole: 'customer', senderName: 'Asha', text: '1500?', createdAt: 'now', type, offerAmount: 1500,
  });
  await refused('service blocks a late offer', ASHA, 'negotiation_locked_after_accept', () => ChatService.proposePrice({ bookingId: id, amount: 1500, proposedBy: 'customer', proposedByName: 'Asha' }));
  await denied('rules block a late offer message', ASHA, offer('price_offer'));
  await denied('rules block a fare hidden in a chat message', ASHA, offer('chat'));
  await denied('rules block a late offer on the booking', ASHA, () => patch(p, { status: 'negotiating', currentOffer: { bookingId: id, amount: 1, proposedBy: 'customer', status: 'pending' } }));
  await ok('customer sends a logistics message', ASHA, () => ChatService.sendMessage({ bookingId: id, text: 'Car is at gate 2', senderRole: 'customer', senderName: 'Asha' }));

  await denied('driver marks the deposit as paid', RAVI, () => patch(p, { status: 'accepted', escrowStatus: 'held', paymentMode: 'razorpay_test_demo', paymentId: 'x', paidAt: 'x' }));
  await ok('customer pays the deposit', ASHA, () => pay(id));
  same('deposit is held', pick(await peek(p), 'status', 'escrowStatus'), { status: 'accepted', escrowStatus: 'held' });
  same('schedule is locked once', (await as(BYPASS, () => sdk.getDocs(sdk.query(sdk.collection(sdk.getFirestore(), 'blocks'), sdk.where('bookingId', '==', id))))).size, 1);
  same('driver now sees the exact address', (await as(RAVI, () => BookingService.getPrivateTripDetails(id)))?.pickup.address, '12 Rajarampuri 5th Lane');
  await refused('second customer cannot take the same dates', BILAL, 'schedule_conflict', () => requestTrip(BILAL, RAVI, 1));

  await refused('trip cannot start a day early', RAVI, 'trip_start_date_locked', () => BookingService.requestTripStart(id, handover()));
  advance(DAY);
  await ok('driver submits selfie and handover', RAVI, () => BookingService.requestTripStart(id, handover()));
  await denied('driver replaces the handover', RAVI, () => patch(p, { 'preTripHandover.startOdometerKm': 1 }));
  await denied('driver replaces the selfie', RAVI, () => patch(p, { driverStartSelfie: { photoUri: PHOTO, capturedAt: 'x', capturedBy: RAVI } }));
  await denied('driver starts the trip alone', RAVI, () => patch(p, { status: 'in_progress' }));
  await ok('customer confirms the handover and start', ASHA, () => BookingService.confirmTripStart(id, undefined, { handoverConfirmed: true }));

  const share = await ok('customer starts a live share', ASHA, () => LiveTracking.createLiveShareSession({
    ownerName: names[ASHA], ownerRole: 'customer', counterpartyName: names[RAVI], bookingId: id, pickupLabel: 'Rajarampuri', destinationLabel: 'Panhala', coords: { lat: 16.7, lng: 74.2 },
  }));
  same('live location updates', await as(ASHA, () => LiveTracking.updateLiveShareLocation(share.token, { lat: 16.71, lng: 74.21 })), true);
  const contact = await as(ASHA, () => UserPrivateService.getEmergencyContact(ASHA));
  const trip = await peek(p);
  const link = decodeURIComponent(buildEmergencyContactWhatsAppUrl({
    emergencyContact: contact, driverName: names[RAVI], carSummary: trip.carModel, carRegistrationNumber: trip.carRegistrationNumber,
    tripStartedAt: trip.tripStartedAt, liveTrackingUrl: share.url,
  }));
  same('WhatsApp link names contact, driver, car, plate and tracking', [`wa.me/91${contact.phone}`, names[RAVI], 'Honda City', 'MH 09 AB 1234', share.token].map((s) => link.includes(s)), [true, true, true, true, true]);

  await ok('customer asks for one more day', ASHA, () => BookingService.requestTripExtension(id, ASHA, { newEndDate: isoDay(2), note: 'One more stop' }));
  await denied('driver changes the extension price', RAVI, () => patch(p, { pendingExtension: null, agreedPrice: 9000, endDate: isoDay(2), collectFromCustomerAmount: 8800 }));
  await refused('driver cannot end with a pending extension', RAVI, 'extension_pending_block', () => finish(id));
  await ok('driver approves the extension', RAVI, () => BookingService.respondToTripExtension(id, RAVI, 'approve'));
  same('extended terms', pick(await peek(p), 'agreedPrice', 'collectFromCustomerAmount', 'daysCount', 'driverSettlementAmount'), { agreedPrice: 4500, collectFromCustomerAmount: 4300, daysCount: 3, driverSettlementAmount: 200 });
  await ok('driver taps Reached Safely', RAVI, () => BookingService.recordDriverSafeArrivalCheckIn(id, RAVI, 'At Panhala'));
  await denied('second check-in', RAVI, () => patch(p, { driverSafeArrivalCheckIn: { checkedInAt: 'x', checkedInBy: RAVI } }));

  advance(2 * DAY);
  await ok('driver submits the end handover', RAVI, () => finish(id));
  await denied('driver completes the trip alone', RAVI, () => patch(p, { status: 'completed' }));
  await denied('customer credits a trip that is not over', ASHA, () => put(`trip_credits/${id}_${ASHA}`, { uid: ASHA, bookingId: id, role: 'customer', countsAsLocal: false, createdAt: 'now' }));
  await ok('customer signs off and completes', ASHA, () => BookingService.confirmTripCompletion(id, undefined, { status: 'confirmed_ok' }));
  const done = await peek(p);
  same('settlement', { ...pick(done, 'status', 'escrowStatus', 'driverCompensationAmount'), balance: done.finalSettlement.balancePayableToDriver }, { status: 'completed', escrowStatus: 'released_to_driver', driverCompensationAmount: 200, balance: 4300 });
  same('schedule is free again', (await as(BYPASS, () => sdk.getDocs(sdk.query(sdk.collection(sdk.getFirestore(), 'blocks'), sdk.where('bookingId', '==', id))))).size, 0);

  await as(ASHA, () => TripCreditService.syncOwn(ASHA, 'customer', [{ ...done, id }]));
  await as(RAVI, () => TripCreditService.syncOwn(RAVI, 'driver', [{ ...done, id }]));
  same('both parties earn a trip credit', [!!(await peek(`trip_credits/${id}_${ASHA}`)), (await peek(`trip_credits/${id}_${RAVI}`))?.countsAsLocal], [true, true]);
  await denied('stranger claims a credit for the trip', STRANGER, () => put(`trip_credits/${id}_${STRANGER}`, { uid: STRANGER, bookingId: id, role: 'customer', countsAsLocal: false, createdAt: 'now' }));

  await ok('customer reviews the driver', ASHA, () => ReviewService.submitReview(id, 5, 'Excellent', true, { skillTags: [], etiquetteFlags: [] }));
  same('review is hidden inside the blind window', (await as(BILAL, () => ReviewService.getDriverReviews(RAVI))).length, 0);
  await ok('driver reviews the customer', RAVI, () => TwoWayReviewService.submitDriverCustomerReview({ bookingId: id, rating: 5, positiveTags: ['paid_on_time'], privateAdminNote: 'Polite family' }));
  same('both reviews are revealed', (await as(BILAL, () => ReviewService.getDriverReviews(RAVI))).length, 1);
  same('stored rating follows the review', pick(await peek(`users/${RAVI}`), 'rating', 'reviewCount'), { rating: 5, reviewCount: 1 });
  await denied('customer reviews twice', ASHA, () => put(`reviews/${id}_${ASHA}`, { bookingId: id, reviewerUid: ASHA, revieweeUid: RAVI, rating: 1 }));
  await denied('customer reads the private admin note', ASHA, () => read(`customer_review_notes/${id}`));
  return id;
}

async function references(tripId) {
  section('Customer references');
  const input = { driverId: RAVI, customerId: ASHA, customerName: names[ASHA], bookingId: tripId, rating: 5, quote: 'Very safe driver', tripDate: '2027-01-11', consentGiven: true };
  const saved = await ok('customer agrees to be a reference', ASHA, () => ReferenceService.addReference(input));
  const shown = await ok('another customer reads references', BILAL, () => ReferenceService.getDriverReferences(RAVI));
  same('only the short name is shown', shown.map((r) => r.customerDisplayName), ['Asha P.']);
  const request = await ok('another customer asks for contact', BILAL, () => ReferenceService.requestReferenceContact({ referenceId: saved.id, driverId: RAVI, requesterCustomerId: BILAL, requesterName: names[BILAL] }));
  await ok('driver reads the contact request', RAVI, () => read(`reference_contact_requests/${request.id}`));
  await denied('stranger reads the contact request', STRANGER, () => read(`reference_contact_requests/${request.id}`));
  await denied('stranger invents a reference', STRANGER, () => ReferenceService.addReference({ ...input, customerId: STRANGER }));
  await denied('driver writes their own reference', RAVI, () => ReferenceService.addReference(input));
  await denied('driver raises the rating', RAVI, () => patch(`customer_references/${saved.id}`, { rating: 5, quote: 'Best' }));
  await denied('stranger withdraws the consent', STRANGER, () => patch(`customer_references/${saved.id}`, { consentWithdrawn: true }));
  await ok('customer withdraws the consent', ASHA, () => ReferenceService.withdrawReferenceConsent(saved.id, ASHA));
  same('withdrawn reference is hidden', (await as(BILAL, () => ReferenceService.getDriverReferences(RAVI))).length, 0);
}

async function carryOverCredit() {
  section('Cancellation and carry-over credit');
  const first = await book(BILAL, RAVI, 5);
  await ok('customer pays the first booking', BILAL, () => pay(first));
  await ok('driver cancels', RAVI, () => BookingService.updateStatus(first, 'cancelled_by_driver'));
  same('whole deposit becomes credit', pick(await peek(`bookings/${first}`), 'refundAmount', 'driverCompensationAmount', 'creditCarryoverEligible'), { refundAmount: 210, driverCompensationAmount: 0, creditCarryoverEligible: true });

  const cancelled = await as(BILAL, () => BookingService.getBookingById(first));
  const params = await as(BILAL, () => buildPriorityBackupSearchParams(cancelled, null, 2, new SimDate()));
  same('backup search leaves out the driver and links the credit', pick(params, 'excludedDriverIds', 'carriedOverFromBookingId'), { excludedDriverIds: [RAVI], carriedOverFromBookingId: first });
  const found = await ok('backup drivers are found', BILAL, () => DriverService.getAvailableDrivers(params.startDate, params.time, 8, params.endDate));
  same('other verified drivers are offered', found.map((d) => d.id).filter((id) => !params.excludedDriverIds.includes(id)).sort(), [SUNIL, VIJAY]);

  const linked = { isReplacement: true, originalBookingId: first, replacementAttemptCount: 1, carriedOverFromBookingId: first };
  const second = await book(BILAL, SUNIL, 5, linked);
  const rival = await book(BILAL, VIJAY, 7, linked);
  await denied('customer pays with credit but keeps it', BILAL, () => patch(`bookings/${second}`, { status: 'accepted', escrowStatus: 'held', paymentMode: 'replacement_credit_carryover', paymentId: 'x', paidAt: 'x', carriedOverFromBookingId: first }));
  await denied('stranger spends the credit', STRANGER, () => patch(`bookings/${first}`, { creditCarryoverEligible: false, creditUsedByBookingId: 'x' }));

  // Two phones press Pay at the same moment, each for a different booking.
  const race = await Promise.allSettled([second, rival].map((id) => session.run({ uid: BILAL, expectDenied: true }, () => payWithCredit(id, first))));
  same('one credit pays for exactly one booking', race.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
  same('the other payment is told why', race.find((r) => r.status === 'rejected')?.reason?.code, 'credit_unavailable');
  record('allowed', 'customer pays with carry-over credit', race.some((r) => r.status === 'fulfilled') ? null : `${race[0].reason}`);
  const [winner, loser] = race[0].status === 'fulfilled' ? [second, rival] : [rival, second];
  same('booking paid by credit', pick(await peek(`bookings/${winner}`), 'status', 'escrowStatus', 'paymentMode', 'confirmationDepositAmount', 'carriedOverFromBookingId'), { status: 'accepted', escrowStatus: 'held', paymentMode: 'replacement_credit_carryover', confirmationDepositAmount: 210, carriedOverFromBookingId: first });
  same('credit is marked as used', pick(await peek(`bookings/${first}`), 'creditCarryoverEligible', 'creditUsedByBookingId'), { creditCarryoverEligible: false, creditUsedByBookingId: winner });
  await refused('service blocks a second use', BILAL, 'credit_unavailable', () => payWithCredit(loser, first));
  const replay = (db) => {
    const batch = sdk.writeBatch(db);
    batch.update(ref(`bookings/${loser}`), { status: 'accepted', escrowStatus: 'held', paymentMode: 'replacement_credit_carryover', paymentId: 'x', paidAt: 'x', carriedOverFromBookingId: first });
    batch.update(ref(`bookings/${first}`), { creditCarryoverEligible: false, creditUsedByBookingId: loser });
    return batch.commit();
  };
  await denied('rules block a replayed credit', BILAL, () => replay(sdk.getFirestore()));
  await denied('customer makes the credit valid again', BILAL, () => patch(`bookings/${first}`, { creditCarryoverEligible: true }));
  await ok('customer pays the other booking normally', BILAL, () => pay(loser));

  // A 40 rupee deposit must not turn into a 210 rupee one.
  const tiny = await as(BILAL, () => requestTrip(BILAL, RAVI, 9));
  await as(BILAL, () => ChatService.proposePrice({ bookingId: tiny.id, amount: 30, proposedBy: 'customer', proposedByName: 'Bilal' }));
  await as(RAVI, () => ChatService.respondToOffer({ bookingId: tiny.id, response: 'accept', responderRole: 'driver', responderName: 'Ravi' }));
  await ok('customer pays a 40 rupee deposit', BILAL, () => pay(tiny.id));
  await ok('driver cancels the small booking', RAVI, () => BookingService.updateStatus(tiny.id, 'cancelled_by_driver'));
  const full = await book(BILAL, SUNIL, 11, { ...linked, originalBookingId: tiny.id, carriedOverFromBookingId: tiny.id });
  await refused('service blocks a credit smaller than the deposit', BILAL, 'credit_unavailable', () => payWithCredit(full, tiny.id));
  await denied('rules block a credit smaller than the deposit', BILAL, () => {
    const batch = sdk.writeBatch(sdk.getFirestore());
    batch.update(ref(`bookings/${full}`), { status: 'accepted', escrowStatus: 'held', paymentMode: 'replacement_credit_carryover', paymentId: 'x', paidAt: 'x', carriedOverFromBookingId: tiny.id });
    batch.update(ref(`bookings/${tiny.id}`), { creditCarryoverEligible: false, creditUsedByBookingId: full });
    return batch.commit();
  });
  same('small credit is not used up', (await peek(`bookings/${tiny.id}`)).creditCarryoverEligible, true);

  await ok('customer cancels in the free window', BILAL, () => BookingService.updateStatus(loser, 'cancelled_by_customer'));
  const free = await peek(`bookings/${loser}`);
  same('200 comes back and the fee stays', pick(free, 'refundAmount', 'driverCompensationAmount', 'creditCarryoverEligible'), { refundAmount: 200, driverCompensationAmount: 0, creditCarryoverEligible: undefined });
  await denied('refunded customer also claims credit', BILAL, () => patch(`bookings/${loser}`, { creditCarryoverEligible: true }));

  const late = await book(CHITRA, RAVI, 0, { startTime: '03:00 PM' });
  await ok('customer pays for a trip today', CHITRA, () => pay(late));
  advance(20 * 60 * 1000);
  await ok('customer cancels late', CHITRA, () => BookingService.updateStatus(late, 'cancelled_by_customer'));
  same('late cancellation pays the driver', pick(await peek(`bookings/${late}`), 'refundAmount', 'driverCompensationAmount'), { refundAmount: 0, driverCompensationAmount: 200 });
}

async function otherEndings() {
  section('Car drop, early end and safety');
  // A booking from an older app version has no drop-off OTP; the start confirmation adds it.
  const drop = await as(CHITRA, () => requestTrip(CHITRA, VIJAY, 0, {
    bookingMode: 'car_drop',
    carDropDetails: { senderType: 'self', dropoffHandoverType: 'receiver', receiverName: 'Neha', receiverPhone: '9822044444', returnTravelAllowanceNote: 'Bus', documentsAndValuablesConfirmed: true, nonBaileeAcknowledged: true },
  }));
  await ok('verified driver accepts a car drop', VIJAY, () => accept(drop.id));
  await ok('customer pays the car drop', CHITRA, () => pay(drop.id));
  await ok('driver starts the car drop', VIJAY, () => BookingService.requestTripStart(drop.id, handover()));
  await ok('customer confirms and the OTP is created', CHITRA, () => BookingService.confirmTripStart(drop.id, undefined, { handoverConfirmed: true }));
  const { dropoffOtp } = await peek(`bookings/${drop.id}`);
  same('drop-off OTP has four digits', /^\d{4}$/.test(dropoffOtp), true);
  await denied('customer changes the OTP during the trip', CHITRA, () => patch(`bookings/${drop.id}`, { dropoffOtp: '1111' }));
  advance(5 * HOUR);
  await ok('driver ends the car drop with the OTP', VIJAY, () => finish(drop.id, { dropoffOtpEntered: dropoffOtp }));
  await ok('customer reports an issue and completes', CHITRA, () => BookingService.confirmTripCompletion(drop.id, undefined, { status: 'issue_reported', note: 'New scratch' }));
  advance(DAY - 5 * HOUR);

  const early = await book(CHITRA, VIJAY, 0);
  await as(CHITRA, () => pay(early));
  await start(early, CHITRA, VIJAY);
  await ok('customer asks to end early', CHITRA, () => BookingService.requestMidTripCancel(early, 'Plans changed'));
  await ok('driver agrees to end early', VIJAY, () => BookingService.confirmMidTripCancel(early));
  advance(DAY);

  const unsafe = await book(CHITRA, VIJAY, 0);
  await as(CHITRA, () => pay(unsafe));
  await start(unsafe, CHITRA, VIJAY);
  await ok('customer escalates for safety', CHITRA, () => BookingService.escalateAndCancelMidTrip(unsafe, 'Driver was speeding badly'));
  const report = (await as(ADMIN, () => AdminService.getReports())).find((r) => r.bookingId === unsafe);
  same('admin receives the report', report?.safetyEscalation, true);
  await ok('admin refunds the disputed deposit', ADMIN, () => AdminService.resolveDisputeEscrow({ reportId: report.id, bookingId: unsafe, resolution: 'refunded_to_customer', depositAmount: 210, driverSettlementAmount: 200 }));
  advance(DAY);

  const paused = await book(CHITRA, VIJAY, 0);
  await as(CHITRA, () => pay(paused));
  await as(VIJAY, () => BookingService.requestTripStart(paused, handover()));
  await ok('customer pauses the start', CHITRA, () => BookingService.reportSafetyConcern(paused, 'Different person arrived'));
  await ok('customer cancels after the concern', CHITRA, () => BookingService.updateStatus(paused, 'cancelled_by_customer'));
  advance(DAY);
}

async function trustAndLoyalty() {
  section('Outstation gate, trust and loyalty');
  // Ravi already has one local trip with Asha, so four more reach the requirement of five.
  const outstation = { tripType: 'outstation', days: 2, haltAgreement: { mealsArrangement: 'customer_provides', returnType: 'round_trip', overnightStay: 'customer_arranges', lockedAtAcceptance: false } };
  await refused('locked driver cannot be booked for outstation', BILAL, 'outstation_unlock_required', () => requestTrip(BILAL, RAVI, 20, outstation));
  const trips = [];
  for (const customer of [BILAL, CHITRA, ASHA, ASHA]) trips.push([customer, await drive(customer, RAVI)]);
  record('allowed', 'four full local trips');
  for (const [customer, id] of trips) {
    await ok(`${customer} reviews`, customer, () => ReviewService.submitReview(id, 5, 'Good', false));
    await ok(`driver reviews ${customer}`, RAVI, () => TwoWayReviewService.submitDriverCustomerReview({ bookingId: id, rating: 5 }));
  }
  const viewed = await as(BILAL, async () => (await OutstationGateService.withEligibility([await DriverService.getDriverById(RAVI)]))[0]);
  same('driver unlocks on proven trips; repeat votes count once', pick(viewed, 'outstationCleared', 'reviewCount'), { outstationCleared: true, reviewCount: 3 });
  const far = await ok('customer books the unlocked driver for outstation', BILAL, () => requestTrip(BILAL, RAVI, 20, outstation));
  await ok('driver accepts outstation', RAVI, () => accept(far.id));

  await denied('driver fast-tracks themself', SUNIL, () => patch(`users/${SUNIL}`, { outstationFastTrackApproved: true }));
  await ok('admin fast-tracks a veteran', ADMIN, () => OutstationGateService.setFastTrack(SUNIL, true));
  await ok('customer books the veteran for outstation', CHITRA, () => requestTrip(CHITRA, SUNIL, 25, outstation));

  await ok('customer submits an RC photo', ASHA, () => CustomerVerificationService.submit(ASHA, { docType: 'vehicle_rc', photoUri: PHOTO, vehicleNumber: 'mh09ab1234' }));
  await denied('customer gives themself the owner badge', ASHA, () => patch(`users/${ASHA}`, { customerOwnerVerified: true }));
  await denied('stranger reads the RC photo', STRANGER, () => read(`customer_verifications/${ASHA}`));
  await ok('admin approves the owner', ADMIN, () => CustomerVerificationService.review(ASHA, true));
  same('owner badge is on', (await peek(`users/${ASHA}`)).customerOwnerVerified, true);

  await ok('customer saves a trusted driver', ASHA, () => PreferredDriversService.togglePreferredDriver(ASHA, RAVI));
  await drive(ASHA, VIJAY);
  const { loyalty } = await ok('customer opens the loyalty card', ASHA, () => CustomerRetentionService.load(ASHA));
  same('fifth trip is fee-free', pick(loyalty, 'completedTripsCount', 'isNextTripFeeWaived'), { completedTripsCount: 4, isNextTripFeeWaived: true });
  const fifth = await book(ASHA, SUNIL, 3);
  same('fifth trip deposit', pick(await peek(`bookings/${fifth}`), 'platformFeeWaived', 'platformFeeAmount', 'driverSettlementAmount', 'confirmationDepositAmount'), { platformFeeWaived: true, platformFeeAmount: 0, driverSettlementAmount: 200, confirmationDepositAmount: 200 });
  await ok('customer pays 200 for the fifth trip', ASHA, () => pay(fifth));
}

async function travelCompany() {
  section('Travel company');
  const company = { companyName: 'Kolhapur Travels', contactPersonName: 'Asif', cityArea: 'Kolhapur', fleetSize: 2, docType: 'gst_certificate', docPhotoUri: PHOTO };
  await ok('company registers with a business document', AGENCY, () => AuthService.registerTravelCompany({ fullName: 'Asif', phone: '9811111111', email: 'agency@example.test', password: 'x', company }));
  const car = (n) => ({ carModel: 'Toyota Innova', registrationNumber: `MH 09 CD 000${n}`, vehicleType: 'muv', transmission: 'manual', fuelType: 'diesel' });
  const a = await ok('pending company adds car A', AGENCY, () => TravelCompanyService.addFleetVehicle(AGENCY, car(1)));
  const b = await ok('pending company adds car B', AGENCY, () => TravelCompanyService.addFleetVehicle(AGENCY, car(2)));
  const fleet = (vehicle) => ({ isTravelCompanyBooking: true, companyName: company.companyName, fleetVehicleId: vehicle.id, carModel: vehicle.carModel, carRegistrationNumber: vehicle.registrationNumber, vehicleType: 'suv_muv' });
  const convoy = { title: 'Wedding convoy', driversNeeded: 2, carCount: 2, startDate: isoDay(30), endDate: isoDay(31), pickupArea: 'Kolhapur', dropArea: 'Pune', tripType: 'outstation', notes: '', audience: 'outstation_pool', targetDriverIds: [] };
  const profile = { id: AGENCY, companyName: company.companyName };
  await denied('pending company dispatches', AGENCY, () => requestTrip(AGENCY, RAVI, 30, fleet(a)));
  await denied('pending company posts a broadcast', AGENCY, () => TravelCompanyService.createFleetBroadcast(profile, convoy));
  await denied('stranger lists the fleet', STRANGER, () => TravelCompanyService.listFleetVehicles(AGENCY));
  await denied('company verifies itself', AGENCY, () => patch(`users/${AGENCY}`, { travelCompanyVerified: true }));
  await ok('admin approves the company', ADMIN, () => TravelCompanyService.approveTravelCompanyVerification(AGENCY));

  await ok('company posts a convoy broadcast', AGENCY, () => TravelCompanyService.createFleetBroadcast(profile, convoy));
  const query = (field, value) => sdk.getDocs(sdk.query(sdk.collection(sdk.getFirestore(), 'fleet_broadcasts'), sdk.where(field, '==', value)));
  const open = await ok('driver lists open broadcasts', RAVI, () => query('status', 'open'));
  const { id } = open.docs[0];
  await ok('driver shows interest', RAVI, () => TravelCompanyService.expressInterestInBroadcast(id, RAVI));
  await denied('driver adds someone else', RAVI, () => patch(`fleet_broadcasts/${id}`, { interestedDriverIds: [RAVI, SUNIL] }));
  await denied('customer reads broadcasts', STRANGER, () => query('status', 'open'));
  same('company sees who is interested', (await ok('company reads its broadcast', AGENCY, () => query('companyId', AGENCY))).docs[0].data().interestedDriverIds, [RAVI]);

  const far = { tripType: 'outstation', days: 2 };
  const one = await ok('company dispatches car A with driver 1', AGENCY, () => requestTrip(AGENCY, RAVI, 30, { ...fleet(a), ...far }));
  const two = await ok('company dispatches car B with driver 2 on the same dates', AGENCY, () => requestTrip(AGENCY, SUNIL, 30, { ...fleet(b), ...far }));
  await refused('car A cannot be dispatched twice', AGENCY, 'fleet_vehicle_busy', () => requestTrip(AGENCY, VIJAY, 31, fleet(a)));
  for (const [driver, trip] of [[RAVI, one], [SUNIL, two]]) {
    await ok(`${driver} accepts the fleet trip`, driver, () => accept(trip.id));
    await ok(`company pays for ${driver}`, AGENCY, () => pay(trip.id));
  }
  await ok('company closes the broadcast', AGENCY, () => TravelCompanyService.closeFleetBroadcast(id));
  const token = 'a'.repeat(32);
  await ok('driver shares live GPS with the company', RAVI, () => TravelCompanyService.setDriverLiveShare(one.id, RAVI, token));
  same('company reads the live link', (await as(AGENCY, () => read(`bookings/${one.id}/live_share/driver`))).token, token);
  await denied('stranger reads the live link', STRANGER, () => read(`bookings/${one.id}/live_share/driver`));

  // Ten completed trips this month, copied from a real one, make the next booking fee-free.
  const month = new SimDate().toISOString();
  const { platformFeeWaived, loyaltyWaiverReason, ...paid } = await peek(`bookings/${one.id}`);
  await as(BYPASS, () => Promise.all(Array.from({ length: 10 }, (_, i) => put(`bookings/past${i}`, { ...paid, id: `past${i}`, status: 'completed', fleetVehicleId: 'sold', completedAt: month }))));
  const waived = await ok('company books its eleventh trip', AGENCY, () => requestTrip(AGENCY, VIJAY, 40, fleet(a)));
  await ok('driver accepts the waived trip', VIJAY, () => accept(waived.id));
  same('volume waiver', pick(await peek(`bookings/${waived.id}`), 'loyaltyWaiverReason', 'platformFeeAmount', 'driverSettlementAmount', 'confirmationDepositAmount'), { loyaltyWaiverReason: 'travel_partner_monthly_volume', platformFeeAmount: 0, driverSettlementAmount: 200, confirmationDepositAmount: 200 });
  const { totals } = computeMonthlySettlementLedger(await as(AGENCY, () => TravelCompanyService.getCompanyBookings(AGENCY)), AGENCY, getISTMonthKey(month));
  same('ledger balances', [totals.tripCount, totals.totalAdvancesPaid, totals.totalPlatformFees, totals.totalAgencyOutlay - totals.totalFare], [10, 2000, 100, 100]);
}

(async () => {
  await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  try {
    await accounts();
    await driverVerification();
    const tripId = await happyPath();
    await references(tripId);
    await carryOverCredit();
    await otherEndings();
    await trustAndLoyalty();
    await travelCompany();
  } catch (e) {
    failures.push(e.message);
  }
  // Notifications are sent without waiting, so let them land before judging.
  await new Promise((r) => setTimeout(r, 500));
  await Promise.all([...databases.values()].map((db) => web.waitForPendingWrites(db)));
  section('Side effects');
  same('no service write was refused silently', refusals, []);
  const inbox = await as(RAVI, () => NotificationService.getUserNotifications(RAVI));
  same('driver received notifications', inbox.length > 10, true);

  const sum = (k) => Object.values(tally).reduce((n, t) => n + t[k], 0);
  console.table({ ...tally, TOTAL: { allowed: sum('allowed'), denied: sum('denied'), verified: sum('verified'), failed: sum('failed') } });
  failures.forEach((f) => console.error(`FAIL ${f}`));
  const total = sum('allowed') + sum('denied') + sum('verified');
  console.log(`${total - sum('failed')}/${total} checks passed`);
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
