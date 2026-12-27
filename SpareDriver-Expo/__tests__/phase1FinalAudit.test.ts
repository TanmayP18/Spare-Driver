import {
  calculateDaysCount,
  calculateIndicativePrice,
  formatCurrency,
  getCanonicalBookingStatus,
  DEFAULT_STANDARD_RATE_CARD,
} from '../src/utils/pricingUtils';
import { StorageService } from '../src/services/storageService';
import { Booking, PriceOffer, StandardRateCard } from '../src/types';

describe('Phase 1 Final Workday: Regression & Feature Tests', () => {
  describe('Priority 2: Booking Negotiation Lifecycle & Canonical Status', () => {
    test('getCanonicalBookingStatus returns accepted when agreedPrice is present', () => {
      const mockBooking: Booking = {
        id: 'b_100',
        customerId: 'cust_1',
        driverId: 'drv_1',
        date: '2026-10-24',
        startTime: '10:00 AM',
        durationHours: 8,
        pickupLocation: 'Kolhapur Station',
        serviceType: 'local_daily',
        estimatedRate: 800,
        status: 'negotiating',
        agreedPrice: 750,
      };

      expect(getCanonicalBookingStatus(mockBooking)).toBe('accepted');
    });

    test('getCanonicalBookingStatus returns accepted when currentOffer status is accepted', () => {
      const acceptedOffer: PriceOffer = {
        id: 'offer_1',
        bookingId: 'b_101',
        amount: 850,
        proposedBy: 'driver',
        status: 'accepted',
        createdAt: '2026-10-22T00:00:00.000Z',
      };

      const mockBooking: Booking = {
        id: 'b_101',
        customerId: 'cust_1',
        driverId: 'drv_1',
        date: '2026-10-24',
        startTime: '10:00 AM',
        durationHours: 8,
        pickupLocation: 'Kolhapur City',
        serviceType: 'local_daily',
        estimatedRate: 800,
        status: 'negotiating',
        currentOffer: acceptedOffer,
      };

      expect(getCanonicalBookingStatus(mockBooking)).toBe('accepted');
    });

    test('getCanonicalBookingStatus retains negotiating if offer is still pending', () => {
      const pendingOffer: PriceOffer = {
        id: 'offer_2',
        bookingId: 'b_102',
        amount: 700,
        proposedBy: 'customer',
        status: 'pending',
        createdAt: '2026-10-22T00:00:00.000Z',
      };

      const mockBooking: Booking = {
        id: 'b_102',
        customerId: 'cust_1',
        driverId: 'drv_1',
        date: '2026-10-24',
        startTime: '10:00 AM',
        durationHours: 8,
        pickupLocation: 'Kolhapur',
        serviceType: 'local_daily',
        estimatedRate: 800,
        status: 'negotiating',
        currentOffer: pendingOffer,
      };

      expect(getCanonicalBookingStatus(mockBooking)).toBe('negotiating');
    });

    test('enforces canonical acceptance when agreedPrice is set', () => {
      const mockBooking: Booking = {
        id: 'b_103',
        customerId: 'cust_1',
        driverId: 'drv_1',
        date: '2026-10-24',
        startTime: '10:00 AM',
        durationHours: 8,
        pickupLocation: 'Tarabai Park',
        serviceType: 'local_daily',
        estimatedRate: 800,
        status: 'negotiating',
        agreedPrice: 780,
      };

      const resolved = getCanonicalBookingStatus(mockBooking);
      expect(resolved).toBe('accepted');
    });
  });

  describe('Priority 3: Centralized Standard Pricing Under Admin Control', () => {
    const adminRateCard: StandardRateCard = {
      version: '1.2',
      effectiveDate: '2026-10-22T00:00:00.000Z',
      updatedAt: '2026-10-22T00:00:00.000Z',
      updatedBy: 'admin_1',
      dailyRateLocal: 850,
      dailyRateOutstation: 1100,
      standardDutyHours: 8,
      extraHourRate: 120,
      multiDayDiscountDailyRate: 950,
      nightAllowance: 350,
      foodAllowancePerDay: 250,
      advanceDepositPercent: 25,
      cancellationPolicyHours: 24,
    };

    test('calculates 1-day local trip using admin central rate', () => {
      const price = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 1,
        rateCard: adminRateCard,
      });
      expect(price).toBe(850);
    });

    test('calculates 1-day outstation trip using admin central rate', () => {
      const price = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: 1,
        rateCard: adminRateCard,
      });
      expect(price).toBe(1100);
    });

    test('calculates multi-day trip using admin multiDayDiscountDailyRate', () => {
      const price = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 3,
        rateCard: adminRateCard,
      });
      // 3 days * ₹950 = ₹2,850
      expect(price).toBe(2850);
    });

    test('adds food allowance properly based on central rate card', () => {
      const price = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: 2,
        rateCard: adminRateCard,
        foodArrangement: 'allowance',
      });
      // 2 days * ₹1,100 outstation (₹2,200) + 2 days * ₹250 (₹500) = ₹2,700
      expect(price).toBe(2700);
    });

    test('adds overtime extension hours based on central rate card extraHourRate', () => {
      const price = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 1,
        rateCard: adminRateCard,
        extraHours: 3,
      });
      // 1 day (₹850) + 3 hrs * ₹120 (₹360) = ₹1,210
      expect(price).toBe(1210);
    });
  });

  describe('Priority 4: Driver Profile Photo & File Validation', () => {
    test('rejects empty or whitespace photo url', () => {
      expect(StorageService.validatePhoto('').valid).toBe(false);
      expect(StorageService.validatePhoto('   ').valid).toBe(false);
    });

    test('accepts valid jpg, jpeg, and png extensions', () => {
      expect(StorageService.validatePhoto('profile.jpg').valid).toBe(true);
      expect(StorageService.validatePhoto('driver_photo.jpeg').valid).toBe(true);
      expect(StorageService.validatePhoto('avatar.png').valid).toBe(true);
      expect(StorageService.validatePhoto('https://firebasestorage.googleapis.com/v0/b/app/o/profile.jpg?alt=media').valid).toBe(true);
    });

    test('rejects unsupported file formats like pdf or exe', () => {
      const pdfRes = StorageService.validatePhoto('document.pdf');
      expect(pdfRes.valid).toBe(false);
      expect(pdfRes.error).toContain('Only JPG, JPEG, and PNG');
    });

    test('rejects file sizes exceeding 5MB', () => {
      const tooLarge = 6 * 1024 * 1024; // 6MB
      const sizeRes = StorageService.validatePhoto('large_photo.jpg', tooLarge);
      expect(sizeRes.valid).toBe(false);
      expect(sizeRes.error).toContain('5MB');
    });

    test('accepts file sizes under 5MB', () => {
      const validSize = 2.5 * 1024 * 1024; // 2.5MB
      const sizeRes = StorageService.validatePhoto('good_photo.jpg', validSize);
      expect(sizeRes.valid).toBe(true);
    });
  });

  describe('Theme Localization: Dark Theme Labels', () => {
    const { translations } = require('../src/i18n/translations');

    test('themeDark provides exact translations for en, mr, and hi', () => {
      expect(translations.themeDark.en).toBe('Dark');
      expect(translations.themeDark.mr).toBe('गडद');
      expect(translations.themeDark.hi).toBe('डार्क');
    });

    test('themeLight and themeSystem translations are defined', () => {
      expect(translations.themeLight.en).toBe('Light');
      expect(translations.themeLight.mr).toBe('लाइट');
      expect(translations.themeLight.hi).toBe('लाइट');

      expect(translations.themeSystem.en).toBe('System');
      expect(translations.themeSystem.mr).toBe('सिस्टम');
      expect(translations.themeSystem.hi).toBe('सिस्टम');
    });
  });
});
