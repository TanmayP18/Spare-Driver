import { Booking, PriceOffer, BookingMessage } from '../src/types';
import { translations, LanguageCode } from '../src/i18n/translations';
import { getTheme, lightColors, darkColors } from '../src/theme';
import { checkBookingConflict, createTimeInterval, hasIntervalOverlap } from '../src/utils/scheduleUtils';

describe('Stage 3: Negotiation Lifecycle & Mutual Price Acceptance', () => {
  const baseBooking: Booking = {
    id: 'booking-stage3-1',
    customerId: 'cust-123',
    customerName: 'Aarav Sharma',
    driverId: 'drv-456',
    date: '24 Oct 2026',
    startDate: '2026-10-24',
    endDate: '2026-10-24',
    startTime: '10:00 AM',
    durationHours: 8,
    pickupLocation: 'Shivajinagar, Pune',
    destination: 'Lonavala',
    serviceType: 'outstation_daily',
    tripType: 'outstation',
    indicativePrice: 1500,
    estimatedRate: 1500,
    status: 'requested',
  };

  test('workflow 1: driver proposes -> customer counteroffers -> driver accepts', () => {
    const booking = { ...baseBooking };

    // 1. Driver initiates negotiation with an offer of ₹1,800
    const driverOffer: PriceOffer = {
      id: 'offer-1',
      bookingId: booking.id,
      amount: 1800,
      proposedBy: 'driver',
      proposedByName: 'Suresh Patil',
      status: 'pending',
      createdAt: '2026-10-24T10:00:00.000Z',
      note: 'Express highway toll included',
    };

    booking.status = 'negotiating';
    booking.currentOffer = driverOffer;
    booking.negotiationHistory = [driverOffer];

    expect(booking.status).toBe('negotiating');
    expect(booking.currentOffer.amount).toBe(1800);
    expect(booking.currentOffer.status).toBe('pending');

    // 2. Customer counteroffers with ₹1,600
    const customerCounter: PriceOffer = {
      id: 'offer-2',
      bookingId: booking.id,
      amount: 1600,
      proposedBy: 'customer',
      proposedByName: 'Aarav Sharma',
      status: 'pending',
      createdAt: '2026-10-24T10:05:00.000Z',
      note: 'Return before 6 PM',
    };

    booking.negotiationHistory[0].status = 'countered';
    booking.negotiationHistory.push(customerCounter);
    booking.currentOffer = customerCounter;

    expect(booking.status).toBe('negotiating');
    expect(booking.negotiationHistory[0].status).toBe('countered');
    expect(booking.currentOffer.amount).toBe(1600);
    expect(booking.currentOffer.proposedBy).toBe('customer');

    // 3. Driver accepts customer counteroffer
    const responderRole = 'driver';
    expect(responderRole).not.toBe(booking.currentOffer.proposedBy); // Verification of mutual agreement

    booking.currentOffer.status = 'accepted';
    booking.agreedPrice = booking.currentOffer.amount;
    booking.estimatedRate = booking.agreedPrice;
    booking.status = 'accepted';

    expect(booking.status).toBe('accepted');
    expect(booking.agreedPrice).toBe(1600);
    expect(booking.estimatedRate).toBe(1600);
    expect(booking.currentOffer.status).toBe('accepted');
  });

  test('workflow 2: driver proposes -> customer accepts directly', () => {
    const booking = { ...baseBooking };

    const driverOffer: PriceOffer = {
      id: 'offer-3',
      bookingId: booking.id,
      amount: 1750,
      proposedBy: 'driver',
      proposedByName: 'Suresh Patil',
      status: 'pending',
      createdAt: '2026-10-24T11:00:00.000Z',
    };

    booking.status = 'negotiating';
    booking.currentOffer = driverOffer;

    // Customer accepts driver offer directly
    const responderRole = 'customer';
    expect(responderRole).not.toBe(driverOffer.proposedBy);

    booking.currentOffer.status = 'accepted';
    booking.agreedPrice = driverOffer.amount;
    booking.estimatedRate = driverOffer.amount;
    booking.status = 'accepted';

    expect(booking.status).toBe('accepted');
    expect(booking.agreedPrice).toBe(1750);
  });

  test('rejects self-acceptance attempt', () => {
    const offer: PriceOffer = {
      id: 'offer-self',
      bookingId: 'book-123',
      amount: 2000,
      proposedBy: 'driver',
      proposedByName: 'Driver',
      status: 'pending',
      createdAt: '2026-10-24T10:00:00.000Z',
    };

    const attemptAccept = (responderRole: 'customer' | 'driver') => {
      if (offer.proposedBy === responderRole) {
        throw new Error('You cannot accept your own proposed offer');
      }
      offer.status = 'accepted';
    };

    expect(() => attemptAccept('driver')).toThrow('You cannot accept your own proposed offer');
    expect(offer.status).toBe('pending');
  });
});

describe('Stage 3: Booking List Synchronization and Filters', () => {
  const allBookings: Booking[] = [
    {
      id: 'b-req',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '2026-10-24',
      status: 'requested',
      pickupLocation: 'Loc A',
      startTime: '09:00 AM',
      durationHours: 4,
      serviceType: 'local_daily',
      estimatedRate: 1000,
    },
    {
      id: 'b-neg',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '2026-10-25',
      status: 'negotiating',
      currentOffer: {
        id: 'off-1',
        bookingId: 'b-neg',
        amount: 1400,
        proposedBy: 'driver',
        status: 'pending',
        createdAt: '2026-10-24T00:00:00.000Z',
      },
      pickupLocation: 'Loc B',
      startTime: '10:00 AM',
      durationHours: 6,
      serviceType: 'local_daily',
      estimatedRate: 1400,
    },
    {
      id: 'b-acc',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '2026-10-26',
      status: 'accepted',
      agreedPrice: 1500,
      pickupLocation: 'Loc C',
      startTime: '08:00 AM',
      durationHours: 8,
      serviceType: 'local_daily',
      estimatedRate: 1500,
    },
    {
      id: 'b-comp',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '2026-10-20',
      status: 'completed',
      agreedPrice: 1200,
      pickupLocation: 'Loc D',
      startTime: '08:00 AM',
      durationHours: 5,
      serviceType: 'local_daily',
      estimatedRate: 1200,
    },
    {
      id: 'b-canc',
      customerId: 'cust-1',
      driverId: 'drv-1',
      date: '2026-10-21',
      status: 'cancelled_by_customer',
      pickupLocation: 'Loc E',
      startTime: '07:00 AM',
      durationHours: 3,
      serviceType: 'local_daily',
      estimatedRate: 800,
    },
  ];

  test('driver pending requests includes both requested and negotiating', () => {
    const driverPending = allBookings.filter(
      (b) => b.status === 'requested' || b.status === 'negotiating'
    );
    expect(driverPending.length).toBe(2);
    expect(driverPending.map((b) => b.id)).toEqual(['b-req', 'b-neg']);
  });

  test('customer active bookings includes requested, negotiating, accepted, and in_progress', () => {
    const activeStatuses = ['requested', 'negotiating', 'accepted', 'in_progress'];
    const customerActive = allBookings.filter((b) => activeStatuses.includes(b.status));
    expect(customerActive.length).toBe(3);
    expect(customerActive.map((b) => b.id)).toEqual(['b-req', 'b-neg', 'b-acc']);
  });

  test('customer history only includes completed, cancelled, and rejected', () => {
    const activeStatuses = ['requested', 'negotiating', 'accepted', 'in_progress'];
    const customerHistory = allBookings.filter((b) => !activeStatuses.includes(b.status));
    expect(customerHistory.length).toBe(2);
    expect(customerHistory.map((b) => b.id)).toEqual(['b-comp', 'b-canc']);
  });

  test('driver active trips includes accepted and in_progress', () => {
    const driverActiveTrips = allBookings.filter(
      (b) => b.status === 'accepted' || b.status === 'in_progress'
    );
    expect(driverActiveTrips.length).toBe(1);
    expect(driverActiveTrips[0].id).toBe('b-acc');
    expect(driverActiveTrips[0].agreedPrice).toBe(1500);
  });
});

describe('Stage 3: Chat Message Validation and Serialization', () => {
  const validateAndBuildMessage = (params: {
    bookingId: string;
    text: string;
    senderId: string;
    senderRole: 'customer' | 'driver';
    senderName: string;
  }): BookingMessage => {
    const trimmed = params.text.trim();
    if (!trimmed) {
      throw new Error('Message cannot be empty');
    }
    return {
      id: `msg-${Date.now()}`,
      bookingId: params.bookingId,
      senderId: params.senderId,
      senderRole: params.senderRole,
      senderName: params.senderName,
      text: trimmed,
      createdAt: new Date().toISOString(),
      type: 'chat',
    };
  };

  test('rejects whitespace-only messages', () => {
    expect(() =>
      validateAndBuildMessage({
        bookingId: 'b-1',
        text: '   ',
        senderId: 'u-1',
        senderRole: 'customer',
        senderName: 'Tanmay',
      })
    ).toThrow('Message cannot be empty');
  });

  test('trims and builds valid chat message', () => {
    const msg = validateAndBuildMessage({
      bookingId: 'b-1',
      text: ' Hello, is return toll included?  ',
      senderId: 'u-1',
      senderRole: 'customer',
      senderName: 'Tanmay',
    });
    expect(msg.text).toBe('Hello, is return toll included?');
    expect(msg.senderRole).toBe('customer');
    expect(msg.type).toBe('chat');
  });
});

describe('Stage 3: Language Switching & Translation Engine', () => {
  const translate = (lang: LanguageCode, key: string, params?: Record<string, string | number>) => {
    const entry = translations[key];
    if (!entry) return key;
    let text = entry[lang] || entry.en || key;
    if (params) {
      Object.keys(params).forEach((p) => {
        text = text.replace(new RegExp(`\\{${p}\\}`, 'g'), String(params[p]));
      });
    }
    return text;
  };

  test('translates common keys across English, Marathi, and Hindi', () => {
    expect(translate('en', 'appName')).toBe('Spare Driver');
    expect(translate('mr', 'appName')).toBe('स्पेयर ड्रायव्हर');
    expect(translate('hi', 'appName')).toBe('स्पेयर ड्राइवर');

    expect(translate('en', 'activeBookings')).toBe('Active Bookings');
    expect(translate('mr', 'activeBookings')).toBe('सक्रिय बुकिंग्ज');
    expect(translate('hi', 'activeBookings')).toBe('सक्रिय बुकिंग्स');

    expect(translate('en', 'status_accepted')).toBe('Confirmed / Accepted');
    expect(translate('mr', 'status_accepted')).toBe('निश्चित / स्वीकारले');
    expect(translate('hi', 'status_accepted')).toBe('कन्फ़र्म / स्वीकृत');
  });

  test('interpolates parameters correctly in all languages', () => {
    const enGreeting = translate('en', 'welcomeGreeting', { name: 'Tanmay' });
    const mrGreeting = translate('mr', 'welcomeGreeting', { name: 'तन्मय' });
    const hiGreeting = translate('hi', 'welcomeGreeting', { name: 'तन्मय' });

    expect(enGreeting).toBe('Welcome, Tanmay 👋');
    expect(mrGreeting).toBe('स्वागत आहे, तन्मय 👋');
    expect(hiGreeting).toBe('स्वागत है, तन्मय 👋');
  });

  test('handles missing keys gracefully by returning key name', () => {
    expect(translate('en', 'unknown_key_123')).toBe('unknown_key_123');
  });
});

describe('Stage 3: Theme System & Contrast Palette', () => {
  test('returns high-contrast palette for light and dark modes', () => {
    const light = getTheme(false);
    const dark = getTheme(true);

    expect(light.isDark).toBe(false);
    expect(light.colors.background).toBe('#F8FAFC');
    expect(light.colors.textPrimary).toBe('#111827');
    expect(light.colors.inputPlaceholder).toBe('#64748B');

    expect(dark.isDark).toBe(true);
    expect(dark.colors.background).toBe('#0F172A');
    expect(dark.colors.surface).toBe('#1E293B');
    expect(dark.colors.textPrimary).toBe('#F8FAFC');
    expect(dark.colors.inputPlaceholder).toBe('#94A3B8');
  });
});

describe('Stage 3: Schedule Conflict Prevention During Negotiation', () => {
  test('detects overlap between existing booked interval and new request', () => {
    const existingBlock = {
      id: 'blk-1',
      driverId: 'drv-1',
      type: 'BOOKED' as const,
      date: '24 Oct 2026',
      startDate: '2026-10-24',
      endDate: '2026-10-24',
      startTime: '09:00 AM',
      endTime: '05:00 PM',
      bookingId: 'b-existing',
    };

    const newConflictingBooking: Booking = {
      id: 'b-new-conflicting',
      customerId: 'cust-2',
      driverId: 'drv-1',
      date: '24 Oct 2026',
      startDate: '2026-10-24',
      endDate: '2026-10-24',
      startTime: '01:00 PM',
      durationHours: 4,
      pickupLocation: 'Pune',
      serviceType: 'local_daily',
      estimatedRate: 800,
      status: 'requested',
    };

    const hasConflict = checkBookingConflict(newConflictingBooking, [existingBlock]);
    expect(hasConflict).toBe(true);
  });
});
