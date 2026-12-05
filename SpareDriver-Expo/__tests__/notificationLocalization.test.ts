import { formatNotification, getNotificationActionHint } from '../src/utils/notificationLocalization';
import { translations, LanguageCode } from '../src/i18n/translations';
import { Notification } from '../src/types';

// Helper translation function imitating LanguageContext
const createTranslator = (lang: LanguageCode) => {
  return (key: string, params?: Record<string, string | number>): string => {
    const entry = translations[key];
    let text = entry ? (entry[lang] || entry.en || key) : key;
    if (params) {
      Object.keys(params).forEach((paramKey) => {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(params[paramKey]));
      });
    }
    return text;
  };
};

describe('Notification Localization System', () => {
  const languages: LanguageCode[] = ['en', 'mr', 'hi'];

  describe('Explicit Key Resolution and Variable Interpolation', () => {
    it('correctly localizes new_booking across English, Marathi, Hindi', () => {
      const notif: Notification = {
        id: 'n1',
        recipientUid: 'd1',
        type: 'new_booking',
        title: 'New Booking Request',
        message: 'You have a new booking request for 2026-10-25.',
        titleKey: 'notif_new_booking_title',
        messageKey: 'notif_new_booking_body',
        params: { date: '2026-10-25' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const en = formatNotification(notif, createTranslator('en'));
      expect(en.title).toBe('New Booking Request');
      expect(en.message).toBe('You have a new booking request for 2026-10-25.');

      const mr = formatNotification(notif, createTranslator('mr'));
      expect(mr.title).toBe('नवीन बुकिंग विनंती');
      expect(mr.message).toContain('2026-10-25');
      expect(mr.message).toContain('नवीन बुकिंग विनंती');

      const hi = formatNotification(notif, createTranslator('hi'));
      expect(hi.title).toBe('नया बुकिंग अनुरोध');
      expect(hi.message).toContain('2026-10-25');
      expect(hi.message).toContain('नया बुकिंग अनुरोध');
    });

    it('correctly localizes price proposals with rupee amount and date', () => {
      const notif: Notification = {
        id: 'n2',
        recipientUid: 'c1',
        type: 'price_proposal',
        title: 'New Price Proposal',
        message: 'Ramesh proposed ₹1500 for the trip on 2026-10-25.',
        titleKey: 'notif_price_proposal_title',
        messageKey: 'notif_price_proposal_body',
        params: { proposedByName: 'Ramesh', amount: 1500, date: '2026-10-25' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const mr = formatNotification(notif, createTranslator('mr'));
      expect(mr.title).toBe('नवीन दर प्रस्ताव');
      expect(mr.message).toContain('Ramesh');
      expect(mr.message).toContain('₹1500');
      expect(mr.message).toContain('2026-10-25');

      const hi = formatNotification(notif, createTranslator('hi'));
      expect(hi.title).toBe('नया मूल्य प्रस्ताव');
      expect(hi.message).toContain('Ramesh');
      expect(hi.message).toContain('₹1500');
    });

    it('correctly localizes offer accepted and offer rejected', () => {
      const acceptedNotif: Notification = {
        id: 'n3',
        recipientUid: 'd1',
        type: 'offer_accepted',
        title: 'Offer Accepted! 🤝',
        message: 'Tanmay accepted ₹1400 for the trip on 2026-10-25.',
        titleKey: 'notif_offer_accepted_title',
        messageKey: 'notif_offer_accepted_body',
        params: { responderName: 'Tanmay', amount: 1400, date: '2026-10-25' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const hiAccepted = formatNotification(acceptedNotif, createTranslator('hi'));
      expect(hiAccepted.title).toBe('मूल्य पर सहमति बनी');
      expect(hiAccepted.message).toContain('Tanmay');
      expect(hiAccepted.message).toContain('₹1400');

      const rejectedNotif: Notification = {
        id: 'n4',
        recipientUid: 'd1',
        type: 'offer_rejected',
        title: 'Offer Declined',
        message: 'Tanmay declined the price proposal for the trip on 2026-10-25.',
        titleKey: 'notif_offer_rejected_title',
        messageKey: 'notif_offer_rejected_body',
        params: { responderName: 'Tanmay', date: '2026-10-25' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const mrRejected = formatNotification(rejectedNotif, createTranslator('mr'));
      expect(mrRejected.title).toBe('प्रस्ताव नाकारला');
      expect(mrRejected.message).toContain('Tanmay');
    });

    it('correctly localizes chat messages preserving user text verbatim', () => {
      const chatNotif: Notification = {
        id: 'n5',
        recipientUid: 'c1',
        type: 'chat_message',
        title: 'Message from Ramesh',
        message: 'Hello, I have arrived near the gate.',
        titleKey: 'notif_chat_message_title',
        params: { senderName: 'Ramesh' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const mr = formatNotification(chatNotif, createTranslator('mr'));
      expect(mr.title).toBe('Ramesh कडून संदेश');
      expect(mr.message).toBe('Hello, I have arrived near the gate.');

      const hi = formatNotification(chatNotif, createTranslator('hi'));
      expect(hi.title).toBe('Ramesh की ओर से संदेश');
      expect(hi.message).toBe('Hello, I have arrived near the gate.');
    });

    it('correctly localizes verification updates', () => {
      const verifyNotif: Notification = {
        id: 'n6',
        recipientUid: 'd1',
        type: 'verification',
        title: 'Verification Update',
        message: 'Your profile verification status is now verified.',
        titleKey: 'notif_verification_title',
        messageKey: 'notif_verification_body',
        params: { status: 'verified' },
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      const mr = formatNotification(verifyNotif, createTranslator('mr'));
      expect(mr.title).toBe('पडताळणी अपडेट');
      expect(mr.message).toContain('verified');
    });
  });

  describe('Legacy Unkeyed Firestore Document Backward Compatibility', () => {
    it('translates legacy new_booking notifications correctly without keys', () => {
      const legacy: Notification = {
        id: 'leg1',
        recipientUid: 'd1',
        type: 'new_booking',
        title: 'New Booking Request',
        message: 'You have a new booking request for 2026-10-25.',
        read: false,
        createdAt: '2026-10-20T00:00:00Z',
      };

      const mr = formatNotification(legacy, createTranslator('mr'));
      expect(mr.title).toBe('नवीन बुकिंग विनंती');
      expect(mr.message).toContain('2026-10-25');

      const hi = formatNotification(legacy, createTranslator('hi'));
      expect(hi.title).toBe('नया बुकिंग अनुरोध');
      expect(hi.message).toContain('2026-10-25');
    });

    it('translates legacy counteroffer notifications without keys', () => {
      const legacyCounter: Notification = {
        id: 'leg2',
        recipientUid: 'd1',
        type: 'price_proposal',
        title: 'Counteroffer Received',
        message: 'Tanmay countered with ₹1600 for the trip on 2026-10-26.',
        read: false,
        createdAt: '2026-10-20T00:00:00Z',
      };

      const mr = formatNotification(legacyCounter, createTranslator('mr'));
      expect(mr.title).toBe('प्रति-प्रस्ताव प्राप्त झाला');
      expect(mr.message).toContain('Tanmay');
      expect(mr.message).toContain('₹1600');
    });

    it('translates legacy booking accepted and rejected without keys', () => {
      const legacyAccepted: Notification = {
        id: 'leg3',
        recipientUid: 'c1',
        type: 'status_change',
        title: 'Booking Accepted',
        message: 'Driver has accepted your booking for 2026-10-25.',
        read: false,
        createdAt: '2026-10-20T00:00:00Z',
      };

      const hi = formatNotification(legacyAccepted, createTranslator('hi'));
      expect(hi.title).toBe('बुकिंग स्वीकृत');
      expect(hi.message).toContain('2026-10-25');

      const legacyRejected: Notification = {
        id: 'leg4',
        recipientUid: 'c1',
        type: 'status_change',
        title: 'Booking Rejected',
        message: 'Driver is unavailable for your request on 2026-10-25.',
        read: false,
        createdAt: '2026-10-20T00:00:00Z',
      };

      const mr = formatNotification(legacyRejected, createTranslator('mr'));
      expect(mr.title).toBe('बुकिंग नाकारले');
      expect(mr.message).toContain('2026-10-25');
    });

    it('safely falls back to raw strings for unknown notification formats', () => {
      const unknownNotif: Notification = {
        id: 'unk1',
        recipientUid: 'c1',
        type: 'custom_promo',
        title: 'Festival Discount',
        message: 'Enjoy 10% off on your next trip!',
        read: false,
        createdAt: '2026-10-20T00:00:00Z',
      };

      const mr = formatNotification(unknownNotif, createTranslator('mr'));
      expect(mr.title).toBe('Festival Discount');
      expect(mr.message).toBe('Enjoy 10% off on your next trip!');
    });
  });

  describe('Action Cues for Customer and Driver', () => {
    it('returns appropriate localized action hints for customer', () => {
      const bookingNotif: Notification = {
        id: 'a1',
        recipientUid: 'c1',
        type: 'price_proposal',
        title: 'Proposal',
        message: 'Proposal',
        relatedBookingId: 'b123',
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      expect(getNotificationActionHint(bookingNotif, createTranslator('en'), 'customer'))
        .toBe('Tap to view booking & chat →');
      expect(getNotificationActionHint(bookingNotif, createTranslator('mr'), 'customer'))
        .toBe('बुकिंग आणि चॅट पाहण्यासाठी टॅप करा →');
      expect(getNotificationActionHint(bookingNotif, createTranslator('hi'), 'customer'))
        .toBe('बुकिंग और चैट देखने के लिए टैप करें →');
    });

    it('returns review hint for driver on new booking and trip hint for others', () => {
      const newBookingNotif: Notification = {
        id: 'a2',
        recipientUid: 'd1',
        type: 'new_booking',
        title: 'New Booking',
        message: 'New Booking',
        relatedBookingId: 'b456',
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      expect(getNotificationActionHint(newBookingNotif, createTranslator('mr'), 'driver'))
        .toBe('बुकिंग विनंती तपासण्यासाठी टॅप करा →');

      const chatNotif: Notification = {
        id: 'a3',
        recipientUid: 'd1',
        type: 'chat_message',
        title: 'Chat',
        message: 'Chat',
        relatedBookingId: 'b456',
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      expect(getNotificationActionHint(chatNotif, createTranslator('hi'), 'driver'))
        .toBe('यात्रा और चैट देखने के लिए टैप करें →');
    });

    it('correctly localizes trip updated with offer superseded across English, Marathi, Hindi', () => {
      const notif: Notification = {
        id: 'n_sup',
        recipientUid: 'd1',
        type: 'status_change',
        title: 'Trip Updated & Offer Superseded',
        message: 'The customer updated trip details for 2026-10-25. Any pending offer was superseded.',
        titleKey: 'notif_trip_updated_offer_superseded_title',
        messageKey: 'notif_trip_updated_offer_superseded_body',
        params: { date: '2026-10-25' },
        read: false,
        createdAt: '2026-10-23T00:00:00Z',
      };

      const en = formatNotification(notif, createTranslator('en'));
      expect(en.title).toBe('Trip Updated & Offer Superseded');
      expect(en.message).toContain('2026-10-25');

      const mr = formatNotification(notif, createTranslator('mr'));
      expect(mr.title).toBe('सहल बदलली आणि ऑफर रद्द झाली');
      expect(mr.message).toContain('2026-10-25');

      const hi = formatNotification(notif, createTranslator('hi'));
      expect(hi.title).toBe('यात्रा अपडेट हुई और ऑफ़र निरस्त हुआ');
      expect(hi.message).toContain('2026-10-25');
    });

    it('returns null when there is no relatedBookingId', () => {
      const notifWithoutBooking: Notification = {
        id: 'a4',
        recipientUid: 'd1',
        type: 'verification',
        title: 'Verified',
        message: 'You are verified',
        read: false,
        createdAt: '2026-10-22T00:00:00Z',
      };

      expect(getNotificationActionHint(notifWithoutBooking, createTranslator('en'), 'driver')).toBeNull();
    });
  });
});
