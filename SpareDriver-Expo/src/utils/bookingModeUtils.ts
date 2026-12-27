import { BookingMode, CarDropDetails, DriverSummary, GuardianDetails } from '../types';
import { normalizeIndianPhone } from './twoWayReviewUtils';

export const BOOKING_MODES: BookingMode[] = ['self', 'guardian', 'car_drop'];
export const MAX_RETURN_ALLOWANCE_AMOUNT = 5000;
export const MODE_NOTE_MAX_LENGTH = 120;

export function isValidIndianMobile(raw?: string | null): boolean {
  const digits = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

export function validateGuardianDetails(
  details: Partial<GuardianDetails> | null | undefined
): { valid: boolean; errorKey?: string } {
  if (!details) return { valid: false, errorKey: 'modeErrPassengerNameReq' };
  const name = (details.passengerName || '').trim();
  if (name.length < 2) return { valid: false, errorKey: 'modeErrPassengerNameReq' };
  if (!isValidIndianMobile(details.passengerPhone)) {
    return { valid: false, errorKey: 'modeErrPassengerPhoneInvalid' };
  }
  if (details.pickupNote && details.pickupNote.trim().length > MODE_NOTE_MAX_LENGTH) {
    return { valid: false, errorKey: 'modeErrNoteTooLong' };
  }
  return { valid: true };
}

export function validateCarDropDetails(
  details: Partial<CarDropDetails> | null | undefined
): { valid: boolean; errorKey?: string } {
  if (!details) return { valid: false, errorKey: 'modeErrDropReceiverReq' };

  if (details.senderType === 'other') {
    if ((details.senderName || '').trim().length < 2) {
      return { valid: false, errorKey: 'modeErrSenderNameReq' };
    }
    if (!isValidIndianMobile(details.senderPhone)) {
      return { valid: false, errorKey: 'modeErrSenderPhoneInvalid' };
    }
  }

  if (details.dropoffHandoverType === 'receiver') {
    if ((details.receiverName || '').trim().length < 2) {
      return { valid: false, errorKey: 'modeErrDropReceiverReq' };
    }
    if (!isValidIndianMobile(details.receiverPhone)) {
      return { valid: false, errorKey: 'modeErrDropReceiverPhoneInvalid' };
    }
  } else if (details.dropoffHandoverType === 'park_at_drop') {
    if ((details.parkingInstructions || '').trim().length < 5) {
      return { valid: false, errorKey: 'modeErrParkingInstReq' };
    }
  } else {
    return { valid: false, errorKey: 'modeErrDropReceiverReq' };
  }

  if (!(details.returnTravelAllowanceNote || '').trim()) {
    return { valid: false, errorKey: 'modeErrReturnNoteReq' };
  }

  if (details.returnAllowanceAmount !== undefined && details.returnAllowanceAmount !== null) {
    const amt = details.returnAllowanceAmount;
    if (!Number.isFinite(amt) || amt < 0 || amt > MAX_RETURN_ALLOWANCE_AMOUNT) {
      return { valid: false, errorKey: 'modeErrReturnAmtInvalid' };
    }
  }

  if (!details.documentsAndValuablesConfirmed) {
    return { valid: false, errorKey: 'modeErrDocsChecklistReq' };
  }
  if (!details.nonBaileeAcknowledged) {
    return { valid: false, errorKey: 'modeErrNonBaileeReq' };
  }

  return { valid: true };
}

/**
 * Strictly requires Admin-Verified drivers for Unaccompanied Car Drop bookings.
 */
export function canDriverAcceptBookingMode(
  driver: Pick<DriverSummary, 'verificationStatus'> & { isVerified?: boolean } | null | undefined,
  bookingMode?: BookingMode | null
): boolean {
  if (!driver) return false;
  if (bookingMode !== 'car_drop') return true;
  return driver.isVerified === true || driver.verificationStatus === 'verified';
}

/**
 * Generates a 4-digit Drop-Off OTP (`1000–9999`), distinct from `excludeOtp` when provided.
 */
export function generateDropoffOtp(excludeOtp?: string | null): string {
  const excluded = String(excludeOtp ?? '').trim();
  for (let i = 0; i < 10; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if (code !== excluded) return code;
  }
  return excluded === '9427' ? '8316' : '9427';
}

export function validateCarDropPostTripSubmission(params: {
  carDropDetails: Pick<CarDropDetails, 'dropoffHandoverType'>;
  enteredDropoffOtp?: string | null;
  expectedDropoffOtp?: string | null;
  odometerPhotoUri?: string | null;
  exteriorPhotoUris?: string[] | null;
  parkingProofPhotoUri?: string | null;
}): { ok: boolean; errorKey?: string } {
  if (!params.odometerPhotoUri) {
    return { ok: false, errorKey: 'handoverErrPhotoRequired' };
  }
  const exteriorCount = Array.isArray(params.exteriorPhotoUris)
    ? params.exteriorPhotoUris.filter(Boolean).length
    : 0;

  if (params.carDropDetails.dropoffHandoverType === 'receiver') {
    const entered = (params.enteredDropoffOtp || '').trim();
    const expected = (params.expectedDropoffOtp || '').trim();
    if (!/^\d{4}$/.test(entered) || entered !== expected) {
      return { ok: false, errorKey: 'modeErrDropoffOtpInvalid' };
    }
    if (exteriorCount < 2) {
      return { ok: false, errorKey: 'modeErrCarDropReceiverPhotosReq' };
    }
    return { ok: true };
  }

  // park_at_drop
  if (!params.parkingProofPhotoUri) {
    return { ok: false, errorKey: 'modeErrParkingProofReq' };
  }
  if (exteriorCount < 1) {
    return { ok: false, errorKey: 'modeErrCarDropParkPhotosReq' };
  }
  return { ok: true };
}

export function buildWhatsAppShareText(params: {
  mode: BookingMode;
  driverName?: string;
  startOtp?: string;
  dropoffOtp?: string;
  liveTrackingUrl?: string;
  pickup?: string;
  destination?: string;
}): string {
  const lines: string[] = ['Spare Driver Trip Details'];
  if (params.driverName) lines.push(`Driver: ${params.driverName}`);
  if (params.pickup) lines.push(`Pickup: ${params.pickup}`);
  if (params.destination) lines.push(`Drop: ${params.destination}`);
  if (params.mode === 'guardian' && params.startOtp) {
    lines.push(`Start-Trip OTP: ${params.startOtp} (Share with driver on arrival)`);
  }
  if (params.mode === 'car_drop' && params.dropoffOtp) {
    lines.push(`Drop-Off OTP: ${params.dropoffOtp} (Share with driver after inspecting car)`);
  }
  if (params.liveTrackingUrl) {
    lines.push(`Live GPS Tracking: ${params.liveTrackingUrl}`);
  }
  return lines.join('\n');
}

export function buildWhatsAppDeepLink(phone: string | undefined, message: string): string {
  const cleanDigits = normalizeIndianPhone(phone);
  const encoded = encodeURIComponent(message);
  return cleanDigits.length === 10
    ? `https://wa.me/91${cleanDigits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export type CarDropMissing =
  | { key: 'hoMissDropOtp' | 'hoMissParking' }
  | { key: 'hoMissArrivalPhotos'; count: number };

/** What a Car Drop handover still needs, for the hint beside the submit button. */
export function getMissingCarDropItems(params: {
  carDropDetails: Pick<CarDropDetails, 'dropoffHandoverType'>;
  enteredDropoffOtp: string;
  exteriorPhotoCount: number;
  parkingProofPhotoUri?: string | null;
}): CarDropMissing[] {
  const toReceiver = params.carDropDetails.dropoffHandoverType === 'receiver';
  const missing: CarDropMissing[] = [];
  if (toReceiver && !/^\d{4}$/.test(params.enteredDropoffOtp.trim())) missing.push({ key: 'hoMissDropOtp' });
  if (!toReceiver && !params.parkingProofPhotoUri) missing.push({ key: 'hoMissParking' });
  const photosLeft = (toReceiver ? 2 : 1) - params.exteriorPhotoCount;
  if (photosLeft > 0) missing.push({ key: 'hoMissArrivalPhotos', count: photosLeft });
  return missing;
}
