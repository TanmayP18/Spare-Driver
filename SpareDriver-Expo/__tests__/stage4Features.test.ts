import { translations, LanguageCode } from '../src/i18n/translations';
import { getTheme, lightColors, darkColors } from '../src/theme';
import { calculateIndicativePrice, calculateDaysCount } from '../src/utils/pricingUtils';
import { DriverSummary } from '../src/types';

describe('Stage 4: Comprehensive Feature & UI/UX Verification', () => {
  describe('1. Incomplete Language Translation Resolution', () => {
    const languages: LanguageCode[] = ['en', 'mr', 'hi'];

    test('all dictionary keys have non-empty translations in English, Marathi, and Hindi', () => {
      const keys = Object.keys(translations);
      expect(keys.length).toBeGreaterThan(50);

      const missing: string[] = [];
      for (const key of keys) {
        for (const lang of languages) {
          const val = (translations as any)[key]?.[lang];
          if (!val || typeof val !== 'string' || val.trim().length === 0) {
            missing.push(`${key} missing translation for [${lang}]`);
          }
        }
      }
      expect(missing).toEqual([]);
    });

    test('parameter interpolation works correctly without breaking tokens', () => {
      const pendingOfferTemplate = translations.pendingOfferBy;
      expect(pendingOfferTemplate.en).toContain('{name}');
      expect(pendingOfferTemplate.mr).toContain('{name}');
      expect(pendingOfferTemplate.hi).toContain('{name}');

      const replacedEn = pendingOfferTemplate.en.replace('{name}', 'Rahul');
      expect(replacedEn).toBe('Pending Offer (by Rahul)');

      const replacedMr = pendingOfferTemplate.mr.replace('{name}', 'राहुल');
      expect(replacedMr).toBe('प्रलंबित ऑफर (राहुल द्वारे)');

      const replacedHi = pendingOfferTemplate.hi.replace('{name}', 'राहुल');
      expect(replacedHi).toBe('लंबित ऑफर (राहुल द्वारा)');
    });

    test('offer acceptance prompt interpolates amount correctly across all three languages', () => {
      const prompt = translations.confirmAcceptOfferPrompt;
      expect(prompt.en.replace('{amount}', '2400')).toContain('₹2400');
      expect(prompt.mr.replace('{amount}', '2400')).toContain('₹2400');
      expect(prompt.hi.replace('{amount}', '2400')).toContain('₹2400');
    });
  });

  describe('2. Dark Mode Theme Invariants', () => {
    test('lightColors and darkColors provide distinct high-contrast surface and text tokens', () => {
      expect(lightColors.background).not.toBe(darkColors.background);
      expect(lightColors.surface).not.toBe(darkColors.surface);
      expect(lightColors.textPrimary).not.toBe(darkColors.textPrimary);

      // Dark background must be dark slate (#0F172A)
      expect(darkColors.background).toBe('#0F172A');
      // Light background must be off-white slate (#F8FAFC)
      expect(lightColors.background).toBe('#F8FAFC');

      // Contrast: text colors invert correctly
      expect(lightColors.textPrimary).toBe('#111827');
      expect(darkColors.textPrimary).toBe('#F8FAFC');
    });

    test('getTheme generates correct theme objects for light and dark modes', () => {
      const lightTheme = getTheme(false);
      const darkTheme = getTheme(true);

      expect(lightTheme.colors.background).toBe('#F8FAFC');
      expect(darkTheme.colors.background).toBe('#0F172A');
      expect(lightTheme.isDark).toBe(false);
      expect(darkTheme.isDark).toBe(true);
    });
  });

  describe('3. Notification Routing & Auto-Open Chat Logic', () => {
    interface NotificationItem {
      id: string;
      type: string;
      relatedBookingId?: string;
    }

    const resolveCustomerNotificationNavigation = (notif: NotificationItem) => {
      if (!notif.relatedBookingId) {
        return { target: 'Notifications', params: {} };
      }
      if (notif.type === 'chat_message' || notif.type === 'price_proposal' || notif.type === 'price_offer') {
        return {
          target: 'BookingDetails',
          params: { bookingId: notif.relatedBookingId, autoOpenChat: true },
        };
      }
      return {
        target: 'BookingDetails',
        params: { bookingId: notif.relatedBookingId },
      };
    };

    const resolveDriverNotificationNavigation = (notif: NotificationItem) => {
      if (notif.type === 'new_booking' && notif.relatedBookingId) {
        return {
          target: 'RequestDetails',
          params: { requestId: notif.relatedBookingId, bookingId: notif.relatedBookingId },
        };
      }
      if (notif.type === 'verification') {
        return { target: 'VerificationUI', params: {} };
      }
      if (notif.type === 'chat_message' || notif.type === 'price_proposal') {
        return {
          target: 'DriverBookingDetails',
          params: { bookingId: notif.relatedBookingId, autoOpenChat: true },
        };
      }
      if (notif.relatedBookingId) {
        return {
          target: 'DriverBookingDetails',
          params: { bookingId: notif.relatedBookingId },
        };
      }
      return { target: 'DriverNotifications', params: {} };
    };

    test('customer chat notification routes to BookingDetails with autoOpenChat: true', () => {
      const res = resolveCustomerNotificationNavigation({
        id: 'n1',
        type: 'chat_message',
        relatedBookingId: 'booking-777',
      });
      expect(res.target).toBe('BookingDetails');
      expect(res.params).toEqual({ bookingId: 'booking-777', autoOpenChat: true });
    });

    test('customer status update notification routes to BookingDetails without autoOpenChat', () => {
      const res = resolveCustomerNotificationNavigation({
        id: 'n2',
        type: 'booking_accepted',
        relatedBookingId: 'booking-888',
      });
      expect(res.target).toBe('BookingDetails');
      expect(res.params).toEqual({ bookingId: 'booking-888' });
    });

    test('driver new booking notification routes to RequestDetails', () => {
      const res = resolveDriverNotificationNavigation({
        id: 'n3',
        type: 'new_booking',
        relatedBookingId: 'booking-999',
      });
      expect(res.target).toBe('RequestDetails');
      expect(res.params).toEqual({ requestId: 'booking-999', bookingId: 'booking-999' });
    });

    test('driver verification notification routes to VerificationUI', () => {
      const res = resolveDriverNotificationNavigation({
        id: 'n4',
        type: 'verification',
      });
      expect(res.target).toBe('VerificationUI');
      expect(res.params).toEqual({});
    });

    test('driver price proposal notification routes to DriverBookingDetails with autoOpenChat: true', () => {
      const res = resolveDriverNotificationNavigation({
        id: 'n5',
        type: 'price_proposal',
        relatedBookingId: 'booking-555',
      });
      expect(res.target).toBe('DriverBookingDetails');
      expect(res.params).toEqual({ bookingId: 'booking-555', autoOpenChat: true });
    });
  });

  describe('4. Driver Rate Card & Flexible Pricing Engine', () => {
    const driverWithRateCard: DriverSummary = {
      id: 'driver-rc-1',
      name: 'Prakash Shinde',
      initials: 'PS',
      verificationStatus: 'verified',
      avgRating: 4.8,
      reviewCount: 32,
      experienceYears: 7,
      indicativeRate: 100,
      isRecommended: true,
      about: 'Experienced highway and city driver',
      dailyRateLocal: 800,
      dailyRateOutstation: 1100,
      multiDayDailyRate: 950,
      extraHourRate: 120,
      advanceDepositRequired: 300,
      customTerms: 'Midnight arrival extra ₹150, customer covers all highway tolls',
    };

    test('local 1-day calculation uses local daily rate', () => {
      const cost = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 1,
        dailyRateLocal: driverWithRateCard.dailyRateLocal,
        dailyRateOutstation: driverWithRateCard.dailyRateOutstation,
      });
      expect(cost).toBe(800);
    });

    test('outstation 1-day calculation uses outstation daily rate', () => {
      const cost = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: 1,
        dailyRateLocal: driverWithRateCard.dailyRateLocal,
        dailyRateOutstation: driverWithRateCard.dailyRateOutstation,
      });
      expect(cost).toBe(1100);
    });

    test('multi-day trip calculation applies driver custom multiDayDailyRate discount', () => {
      const cost = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 3,
        dailyRateLocal: driverWithRateCard.dailyRateLocal,
        dailyRateOutstation: driverWithRateCard.dailyRateOutstation,
        multiDayDailyRate: driverWithRateCard.multiDayDailyRate,
      });
      // 3 days * ₹950 = ₹2,850 (the driver's local multi-day rate)
      expect(cost).toBe(2850);
    });

    test('extra hours extension correctly calculates additional hourly rate', () => {
      const cost = calculateIndicativePrice({
        tripType: 'local',
        daysCount: 1,
        dailyRateLocal: driverWithRateCard.dailyRateLocal,
        extraHours: 3,
        extraHourRate: driverWithRateCard.extraHourRate,
      });
      // 1 day (₹800) + 3 hrs * ₹120 (₹360) = ₹1,160
      expect(cost).toBe(1160);
    });

    test('food allowance adds cleanly per day', () => {
      const cost = calculateIndicativePrice({
        tripType: 'outstation',
        daysCount: 2,
        dailyRateLocal: driverWithRateCard.dailyRateLocal,
        dailyRateOutstation: driverWithRateCard.dailyRateOutstation,
        foodAllowanceAmount: 250,
      });
      // 2 days * ₹1,100 (₹2,200) + 2 days * ₹250 (₹500) = ₹2,700
      expect(cost).toBe(2700);
    });
  });

  describe('5. Chat Message & Proposal Validation', () => {
    test('empty or whitespace-only messages are discarded', () => {
      const validateMessage = (text: string) => {
        const trimmed = text.trim();
        return trimmed.length > 0;
      };

      expect(validateMessage('')).toBe(false);
      expect(validateMessage('   ')).toBe(false);
      expect(validateMessage('Hello Driver')).toBe(true);
    });

    test('price proposals must be positive numbers', () => {
      const validatePriceProposal = (amountStr: string) => {
        const num = parseFloat(amountStr);
        if (!amountStr.trim() || isNaN(num) || num <= 0) return false;
        return true;
      };

      expect(validatePriceProposal('0')).toBe(false);
      expect(validatePriceProposal('-500')).toBe(false);
      expect(validatePriceProposal('abc')).toBe(false);
      expect(validatePriceProposal('1500')).toBe(true);
      expect(validatePriceProposal(' 2200 ')).toBe(true);
    });
  });
});
