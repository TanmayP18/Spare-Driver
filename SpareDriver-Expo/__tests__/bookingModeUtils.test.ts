import {
  buildWhatsAppDeepLink,
  buildWhatsAppShareText,
  canDriverAcceptBookingMode,
  generateDropoffOtp,
  validateCarDropDetails,
  validateCarDropPostTripSubmission,
  validateGuardianDetails,
} from '../src/utils/bookingModeUtils';
import { calculateConfirmationDepositBreakdown } from '../src/utils/pricingUtils';

describe('bookingModeUtils (Feature 4)', () => {
  test('Guardian Mode validation requires valid name and 10-digit Indian phone', () => {
    expect(validateGuardianDetails({ passengerName: 'A', passengerPhone: '9822001122' }).valid).toBe(false);
    expect(validateGuardianDetails({ passengerName: 'Sunita', passengerPhone: '12345' }).valid).toBe(false);
    expect(validateGuardianDetails({ passengerName: 'Sunita', passengerPhone: '+91 9822001122' }).valid).toBe(true);
  });

  test('Car Drop validation enforces receiver/parking rules, return note, RC checklist, and non-bailee acknowledgement', () => {
    const validBase = {
      senderType: 'self' as const,
      dropoffHandoverType: 'receiver' as const,
      receiverName: 'Rohan Joshi',
      receiverPhone: '9822003344',
      returnTravelAllowanceNote: 'Return bus fare ₹400 settled separately',
      returnAllowanceAmount: 400,
      documentsAndValuablesConfirmed: true,
      nonBaileeAcknowledged: true,
    };
    expect(validateCarDropDetails(validBase).valid).toBe(true);
    expect(validateCarDropDetails({ ...validBase, documentsAndValuablesConfirmed: false }).valid).toBe(false);
    expect(validateCarDropDetails({ ...validBase, nonBaileeAcknowledged: false }).valid).toBe(false);
    expect(validateCarDropDetails({ ...validBase, returnTravelAllowanceNote: '' }).valid).toBe(false);
    expect(
      validateCarDropDetails({
        ...validBase,
        dropoffHandoverType: 'park_at_drop',
        parkingInstructions: 'Park slot B-12; keys with watchman',
      }).valid
    ).toBe(true);
    expect(
      validateCarDropDetails({
        ...validBase,
        dropoffHandoverType: 'park_at_drop',
        parkingInstructions: 'ok',
      }).valid
    ).toBe(false);
  });

  test('Unaccompanied Car Drop strictly restricts to Admin-Verified drivers', () => {
    expect(canDriverAcceptBookingMode({ verificationStatus: 'verified' }, 'car_drop')).toBe(true);
    expect(canDriverAcceptBookingMode({ verificationStatus: 'pending' }, 'car_drop')).toBe(false);
    expect(canDriverAcceptBookingMode({ verificationStatus: 'unverified' }, 'car_drop')).toBe(false);
    expect(canDriverAcceptBookingMode({ verificationStatus: 'pending' }, 'guardian')).toBe(true);
    expect(canDriverAcceptBookingMode({ verificationStatus: 'unverified' }, 'self')).toBe(true);
  });

  test('Drop-Off OTP generation & post-trip dual-end handover validation', () => {
    const otp = generateDropoffOtp('1234');
    expect(otp).toMatch(/^\d{4}$/);
    expect(otp).not.toBe('1234');

    // Receiver handover requires matching OTP + odo photo + 2 exterior photos
    expect(
      validateCarDropPostTripSubmission({
        carDropDetails: { dropoffHandoverType: 'receiver' },
        enteredDropoffOtp: '9999',
        expectedDropoffOtp: '4321',
        odometerPhotoUri: 'data:image/jpeg;base64,abc',
        exteriorPhotoUris: ['p1', 'p2'],
      }).ok
    ).toBe(false);
    expect(
      validateCarDropPostTripSubmission({
        carDropDetails: { dropoffHandoverType: 'receiver' },
        enteredDropoffOtp: '4321',
        expectedDropoffOtp: '4321',
        odometerPhotoUri: 'data:image/jpeg;base64,abc',
        exteriorPhotoUris: ['p1'],
      }).ok
    ).toBe(false);
    expect(
      validateCarDropPostTripSubmission({
        carDropDetails: { dropoffHandoverType: 'receiver' },
        enteredDropoffOtp: '4321',
        expectedDropoffOtp: '4321',
        odometerPhotoUri: 'data:image/jpeg;base64,abc',
        exteriorPhotoUris: ['p1', 'p2'],
      }).ok
    ).toBe(true);

    // Park-at-drop requires odo photo + parking proof + 1 exterior photo
    expect(
      validateCarDropPostTripSubmission({
        carDropDetails: { dropoffHandoverType: 'park_at_drop' },
        odometerPhotoUri: 'data:image/jpeg;base64,abc',
        exteriorPhotoUris: ['p1'],
        parkingProofPhotoUri: null,
      }).ok
    ).toBe(false);
    expect(
      validateCarDropPostTripSubmission({
        carDropDetails: { dropoffHandoverType: 'park_at_drop' },
        odometerPhotoUri: 'data:image/jpeg;base64,abc',
        exteriorPhotoUris: ['p1'],
        parkingProofPhotoUri: 'data:image/jpeg;base64,park',
      }).ok
    ).toBe(true);
  });

  test('WhatsApp share text & flat ₹200 deposit invariant', () => {
    const msg = buildWhatsAppShareText({
      mode: 'car_drop',
      driverName: 'Suresh',
      dropoffOtp: '5544',
      liveTrackingUrl: 'https://spare-driver-2df52.web.app/track.html?t=abc',
      pickup: 'Kolhapur',
      destination: 'Pune',
    });
    expect(msg).toContain('5544');
    expect(msg).toContain('track.html');
    expect(buildWhatsAppDeepLink('9822001122', msg)).toContain('https://wa.me/919822001122?text=');

    const deposit = calculateConfirmationDepositBreakdown(2500);
    expect(deposit.totalDeposit).toBe(200);
    expect(deposit.driverSettlementAdvance).toBe(190);
    expect(deposit.platformFee).toBe(10);
  });
});
