/** Negative, fuzz and double-tap tests: bad input never crashes or corrupts, and one tap is one write. */
import { readFileSync } from 'fs';
import { join } from 'path';
import * as React from 'react';
import renderer, { act } from 'react-test-renderer';

const mockSubmitReport = jest.fn();
jest.mock('../src/services/reportService', () => ({
  ReportService: { submitReport: (data: unknown) => mockSubmitReport(data) },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
}));
jest.mock('expo-notifications', () => ({ AndroidNotificationPriority: {} }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: { uid: 'c1' } }) }));
jest.mock('@react-native-firebase/firestore', () => ({}));

import { ReportUser } from '../src/screens/customer/ReportUser';
import * as BookingMode from '../src/utils/bookingModeUtils';
import * as Chat from '../src/utils/chatModeUtils';
import * as Trust from '../src/utils/customerTrustUtils';
import * as Reviews from '../src/utils/driverReviewRatings';
import * as Reset from '../src/utils/forgotPasswordUtils';
import * as Format from '../src/utils/formatters';
import * as Handover from '../src/utils/handoverSafetyUtils';
import * as Cars from '../src/utils/indianCarModels';
import * as Phone from '../src/utils/indianPhone';
import * as Location from '../src/utils/locationUtils';
import { evaluateOutstationEligibility } from '../src/utils/outstationGateUtils';
import { generateHtmlReport } from '../src/utils/pdfReportGenerator';
import * as Otp from '../src/utils/phoneOtpService';
import * as PostTrip from '../src/utils/postTripHandoverUtils';
import * as Pricing from '../src/utils/pricingUtils';
import * as Rates from '../src/utils/rateCardUtils';
import { evaluateCustomerLoyalty } from '../src/utils/retentionAndLoyaltyUtils';
import * as Safety from '../src/utils/safetySuiteUtils';
import * as Schedule from '../src/utils/scheduleUtils';
import { createSingleFlight, createSubmitLock } from '../src/utils/submitGuard';
import * as Travel from '../src/utils/travelCompanyUtils';
import * as Dates from '../src/utils/tripDateGateUtils';
import * as Extension from '../src/utils/tripExtensionUtils';
import { buildOfferAcceptanceUpdate, buildStandardAcceptanceUpdate } from '../src/utils/bookingStateMachine';
import * as Upi from '../src/utils/upiUtils';
import * as Verify from '../src/utils/verificationRules';

const PAYLOADS = [
  '<script>alert(1)</script>',
  '{ "$ne": null }',
  '__proto__',
  'constructor',
  "'; DROP TABLE bookings;--",
];
const TEXTS = ['', '   \t\n  ', 'x'.repeat(10_000), ...PAYLOADS, '\uD83D', 'सुनील पाटील', 'José Müller'];
const NUMBERS = [-1, -999_999, 0, 0.0001, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER];
const DATES = ['2026-02-30', 'not-a-date', '2020-01-01', '2028-02-29', '2026-13-01'];
const JUNK: any[] = [undefined, null, true, {}, [], [null], new Date(NaN), ...TEXTS, ...NUMBERS, ...DATES];

/** NaN, Infinity or a printed `undefined` anywhere in a result means that it is corrupt. */
const findCorruption = (value: unknown): string | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? null : String(value);
  if (typeof value === 'string') return /\bNaN\b|\bundefined\b|\[object Object\]/.test(value) ? value.slice(0, 80) : null;
  if (value && typeof value === 'object') {
    for (const inner of Object.values(value)) {
      const found = findCorruption(inner);
      if (found) return found;
    }
  }
  return null;
};
const label = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v.slice(0, 24)) : String(JSON.stringify(v) ?? v));
const problems = (inputs: any[], fn: (value: any) => unknown): string[] =>
  inputs.flatMap((input) => {
    try {
      const corrupt = findCorruption(fn(input));
      return corrupt ? [`${label(input)} -> ${corrupt}`] : [];
    } catch (e) {
      return [`${label(input)} threw ${(e as Error).message}`];
    }
  });

describe('fuzz: calculators never return NaN or Infinity', () => {
  const hybrid = (extra: object) =>
    Pricing.calculateHybridBookingBreakdown({ tripType: 'local', daysCount: 1, durationHours: 8, ...extra });
  const booking: any = {
    status: 'accepted', tripType: 'outstation', startDate: '2026-12-30', endDate: '2026-12-31', agreedPrice: 2800,
    escrowStatus: 'held', confirmationDepositAmount: 210, platformFeeAmount: 10, driverSettlementAmount: 200,
  };
  const cases: [string, (v: any) => unknown][] = [
    ['calculateConfirmationDepositBreakdown', (v) => Pricing.calculateConfirmationDepositBreakdown(v)],
    ['resolveBookingDepositBreakdown', (v) => Pricing.resolveBookingDepositBreakdown({ confirmationDepositAmount: v, platformFeeAmount: v, driverSettlementAmount: v, agreedPrice: v })],
    ['hybrid daysCount', (v) => hybrid({ daysCount: v })],
    ['hybrid durationHours', (v) => hybrid({ durationHours: v })],
    ['hybrid rates', (v) => hybrid({ dailyRateLocal: v, extraHours: v, extraHourRate: v, nightCount: v })],
    ['hybrid food', (v) => hybrid({ foodArrangement: 'driver_self', foodAllowanceAmount: v })],
    ['hybrid distance', (v) => hybrid({ tripDirection: 'one_way', distanceKm: v })],
    ['hybrid rate card', (v) => hybrid({ tripType: 'outstation', tripDirection: 'one_way', vehicleType: 'luxury', rateCard: { dailyRateOutstation: v, luxuryMultiplier: v, standardDutyHours: v, outstationOneWayReturnAllowance: v, advanceDepositPercent: v } })],
    ['computeNegotiatedBookingTotal wage', (v) => Pricing.computeNegotiatedBookingTotal({ foodAllowanceAmount: 500 }, v)],
    ['computeNegotiatedBookingTotal booking', (v) => Pricing.computeNegotiatedBookingTotal({ foodAllowanceAmount: v, overtimeAmount: v }, 800)],
    ['calculateAdvanceDeposit', (v) => Pricing.calculateAdvanceDeposit(v, v)],
    ['calculateOvertimeCost', (v) => Pricing.calculateOvertimeCost(v, 100)],
    ['calculateFoodAllowance', (v) => Pricing.calculateFoodAllowance(v, 500)],
    ['calculateNightCount', (v) => Pricing.calculateNightCount(v, v, v)],
    ['calculateDaysCount', (v) => Pricing.calculateDaysCount(v, '2026-12-31')],
    ['formatCurrency', (v) => Pricing.formatCurrency(typeof v === 'number' ? v : NaN)],
    ['formatRating', Format.formatRating],
    ['evaluateCustomerLoyalty', evaluateCustomerLoyalty],
    ['evaluateOutstationEligibility', (v) => evaluateOutstationEligibility({ completedLocalTrips: v, averageRating: v, reviewCount: v })],
    ['computeSmoothedRating', (v) => Reviews.computeSmoothedRating(v, v)],
    ['getAdminMinRates', (v) => Rates.getAdminMinRates({ local: v, multiDay: v, outstation: v })],
    ['resolveDriverRateCard', (v) => Rates.resolveDriverRateCard({ local: v, multiDay: v, outstation: v }, null)],
    ['validateDriverRateCard', (v) => Rates.validateDriverRateCard(v)],
    ['validateAdminMinRates', (v) => Rates.validateAdminMinRates(v)],
    ['extension booking', (v) => Extension.calculateTripExtensionQuote(v, '2027-01-02')],
    ['extension date', (v) => Extension.calculateTripExtensionQuote(booking, v)],
    ['extension bonus', (v) => Extension.calculateTripExtensionQuote(booking, '2027-01-02', v)],
    ['roundDistanceKm', Location.roundDistanceKm],
  ];
  it.each(cases)('%s', (_name, fn) => {
    expect(problems(JUNK, fn)).toEqual([]);
  });

  it('keeps every fuzzed deposit balanced and never negative', () => {
    for (const fare of NUMBERS) {
      const d = Pricing.calculateConfirmationDepositBreakdown(fare);
      expect(d.driverSettlementAdvance + d.platformFee).toBe(d.totalDeposit);
      expect(Math.min(d.driverSettlementAdvance, d.balanceToDriver, d.platformFee)).toBeGreaterThanOrEqual(0);
    }
  });

  it.each([0.4, 0, -1, NaN, Infinity, 10_000_000, '500', null])('refuses a fare offer of %p', (amount) => {
    expect(Chat.isValidOfferAmount(amount)).toBe(false);
  });
});

describe('fuzz: validators and normalizers never throw', () => {
  const cases: [string, (v: any) => unknown][] = [
    ['guardian details', (v) => BookingMode.validateGuardianDetails({ passengerName: v, passengerPhone: v, pickupNote: v })],
    ['guardian object', (v) => BookingMode.validateGuardianDetails(v)],
    ['car drop details', (v) => BookingMode.validateCarDropDetails({ senderType: 'other', senderName: v, senderPhone: v, dropoffHandoverType: v, receiverName: v } as any)],
    ['car drop receiver', (v) => BookingMode.validateCarDropDetails({ dropoffHandoverType: 'receiver', receiverName: v, receiverPhone: v } as any)],
    ['car drop parking', (v) => BookingMode.validateCarDropDetails({ dropoffHandoverType: 'park_at_drop', parkingInstructions: v, returnTravelAllowanceNote: v, returnAllowanceAmount: v } as any)],
    ['car drop OTP', (v) => BookingMode.validateCarDropPostTripSubmission({ carDropDetails: { dropoffHandoverType: 'receiver' }, odometerPhotoUri: 'x', enteredDropoffOtp: v, expectedDropoffOtp: v, exteriorPhotoUris: v })],
    ['isValidIndianMobile', BookingMode.isValidIndianMobile],
    ['normalizeIndianPhone', Phone.normalizeIndianPhone],
    ['OTP phone', Otp.normalizeIndianPhone],
    ['OTP code', (v) => Otp.verifyRegistrationOtp('9876543210', v)],
    ['start OTP', (v) => Handover.verifyStartTripOtp(v, v)],
    ['UPI valid', Upi.isValidIndianUpiId],
    ['UPI normalize and mask', (v) => [Upi.normalizeUpiId(v), Upi.maskUpiId(v)]],
    ['plate', (v) => typeof v === 'string' && [Trust.formatIndianRegistrationNumber(v), Trust.isValidIndianRegistrationNumber(v)]],
    ['garage car', (v) => Trust.validateGarageCar({ carModel: v, registrationNumber: v, fuelType: v }).ok],
    ['garage list', (v) => Trust.sanitizeGarage([v])],
    ['driving licence', (v) => typeof v === 'string' && [Verify.normalizeIndianDLInput(v), Verify.validateIndianDL(v)]],
    ['driving licence type', (v) => Verify.validateIndianDL(v)],
    ['licence expiry', (v) => Verify.validateDlExpiryDate(v)],
    ['vehicle classes', (v) => Verify.validateDlVehicleClasses(v)],
    ['government ID type', (v) => Verify.validateGovId(v, 'ABCDE1234F')],
    ['government ID number', (v) => Verify.validateGovId('pan', v)],
    ['photo size', (v) => Verify.validateSparkBase64Size(v)],
    ['emergency contact', (v) => Safety.validateEmergencyContact(v, v)],
    ['pre-trip handover', (v) => Safety.validatePreTripHandoverV25(v)],
    ['pre-trip handover fields', (v) => Safety.validatePreTripHandoverV25({ driverStartSelfieUri: 'x', dashboardFuelPhotoUri: 'x', startOdometerKm: v, conditionStatus: 'pre_existing_marks', preExistingMarksNote: v } as any)],
    ['missing handover items', (v) => Safety.getMissingPreTripItems(v)],
    ['photo budget', (v) => Safety.isWithinInlinePhotoBudget([v])],
    ['end odometer', (v) => PostTrip.validateEndOdometer(v, 100)],
    ['company onboarding', (v) => Travel.validateTravelCompanyOnboarding(v)],
    ['company onboarding fields', (v) => Travel.validateTravelCompanyOnboarding({ companyName: v, contactPersonName: v, cityArea: v, fleetSize: v })],
    ['broadcast', (v) => Travel.validateFleetBroadcast(v)],
    ['broadcast fields', (v) => Travel.validateFleetBroadcast({ title: 'x', driversNeeded: 2, startDate: v, endDate: v, pickupArea: v })],
    ['month keys', (v) => [Travel.getISTMonthKey(v), typeof v === 'string' && Travel.shiftMonthKey(v, 1)]],
    ['chat phase', (v) => [Chat.getChatPhase(v), Chat.canSendFareOffer(v)]],
    ['reset email', (v) => Reset.isValidResetEmail(v)],
    ['car model', (v) => [Cars.sanitizeCustomCarModel(v), Cars.searchCarModels(v).length]],
    ['reviewer name', (v) => Reviews.getReviewerFirstName(v, 'Customer')],
    ['review record', (v) => Reviews.normalizeReview({ rating: v, createdAt: v }) === undefined],
    ['manual location', (v) => typeof Location.manualLocation(v, v).address],
    ['date parsing', (v) => [Dates.normalizeBookingDateToIso(v), Schedule.parseDateToParts(v), Schedule.parseTimeToMinutes(v)]],
    ['time format', (v) => Schedule.formatMinutesToTime(v)],
    ['today', (v) => Dates.getTodayIST(v)],
    ['add days', (v) => Dates.addDaysToIsoDate('2026-12-31', v)],
    ['script JSON', (v) => typeof Format.toInlineScriptJson(v)],
  ];
  it.each(cases)('%s', (_name, fn) => {
    expect(problems(JUNK, fn)).toEqual([]);
  });

  it('rejects every payload where a strict format is expected', () => {
    for (const text of [...PAYLOADS, '', '   ', 'x'.repeat(10_000)]) {
      expect(BookingMode.isValidIndianMobile(text)).toBe(false);
      expect(Upi.isValidIndianUpiId(text)).toBe(false);
      expect(Trust.isValidIndianRegistrationNumber(text)).toBe(false);
      expect(Verify.validateGovId('pan', text)).toBe(false);
      expect(Reset.isValidResetEmail(text)).toBe(false);
    }
  });

  it('does not accept the last ten digits of a longer number', () => {
    expect(BookingMode.isValidIndianMobile('1239876543210')).toBe(false);
    expect(BookingMode.isValidIndianMobile('+91 98765 43210')).toBe(true);
  });

  it('does not let a payload change a shared prototype', () => {
    Trust.sanitizeGarage([JSON.parse('{"__proto__":{"polluted":true},"id":"1"}')]);
    expect(({} as any).polluted).toBeUndefined();
  });
});

describe('fuzz: dates', () => {
  it('rejects days that do not exist and keeps a real leap day', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '2027-02-29', 'not-a-date', '31 Nov 2026']) {
      expect(Dates.normalizeBookingDateToIso(bad)).toBeNull();
      expect(Schedule.parseDateToParts(bad)).toBeNull();
    }
    expect(Dates.normalizeBookingDateToIso('2028-02-29')).toBe('2028-02-29');
    expect(Pricing.calculateDaysCount('2028-02-28', '2028-03-01')).toBe(3);
  });

  it('counts one day for an end before the start and for a date that does not exist', () => {
    expect(Pricing.calculateDaysCount('2026-12-31', '2026-12-01')).toBe(1);
    expect(Pricing.calculateDaysCount('2026-02-27', '2026-02-30')).toBe(1);
  });

  it('refuses a broadcast in the past or with swapped dates', () => {
    const input = { title: 'Convoy', driversNeeded: 2, pickupArea: 'A', dropArea: 'B', tripType: 'local' };
    const now = new Date('2026-12-20T06:00:00.000Z');
    const check = (startDate: string, endDate: string) => Travel.validateFleetBroadcast({ ...input, startDate, endDate }, now).valid;
    expect(check('2026-12-19', '2026-12-21')).toBe(false);
    expect(check('2026-12-22', '2026-12-21')).toBe(false);
    expect(check('2026-12-20', '2026-12-20')).toBe(true);
  });
});

describe('names and text in every script', () => {
  it.each(['सुनील पाटील', 'राहुल', 'José Müller', 'Zoë', 'Asha'])('accepts and keeps %s', (name) => {
    expect(Format.hasNameLetter(name)).toBe(true);
    expect(Safety.validateEmergencyContact(` ${name} `, '9876543210')).toMatchObject({ ok: true, contact: { name } });
    expect(BookingMode.validateGuardianDetails({ passengerName: name, passengerPhone: '9876543210' }).valid).toBe(true);
    expect(decodeURIComponent(Phone.buildWhatsAppUrl('9876543210', name)!.split('text=')[1])).toBe(name);
  });

  it.each(['12345', '---', '   ', '१२३', null])('does not accept %p as a name', (name) => {
    expect(Format.hasNameLetter(name)).toBe(false);
  });

  it('builds a link for text that ends in half an emoji', () => {
    const cut = 'Asha 🚗'.slice(0, 6);
    expect(() => encodeURIComponent(cut)).toThrow();
    expect(BookingMode.buildWhatsAppDeepLink('9876543210', cut)).toContain('Asha%20');
  });
});

describe('HTML injection', () => {
  it('cannot close the checkout script tag from a customer name', () => {
    const json = Format.toInlineScriptJson({ name: '</script><script>alert(1)</script>\u2028' });
    expect(json).not.toMatch(/[<\u2028]/);
    expect(JSON.parse(json).name).toBe('</script><script>alert(1)</script>\u2028');
  });

  it('prints names as text in the earnings report', () => {
    const html = generateHtmlReport({
      driverName: '<img src=x onerror=alert(1)>', driverPhone: '"><script>1</script>', monthName: 'December', year: 2026,
      completedTripCount: 1, totalGrossRevenue: 0, totalDriverEarnings: 0, totalFoodAllowance: 0, totalTollsAndExtras: 0,
      totalCustomerReimbursements: 0, totalDirectCashUpiCollected: 0, totalPlatformSettlements: 0, totalPlatformFeesDeducted: 0,
      items: [{ date: '1 Dec', customerName: PAYLOADS[0], tripType: 'local', daysCount: 1, baseFare: 0, foodAllowance: 0, tollsAndExtras: 0, tripTotal: 0 }],
    } as any);
    expect(html).not.toMatch(/<script|<img/);
    expect(html).toContain('&#60;script&#62;');
  });
});

describe('double tap', () => {
  const slowWrite = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

  it('runs one write for five taps in the same tick, then allows a retry', async () => {
    const lock = createSubmitLock();
    const write = jest.fn(slowWrite);
    const onPress = async () => {
      if (!lock.acquire()) return;
      try {
        await write();
      } finally {
        lock.release();
      }
    };
    await Promise.all([onPress(), onPress(), onPress(), onPress(), onPress()]);
    expect(write).toHaveBeenCalledTimes(1);
    await onPress();
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('frees the guard after a failed write', async () => {
    const guard = createSingleFlight();
    await expect(guard.run(async () => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    expect(await guard.run(async () => 1)).toEqual({ started: true, value: 1 });
  });

  it('sends one report when the real submit button is pressed twice before a re-render', async () => {
    mockSubmitReport.mockReset().mockRejectedValueOnce(new Error('offline')).mockImplementation(slowWrite);
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        React.createElement(ReportUser, { route: { params: { reportedUserId: 'd1' } }, navigation: { goBack: jest.fn() } }),
      );
    });
    const pressables = () => tree!.root.findAll((n) => typeof n.type !== 'string' && typeof n.props.onPress === 'function');
    const submit = () => pressables().filter((n) => n.props.title)[0].props.onPress;
    await act(async () => pressables()[0].props.onPress());
    const press = async () => {
      const onPress = submit();
      await act(async () => {
        await Promise.all([onPress(), onPress()]);
      });
    };
    await press();
    expect(mockSubmitReport).toHaveBeenCalledTimes(1);
    await press(); // the first try failed, so the button works again
    expect(mockSubmitReport).toHaveBeenCalledTimes(2);
    await act(async () => tree!.unmount());
  });

  it('refuses a second acceptance even if two requests reach the database', () => {
    const now = '2026-12-27T06:00:00.000Z';
    const requested: any = { id: 'b1', status: 'requested', customerId: 'c1', driverId: 'd1', indicativePrice: 1000, estimatedRate: 1000 };
    const once = { ...requested, ...buildStandardAcceptanceUpdate(requested, 'driver', now) };
    expect(() => buildStandardAcceptanceUpdate(once, 'driver', now)).toThrow();
    const offered: any = { ...requested, status: 'negotiating', currentOffer: { id: 'o', bookingId: 'b1', amount: 900, proposedBy: 'driver', status: 'pending', createdAt: now } };
    const agreed = { ...offered, ...buildOfferAcceptanceUpdate(offered, 'customer', now) };
    expect(() => buildOfferAcceptanceUpdate(agreed, 'customer', now)).toThrow();
  });

  // Every handler that shows a loading state must take the synchronous lock right before it.
  it.each([
    ['src/screens/driver/RequestDetails.tsx', 'setActionLoading', 1],
    ['src/screens/customer/BookingDetails.tsx', 'setActionLoading', 11],
    // One fewer than before: the unreachable completion sheet was removed.
    ['src/screens/driver/DriverBookingDetails.tsx', 'setActionLoading', 6],
    ['src/screens/driver/DriverBookingDetails.tsx', 'setRatingSubmitting', 1],
    ['src/components/BookingChatModal.tsx', 'setActionLoading', 2],
    ['src/components/CarHandoverModal.tsx', 'set(?:Saving|Capturing)', 3],
    ['src/screens/customer/WriteReview.tsx', 'setSubmitting', 1],
    ['src/screens/customer/ReportUser.tsx', 'setSubmitting', 1],
    ['src/screens/travel/FleetGarageScreen.tsx', 'setSaving', 2],
    ['src/screens/travel/TravelCompanyProfile.tsx', 'setSaving', 1],
    ['src/screens/driver/AvailabilityManager.tsx', 'setSaving', 1],
    ['src/components/fleet/FleetBroadcastModal.tsx', 'setSaving', 1],
    ['src/screens/driver/EditDriverProfile.tsx', 'set(?:Saving|UploadingPhoto)', 2],
    ['src/components/OutstationFastTrackCard.tsx', 'setSaving', 1],
    ['src/screens/admin/VerificationDetails.tsx', 'set(?:ActionLoading|SkillBusy)', 2],
    ['src/screens/admin/CustomerVerifications.tsx', 'setBusy', 1],
    ['src/screens/admin/TravelCompanyVerificationsScreen.tsx', 'setBusy', 1],
    ['src/screens/admin/UserDetails.tsx', 'setSaving', 1],
    ['src/screens/admin/ReportDetails.tsx', 'setActionLoading', 2],
    ['src/screens/admin/AdminRateCard.tsx', 'setSaving', 1],
    ['src/screens/auth/RegisterFormScreen.tsx', 'set(?:Loading|OtpSending)', 2],
  ])('%s locks every %s handler', (file, setter, handlers) => {
    const source = readFileSync(join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
    const count = (pattern: string) => (source.match(new RegExp(pattern, 'g')) || []).length;
    expect(count(`${setter}\\(true\\);`)).toBe(handlers);
    expect(count(`Lock\\.acquire\\(\\)\\) return(?: false)?;\\n *${setter}\\(true\\);`)).toBe(handlers);
    expect(count(`Lock\\.release\\(\\);\\n *${setter}\\(false\\);`)).toBe(handlers);
  });

  it('keeps the existing guards on booking submit and chat send', () => {
    const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8');
    expect(read('src/screens/customer/BookingReview.tsx')).toContain('createSingleFlight()');
    expect(read('src/components/BookingChatModal.tsx')).toContain('isSendingRef.current) return;');
  });
});
