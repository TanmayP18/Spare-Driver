/**
 * V2.5 Safety Suite and two-sided pre-trip handover: pure rules shared by the services and UI.
 * No Firestore, camera or paid API access here.
 */
import { translations, LanguageCode } from '../i18n/translations';
import { Booking, EmergencyContact, PreTripConditionStatus, VehicleEssentialsCheck } from '../types';
import { toText } from './formatters';
import { buildWhatsAppUrl, normalizeIndianPhone } from './indianPhone';
import { formatIsoToDisplay } from './scheduleUtils';
import { getTodayIST, IST_OFFSET_MS } from './tripDateGateUtils';
import { validateSparkBase64Size } from './verificationRules';

export const MAX_EMERGENCY_NAME_LENGTH = 60;
export const MAX_MARKS_NOTE_LENGTH = 200;
export const MAX_ODOMETER_KM = 9999999;

/** Decoded cap for each pre-trip photo: selfie, dashboard/fuel and damage close-up. */
export const MAX_PRE_TRIP_PHOTO_BYTES = 75 * 1024;
/** Stored (base64) budget for every photo on one booking; Firestore's document limit is 1,024 KB. */
export const MAX_BOOKING_INLINE_PHOTO_BYTES = 650 * 1024;

export const SAFE_ARRIVAL_NIGHT_START_HOUR = 21;
export const SAFE_ARRIVAL_NIGHT_END_HOUR = 6;

// --- IST time ----------------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, '0');

/** `HH:MM` in IST regardless of the phone's timezone; empty for an invalid date. */
export const formatIstTime = (iso: string | null | undefined): string => {
  const ms = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(ms)) return '';
  const ist = new Date(ms + IST_OFFSET_MS);
  return `${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}`;
};

/** `26 Dec 2026, 22:05 IST`; empty for an invalid date. */
export const formatIstDateTime = (iso: string | null | undefined): string => {
  const time = formatIstTime(iso);
  return time ? `${formatIsoToDisplay(getTodayIST(new Date(iso as string)))}, ${time} IST` : '';
};

// --- Emergency contact -------------------------------------------------------------------

export type EmergencyContactValidation =
  | { ok: true; contact: { name: string; phone: string } }
  | { ok: false; errorKey: 'ecErrName' | 'ecErrPhone' };

export const validateEmergencyContact = (
  name: string | null | undefined,
  phone: string | null | undefined,
): EmergencyContactValidation => {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName || cleanName.length > MAX_EMERGENCY_NAME_LENGTH) {
    return { ok: false, errorKey: 'ecErrName' };
  }
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return { ok: false, errorKey: 'ecErrPhone' };
  return { ok: true, contact: { name: cleanName, phone: normalized.slice(2) } };
};

export interface EmergencyShareParams {
  emergencyContact: Pick<EmergencyContact, 'name' | 'phone'>;
  driverName: string;
  carSummary: string;
  /** Number plate, added to the car line when the booking has one. */
  carRegistrationNumber?: string | null;
  tripStartedAt: string | null | undefined;
  /** Token-gated track.html link. Omitted only when the customer chose to share without live GPS. */
  liveTrackingUrl?: string | null;
  language?: LanguageCode;
}

/** `https://wa.me/91XXXXXXXXXX?text=...`, or null when the saved phone is not a valid Indian mobile. */
export const buildEmergencyContactWhatsAppUrl = ({
  emergencyContact,
  driverName,
  carSummary,
  carRegistrationNumber,
  tripStartedAt,
  liveTrackingUrl,
  language = 'en',
}: EmergencyShareParams): string | null => {
  const line = (key: string, value = '') => {
    const entry = translations[key];
    // A function replacer keeps `$` in names and URLs literal.
    return (entry?.[language] || entry?.en || '{value}').replace('{value}', () => value);
  };
  const startedAt = formatIstDateTime(tripStartedAt);
  const lines = [line('ecMsgIntro', emergencyContact.name.trim()), line('ecMsgDriver', driverName.trim())];
  const car = [carSummary.trim(), carRegistrationNumber?.trim()].filter(Boolean).join(' · ');
  if (car) lines.push(line('ecMsgCar', car));
  if (startedAt) lines.push(line('ecMsgStarted', startedAt));
  if (liveTrackingUrl) lines.push(line('ecMsgTrack', liveTrackingUrl));
  return buildWhatsAppUrl(emergencyContact.phone, lines.join('\n'));
};

// --- Safe arrival ------------------------------------------------------------------------

type SafeArrivalBooking = Pick<Partial<Booking>, 'status' | 'tripType' | 'bookingMode' | 'driverSafeArrivalCheckIn'>;

export const canCheckInSafeArrival = (booking: SafeArrivalBooking | null | undefined): boolean =>
  booking?.status === 'in_progress' && !booking.driverSafeArrivalCheckIn;

export const shouldHighlightSafeArrivalPrompt = (
  booking: SafeArrivalBooking | null | undefined,
  now: Date = new Date(),
): boolean => {
  if (!booking || !canCheckInSafeArrival(booking)) return false;
  const istHour = new Date(now.getTime() + IST_OFFSET_MS).getUTCHours();
  const isLateNight = istHour >= SAFE_ARRIVAL_NIGHT_START_HOUR || istHour < SAFE_ARRIVAL_NIGHT_END_HOUR;
  return isLateNight || booking.tripType === 'outstation' || booking.bookingMode === 'car_drop';
};

// --- Pre-trip handover -------------------------------------------------------------------

export interface PreTripHandoverDraft {
  startOdometerKm: string | number | null | undefined;
  dashboardFuelPhotoUri?: string | null;
  driverStartSelfieUri?: string | null;
  conditionStatus?: PreTripConditionStatus | null;
  preExistingMarksNote?: string | null;
  preExistingMarksPhotoUri?: string | null;
  essentialsCheck?: VehicleEssentialsCheck | null;
}

export type PreTripHandoverErrorKey =
  | 'ptErrSelfie'
  | 'ptErrDashboard'
  | 'ptErrOdometer'
  | 'ptErrCondition'
  | 'ptErrMarksNote'
  | 'ptErrEssentials'
  | 'ptErrDocuments'
  | 'ptErrPhotoSize';

export interface ValidPreTripHandover {
  startOdometerKm: number;
  driverStartSelfieUri: string;
  dashboardFuelPhotoUri: string;
  conditionStatus: PreTripConditionStatus;
  preExistingMarksNote?: string;
  preExistingMarksPhotoUri?: string;
  essentialsCheck: VehicleEssentialsCheck;
}

export type PreTripHandoverValidation =
  | { ok: true; value: ValidPreTripHandover }
  | { ok: false; errorKey: PreTripHandoverErrorKey };

/** Bytes that inline photos take in Firestore. Base64 is stored as text, so length is the real cost. */
export const estimateInlinePhotoPayloadBytes = (uris: (string | null | undefined)[]): number =>
  uris.reduce<number>((total, uri) => total + (typeof uri === 'string' && uri.startsWith('data:') ? uri.length : 0), 0);

export const isWithinInlinePhotoBudget = (uris: (string | null | undefined)[]): boolean =>
  estimateInlinePhotoPayloadBytes(uris) <= MAX_BOOKING_INLINE_PHOTO_BYTES;

/** Every pre-trip photo already stored on a booking. */
export const getPreTripPhotoUris = (booking: Partial<Booking>): (string | undefined)[] => [
  booking.driverStartSelfie?.photoUri,
  booking.preTripHandover?.dashboardFuelPhotoUri,
  booking.preTripHandover?.preExistingMarksPhotoUri,
];

/** Checks run in on-screen order, so the first error is the first incomplete step. */
export type PreTripMissingKey =
  | 'hoMissSelfie'
  | 'hoMissDashboard'
  | 'hoMissOdometer'
  | 'hoMissCondition'
  | 'hoMissMarksNote'
  | 'hoMissDocuments';

const isWholeOdometer = (raw: PreTripHandoverDraft['startOdometerKm']): boolean => {
  const text = raw == null ? '' : String(raw).trim();
  return /^\d+$/.test(text) && Number(text) <= MAX_ODOMETER_KM;
};

/** Everything the start handover still needs, in step order. The validator below has the final say. */
export const getMissingPreTripItems = (draft: PreTripHandoverDraft): PreTripMissingKey[] => {
  const missing: PreTripMissingKey[] = [];
  if (!draft?.driverStartSelfieUri) missing.push('hoMissSelfie');
  if (!draft?.dashboardFuelPhotoUri) missing.push('hoMissDashboard');
  if (!isWholeOdometer(draft?.startOdometerKm)) missing.push('hoMissOdometer');
  if (!draft?.conditionStatus) missing.push('hoMissCondition');
  if (draft?.conditionStatus === 'pre_existing_marks' && !toText(draft?.preExistingMarksNote)) {
    missing.push('hoMissMarksNote');
  }
  if (draft?.essentialsCheck?.rcInsurancePucPresent !== true) missing.push('hoMissDocuments');
  return missing;
};

export const validatePreTripHandoverV25 = (draft: PreTripHandoverDraft): PreTripHandoverValidation => {
  const fail = (errorKey: PreTripHandoverErrorKey): PreTripHandoverValidation => ({ ok: false, errorKey });

  if (!draft?.driverStartSelfieUri) return fail('ptErrSelfie');
  if (!draft.dashboardFuelPhotoUri) return fail('ptErrDashboard');

  const odoText = draft.startOdometerKm == null ? '' : String(draft.startOdometerKm).trim();
  const startOdometerKm = Number(odoText);
  if (!/^\d+$/.test(odoText) || startOdometerKm > MAX_ODOMETER_KM) return fail('ptErrOdometer');

  const hasMarks = draft.conditionStatus === 'pre_existing_marks';
  if (!hasMarks && draft.conditionStatus !== 'no_visible_marks') return fail('ptErrCondition');
  const note = toText(draft.preExistingMarksNote).slice(0, MAX_MARKS_NOTE_LENGTH);
  if (hasMarks && !note) return fail('ptErrMarksNote');

  const essentials = draft.essentialsCheck;
  if (!essentials) return fail('ptErrEssentials');
  if (essentials.rcInsurancePucPresent !== true) return fail('ptErrDocuments');

  const marksPhoto = hasMarks ? draft.preExistingMarksPhotoUri || undefined : undefined;
  const photos = [draft.driverStartSelfieUri, draft.dashboardFuelPhotoUri, marksPhoto];
  const oversized = photos.some(uri => uri && !validateSparkBase64Size(uri, MAX_PRE_TRIP_PHOTO_BYTES).valid);
  if (oversized || !isWithinInlinePhotoBudget(photos)) return fail('ptErrPhotoSize');

  return {
    ok: true,
    value: {
      startOdometerKm,
      driverStartSelfieUri: draft.driverStartSelfieUri,
      dashboardFuelPhotoUri: draft.dashboardFuelPhotoUri,
      conditionStatus: hasMarks ? 'pre_existing_marks' : 'no_visible_marks',
      ...(hasMarks ? { preExistingMarksNote: note } : {}),
      ...(marksPhoto ? { preExistingMarksPhotoUri: marksPhoto } : {}),
      essentialsCheck: {
        rcInsurancePucPresent: true,
        fastagActive: essentials.fastagActive === true,
        spareWheelAndJackPresent: essentials.spareWheelAndJackPresent === true,
      },
    },
  };
};
