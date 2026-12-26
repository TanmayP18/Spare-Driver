jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  getFirestore: jest.fn(),
  updateDoc: jest.fn(),
}));
const mockPicker = {
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
};
jest.mock('expo-image-picker', () => ({
  ...mockPicker,
  requestCameraPermissionsAsync: () => mockPicker.requestCameraPermissionsAsync(),
  launchCameraAsync: (options: unknown) => mockPicker.launchCameraAsync(options),
  launchImageLibraryAsync: (options: unknown) => mockPicker.launchImageLibraryAsync(options),
  CameraType: { front: 'front', back: 'back' },
  MediaTypeOptions: { Images: 'Images' },
}));

import {
  MAX_BOOKING_INLINE_PHOTO_BYTES,
  MAX_PRE_TRIP_PHOTO_BYTES,
  PreTripHandoverDraft,
  buildEmergencyContactWhatsAppUrl,
  canCheckInSafeArrival,
  estimateInlinePhotoPayloadBytes,
  formatIstDateTime,
  getPreTripPhotoUris,
  isWithinInlinePhotoBudget,
  shouldHighlightSafeArrivalPrompt,
  validateEmergencyContact,
  validatePreTripHandoverV25,
} from '../src/utils/safetySuiteUtils';
import {
  buildDriverSafeArrivalCheckIn,
  buildPreTripCustomerConfirmation,
  buildTripStartConfirmation,
  buildTripStartRequest,
} from '../src/utils/bookingStateMachine';
import { captureLiveDriverSelfie } from '../src/utils/handoverPhotoPicker';
import { resolveStartOdometerKm } from '../src/utils/liveTripMeterUtils';
import {
  compressPhotoDataUri,
  finishPhotoCompression,
  registerPhotoCompressorHost,
} from '../src/utils/photoCompressor';
import { MAX_EXTERIOR_PHOTOS, MAX_HANDOVER_PHOTO_BYTES } from '../src/utils/postTripHandoverUtils';
import { Booking } from '../src/types';

const HEADER = 'data:image/jpeg;base64,';
/** A data URI that decodes to exactly `bytes` (a multiple of 3). */
const photoOf = (bytes: number) => HEADER + 'A'.repeat((bytes / 3) * 4);
const PHOTO = photoOf(300);
const NOW = '2026-12-26T16:35:00.000Z'; // 22:05 IST

const draft = (patch: Partial<PreTripHandoverDraft> = {}): PreTripHandoverDraft => ({
  startOdometerKm: '42000',
  dashboardFuelPhotoUri: PHOTO,
  driverStartSelfieUri: PHOTO,
  conditionStatus: 'no_visible_marks',
  essentialsCheck: { rcInsurancePucPresent: true, fastagActive: false, spareWheelAndJackPresent: true },
  ...patch,
});

const booking = (patch: Partial<Booking> = {}) =>
  ({ id: 'b1', customerId: 'cust', driverId: 'drv', status: 'accepted', ...patch } as Booking);

const validHandover = () => {
  const check = validatePreTripHandoverV25(draft());
  if (!check.ok) throw new Error(check.errorKey);
  return check.value;
};

describe('emergency contact', () => {
  test('accepts Indian mobiles and stores 10 local digits', () => {
    const expected = { ok: true, contact: { name: 'Asha', phone: '9876543210' } };
    ['9876543210', '+91 98765 43210', '09876543210'].forEach(phone =>
      expect(validateEmergencyContact('  Asha ', phone)).toEqual(expected),
    );
  });

  test('rejects bad digits and empty or overlong names', () => {
    ['', '12345', '1234567890', '98765432101', 'abc'].forEach(phone =>
      expect(validateEmergencyContact('Asha', phone)).toEqual({ ok: false, errorKey: 'ecErrPhone' }),
    );
    ['', '   ', 'x'.repeat(61)].forEach(name =>
      expect(validateEmergencyContact(name, '9876543210')).toEqual({ ok: false, errorKey: 'ecErrName' }),
    );
    expect(validateEmergencyContact(undefined, undefined).ok).toBe(false);
  });

  const share = {
    emergencyContact: { name: 'Asha', phone: '9876543210' },
    driverName: 'Ravi $& Patil',
    carSummary: 'Hyundai Creta (Manual)',
    tripStartedAt: NOW,
    liveTrackingUrl: 'https://spare-driver-2df52.web.app/track.html?t=abc123',
  };

  test.each(['en', 'mr', 'hi'] as const)('WhatsApp URL carries every trip detail (%s)', language => {
    const url = buildEmergencyContactWhatsAppUrl({ ...share, language })!;
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    const text = decodeURIComponent(url.split('?text=')[1]);
    [share.driverName, share.carSummary, '26 Dec 2026, 22:05 IST', share.liveTrackingUrl].forEach(part =>
      expect(text).toContain(part),
    );
    expect(text).not.toContain('{value}');
  });

  test('omits the tracking line without a link and rejects a bad phone', () => {
    const url = buildEmergencyContactWhatsAppUrl({ ...share, liveTrackingUrl: null })!;
    expect(decodeURIComponent(url)).not.toContain('track.html');
    expect(
      buildEmergencyContactWhatsAppUrl({ ...share, emergencyContact: { name: 'A', phone: '123' } }),
    ).toBeNull();
  });

  test('timestamps roll over to the next IST day and tolerate bad input', () => {
    expect(formatIstDateTime('2026-12-26T18:45:00.000Z')).toBe('27 Dec 2026, 00:15 IST');
    expect(formatIstDateTime('nope')).toBe('');
  });
});

describe('safe arrival', () => {
  const night = new Date(NOW);
  const afternoon = new Date('2026-12-26T08:30:00.000Z'); // 14:00 IST
  const local = { status: 'in_progress', tripType: 'local' } as const;

  test('highlights late night, outstation and car drop', () => {
    expect(shouldHighlightSafeArrivalPrompt(local, night)).toBe(true);
    expect(shouldHighlightSafeArrivalPrompt(local, afternoon)).toBe(false);
    expect(shouldHighlightSafeArrivalPrompt({ ...local, tripType: 'outstation' }, afternoon)).toBe(true);
    expect(shouldHighlightSafeArrivalPrompt({ ...local, bookingMode: 'car_drop' }, afternoon)).toBe(true);
  });

  test('night window is 21:00 to 06:00 IST', () => {
    const at = (utc: string) => shouldHighlightSafeArrivalPrompt(local, new Date(`2026-12-26T${utc}:00.000Z`));
    expect([at('15:29'), at('15:30'), at('00:29'), at('00:30')]).toEqual([false, true, true, false]);
  });

  test('stays available all day until checked in', () => {
    const done = { ...local, driverSafeArrivalCheckIn: { checkedInAt: NOW, checkedInBy: 'drv' } };
    expect(canCheckInSafeArrival(local)).toBe(true);
    expect(canCheckInSafeArrival(done)).toBe(false);
    expect(shouldHighlightSafeArrivalPrompt(done, night)).toBe(false);
    expect(shouldHighlightSafeArrivalPrompt({ status: 'accepted' }, night)).toBe(false);
    expect(shouldHighlightSafeArrivalPrompt(null, night)).toBe(false);
  });

  test('builder allows one driver check-in on an active trip', () => {
    const active = booking({ status: 'in_progress' });
    const update = buildDriverSafeArrivalCheckIn(active, 'drv', NOW, ' home ');
    expect(update.driverSafeArrivalCheckIn).toEqual({ checkedInAt: NOW, checkedInBy: 'drv', note: 'home' });
    expect(() => buildDriverSafeArrivalCheckIn(active, 'cust', NOW)).toThrow();
    expect(() => buildDriverSafeArrivalCheckIn(booking(), 'drv', NOW)).toThrow();
    expect(() => buildDriverSafeArrivalCheckIn({ ...active, ...update }, 'drv', NOW)).toThrow();
  });
});

describe('validatePreTripHandoverV25', () => {
  test.each([
    [{ driverStartSelfieUri: null }, 'ptErrSelfie'],
    [{ dashboardFuelPhotoUri: undefined }, 'ptErrDashboard'],
    [{ startOdometerKm: '' }, 'ptErrOdometer'],
    [{ startOdometerKm: '-5' }, 'ptErrOdometer'],
    [{ startOdometerKm: '12.5' }, 'ptErrOdometer'],
    [{ conditionStatus: null }, 'ptErrCondition'],
    [{ conditionStatus: 'pre_existing_marks', preExistingMarksNote: '   ' }, 'ptErrMarksNote'],
    [{ essentialsCheck: null }, 'ptErrEssentials'],
    [
      { essentialsCheck: { rcInsurancePucPresent: false, fastagActive: true, spareWheelAndJackPresent: true } },
      'ptErrDocuments',
    ],
    [{ driverStartSelfieUri: photoOf(MAX_PRE_TRIP_PHOTO_BYTES + 3) }, 'ptErrPhotoSize'],
  ] as [Partial<PreTripHandoverDraft>, string][])('rejects %#', (patch, errorKey) => {
    expect(validatePreTripHandoverV25(draft(patch))).toEqual({ ok: false, errorKey });
  });

  test('accepts no marks without a note and records unticked essentials', () => {
    const value = validHandover();
    expect(value).not.toHaveProperty('preExistingMarksNote');
    expect(value.startOdometerKm).toBe(42000);
    expect(value.essentialsCheck.fastagActive).toBe(false);
  });

  test('trims the note and drops leftovers when "no marks" is chosen', () => {
    const marks = { preExistingMarksNote: `  ${'d'.repeat(250)}`, preExistingMarksPhotoUri: PHOTO };
    const noted = validatePreTripHandoverV25(draft({ ...marks, conditionStatus: 'pre_existing_marks' }));
    expect(noted.ok && noted.value.preExistingMarksNote).toHaveLength(200);
    const none = validatePreTripHandoverV25(draft(marks));
    expect(none.ok && none.value).not.toHaveProperty('preExistingMarksPhotoUri');
  });
});

describe('photo budget', () => {
  test('every photo at its cap still fits one booking', () => {
    const cap = (bytes: number) => photoOf(Math.floor(bytes / 3) * 3);
    const preTrip = Array(3).fill(cap(MAX_PRE_TRIP_PHOTO_BYTES));
    // End odometer, exterior photos, parking proof and the customer's issue photo.
    const postTrip = Array(MAX_EXTERIOR_PHOTOS + 3).fill(cap(MAX_HANDOVER_PHOTO_BYTES));
    expect(isWithinInlinePhotoBudget([...preTrip, ...postTrip])).toBe(true);
    expect(MAX_BOOKING_INLINE_PHOTO_BYTES).toBeLessThan(1024 * 1024);
    expect(isWithinInlinePhotoBudget(Array(7).fill(cap(MAX_PRE_TRIP_PHOTO_BYTES)))).toBe(false);
  });

  test('counts stored base64 text and ignores links and gaps', () => {
    expect(estimateInlinePhotoPayloadBytes([PHOTO, undefined, null, 'https://x/y.jpg'])).toBe(PHOTO.length);
  });

  test('compressor passes small photos, uses the host for large ones and enforces the cap', async () => {
    const large = photoOf(3000);
    expect(await compressPhotoDataUri(PHOTO, 300)).toBe(PHOTO);
    expect(await compressPhotoDataUri(large, 300)).toBeNull(); // no host mounted

    let result: string | null = PHOTO;
    const unregister = registerPhotoCompressorHost(job => {
      if (job) finishPhotoCompression(job.id, result);
    });
    expect(await compressPhotoDataUri(large, 300)).toBe(PHOTO);
    result = photoOf(303);
    expect(await compressPhotoDataUri(large, 300)).toBeNull();
    unregister();
  });
});

describe('captureLiveDriverSelfie', () => {
  test('opens only the front camera, never the gallery', async () => {
    mockPicker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [{ base64: 'AAAA' }] });
    expect(await captureLiveDriverSelfie(key => key)).toBe(`${HEADER}AAAA`);
    expect(mockPicker.launchCameraAsync).toHaveBeenCalledWith(
      expect.objectContaining({ cameraType: 'front', allowsEditing: false }),
    );
    expect(mockPicker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });
});

describe('two-sided handover lifecycle', () => {
  const submitted = () =>
    booking(buildTripStartRequest(booking(), 'drv', NOW, undefined, { handover: validHandover(), selfieCapturedAt: NOW }));

  test('selfie and handover are saved with the start request, once', () => {
    const b = submitted();
    expect(b.startConfirmation?.status).toBe('pending');
    expect(b.driverStartSelfie).toEqual({ photoUri: PHOTO, capturedAt: NOW, capturedBy: 'drv' });
    expect(b.preTripHandover).toMatchObject({ startOdometerKm: 42000, submittedBy: 'drv', submittedAt: NOW });
    expect(b.preTripHandover).not.toHaveProperty('driverStartSelfieUri');
    expect(() =>
      buildTripStartRequest(b, 'drv', NOW, undefined, { handover: validHandover(), selfieCapturedAt: NOW }),
    ).toThrow();
  });

  test('customer must confirm, which locks the handover and its odometer', () => {
    const b = submitted();
    expect(() => buildTripStartConfirmation(b, 'cust', NOW)).toThrow('confirm the handover');
    const update = buildTripStartConfirmation(b, 'cust', NOW, undefined, { handoverConfirmed: true, startOdometerKm: 1 });
    expect(update.preTripCustomerConfirmation).toEqual({ confirmed: true, confirmedAt: NOW, confirmedBy: 'cust' });
    expect(update.startOdometerKm).toBe(42000);
  });

  test('a started trip can be locked afterwards, by the customer only, once', () => {
    const b = { ...submitted(), status: 'in_progress' } as Booking;
    const update = buildPreTripCustomerConfirmation(b, 'cust', NOW);
    expect(update.preTripCustomerConfirmation?.confirmedBy).toBe('cust');
    expect(() => buildPreTripCustomerConfirmation(b, 'drv', NOW)).toThrow();
    expect(() => buildPreTripCustomerConfirmation({ ...b, ...update }, 'cust', NOW)).toThrow();
  });

  test('legacy bookings without the new fields keep working', () => {
    const legacy = booking({ startConfirmation: { status: 'pending', requestedBy: 'driver' } });
    const update = buildTripStartConfirmation(legacy, 'cust', NOW);
    expect(update.status).toBe('in_progress');
    expect(update).not.toHaveProperty('preTripCustomerConfirmation');
    expect(estimateInlinePhotoPayloadBytes(getPreTripPhotoUris(legacy))).toBe(0);
    expect(resolveStartOdometerKm(legacy)).toBeNull();
    expect(resolveStartOdometerKm(submitted())).toBe(42000);
    expect(() => buildPreTripCustomerConfirmation({ ...legacy, status: 'in_progress' }, 'cust', NOW)).toThrow();
  });
});
