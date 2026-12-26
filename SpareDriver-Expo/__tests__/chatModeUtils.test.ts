import * as fs from 'fs';
import * as path from 'path';
import type { Booking } from '../src/types';
import { translations } from '../src/i18n/translations';
import { ChatService } from '../src/services/chatService';
import {
  buildConfirmedTermsSummary,
  canRespondToFareOffer,
  canSendFareOffer,
  getChatEntryButtonMode,
  getChatEntryLabelKey,
  getChatPhase,
  getCoordinationQuickReplies,
  isFareOfferMessage,
  resolveChatStatus,
} from '../src/utils/chatModeUtils';
import { buildStandardAcceptanceUpdate } from '../src/utils/bookingStateMachine';

const mockStore = new Map<string, any>();
const mockTxUpdate = jest.fn((ref: any, updates: any) => {
  mockStore.set(ref.path, { ...mockStore.get(ref.path), ...updates });
});
const mockSetDoc = jest.fn(async (ref: any, data: any) => {
  mockStore.set(ref.path, data);
});
const mockSnap = (ref: any) => ({
  exists: () => mockStore.has(ref.path),
  data: () => mockStore.get(ref.path),
  id: ref.id,
});

jest.mock('@react-native-firebase/firestore', () => {
  let nextId = 0;
  return {
    getFirestore: jest.fn(() => ({})),
    collection: (_db: any, ...segments: string[]) => ({ collPath: segments.join('/') }),
    doc: (first: any, ...segments: string[]) => {
      if (first?.collPath) {
        const id = segments[0] ?? `auto_${++nextId}`;
        return { id, path: `${first.collPath}/${id}` };
      }
      return { id: segments[segments.length - 1], path: segments.join('/') };
    },
    getDoc: async (ref: any) => mockSnap(ref),
    setDoc: (ref: any, data: any) => mockSetDoc(ref, data),
    updateDoc: jest.fn(),
    getDocs: jest.fn(async () => ({ empty: true, size: 0, docs: [] })),
    query: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    onSnapshot: jest.fn(),
    writeBatch: jest.fn(),
    deleteDoc: jest.fn(),
    runTransaction: async (_db: any, fn: any) =>
      fn({ get: async (ref: any) => mockSnap(ref), update: mockTxUpdate, set: jest.fn() }),
  };
});

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: { uid: 'cust_1' } })),
}));

const NOW = new Date('2026-12-20T06:00:00Z');

const booking = (overrides: Partial<Booking> = {}): Booking =>
  ({
    id: 'b1',
    customerId: 'cust_1',
    driverId: 'drv_1',
    date: '2027-01-10',
    startDate: '2027-01-10',
    endDate: '2027-01-12',
    startTime: '09:00 AM',
    durationHours: 8,
    pickupLocation: 'Pune',
    serviceType: 'daily',
    tripType: 'outstation',
    estimatedRate: 3000,
    indicativePrice: 3000,
    status: 'negotiating',
    ...overrides,
  }) as Booking;

const pendingOffer = {
  id: 'offer_1',
  bookingId: 'b1',
  amount: 2800,
  proposedBy: 'driver' as const,
  status: 'pending' as const,
  createdAt: '2026-12-19T10:00:00Z',
};

const PRE_ACCEPT = ['pending', 'requested', 'negotiating'];
const LOCKED = ['awaiting_confirmation_payment', 'accepted', 'confirmed', 'in_progress'];
const CLOSED = [
  'completed',
  'cancelled',
  'cancelled_by_customer',
  'cancelled_by_driver',
  'declined',
  'rejected',
  'expired',
];

describe('chat phase', () => {
  test.each([
    ...PRE_ACCEPT.map((s) => [s, 'negotiation', 'negotiate', 'chatAndNegotiate']),
    ...LOCKED.map((s) => [s, 'coordination', 'coordinate', 'chatTripChat']),
    ...CLOSED.map((s) => [s, 'closed', 'history', 'chatViewHistory']),
  ])('%s is %s', (status, phase, mode, label) => {
    expect(getChatPhase(status)).toBe(phase);
    expect(canSendFareOffer(status)).toBe(phase === 'negotiation');
    expect(canRespondToFareOffer(status)).toBe(phase === 'negotiation');
    expect(getChatEntryButtonMode(status)).toBe(mode);
    expect(getChatEntryLabelKey(status)).toBe(label);
  });

  test('unknown or missing statuses never open offers', () => {
    expect(getChatPhase(undefined)).toBe('closed');
    expect(getChatPhase('something_new')).toBe('closed');
  });

  test('resolveChatStatus handles lapsed dates and legacy agreed records', () => {
    expect(resolveChatStatus(booking(), NOW)).toBe('negotiating');
    expect(
      resolveChatStatus(booking({ date: '2026-12-01', startDate: '2026-12-01', endDate: '2026-12-02' }), NOW),
    ).toBe('expired');
    expect(resolveChatStatus(booking({ agreedPrice: 3000 }), NOW)).toBe('accepted');
  });

  test('isFareOfferMessage covers every offer type and priced chat messages', () => {
    expect(isFareOfferMessage({ type: 'price_offer', offerAmount: 1 })).toBe(true);
    expect(isFareOfferMessage({ type: 'offer_countered', offerAmount: 1 })).toBe(true);
    expect(isFareOfferMessage({ type: 'offer_rejected' })).toBe(true);
    expect(isFareOfferMessage({ type: 'chat', offerAmount: 500 })).toBe(true);
    expect(isFareOfferMessage({ type: 'chat' })).toBe(false);
    expect(isFareOfferMessage({ type: 'offer_accepted', offerAmount: 1 })).toBe(false);
  });
});

describe('buildConfirmedTermsSummary', () => {
  const v25 = {
    status: 'accepted' as const,
    agreedPrice: 3000,
    escrowStatus: 'held' as const,
    confirmationDepositAmount: 210,
    platformFeeAmount: 10,
    driverSettlementAmount: 200,
  };

  test('V2.5 booking: 210 = 200 advance + 10 fee', () => {
    expect(buildConfirmedTermsSummary(booking(v25), NOW)).toEqual({
      hasAgreedTerms: true,
      confirmedFare: 3000,
      advancePaid: 200,
      isAdvancePaid: true,
      remainingBalance: 2800,
      showPaymentSplit: true,
      formattedDateRange: '10 Jan 2027 - 12 Jan 2027',
      tripTypeLabel: 'outstation',
      isExtended: false,
      canExtendTrip: true,
    });
  });

  test('legacy booking keeps its stored 190 advance', () => {
    const terms = buildConfirmedTermsSummary(
      booking({ ...v25, confirmationDepositAmount: 200, driverSettlementAmount: 190 }),
      NOW,
    );
    expect(terms.advancePaid).toBe(190);
    expect(terms.remainingBalance).toBe(2810);
  });

  test('approved extension raises the fare and balance, not the advance', () => {
    const terms = buildConfirmedTermsSummary(
      booking({
        ...v25,
        status: 'in_progress',
        agreedPrice: 4000,
        endDate: '2027-01-13',
        extensionHistory: [
          {
            previousEndDate: '2027-01-12',
            newEndDate: '2027-01-13',
            addedDays: 1,
            addedAmount: 1000,
            previousTotalAmount: 3000,
            newTotalAmount: 4000,
          } as any,
        ],
      }),
      NOW,
    );
    expect(terms).toMatchObject({
      confirmedFare: 4000,
      advancePaid: 200,
      remainingBalance: 3800,
      isExtended: true,
      formattedDateRange: '10 Jan 2027 - 13 Jan 2027',
    });
  });

  test('the advance is not called paid before the deposit goes through', () => {
    const terms = buildConfirmedTermsSummary(
      booking({ ...v25, status: 'awaiting_confirmation_payment', escrowStatus: 'pending_payment' }),
      NOW,
    );
    expect(terms).toMatchObject({ advancePaid: 200, isAdvancePaid: false, canExtendTrip: false });
  });

  test('completed trips show the settled balance; cancelled trips hide the split', () => {
    const completed = buildConfirmedTermsSummary(
      booking({ ...v25, status: 'completed', finalSettlement: { balancePayableToDriver: 3100 } as any }),
      NOW,
    );
    expect(completed.remainingBalance).toBe(3100);
    expect(completed.canExtendTrip).toBe(false);
    expect(
      buildConfirmedTermsSummary(booking({ ...v25, status: 'cancelled_by_customer' }), NOW).showPaymentSplit,
    ).toBe(false);
  });

  test('old accepted bookings without an agreed price still pin their terms', () => {
    expect(buildConfirmedTermsSummary(booking({ status: 'accepted' }), NOW)).toMatchObject({
      hasAgreedTerms: true,
      confirmedFare: 3000,
    });
  });

  test('single-day trips and declined requests', () => {
    const terms = buildConfirmedTermsSummary(
      booking({ status: 'rejected', tripType: 'local', endDate: '2027-01-10' }),
      NOW,
    );
    expect(terms.formattedDateRange).toBe('10 Jan 2027');
    expect(terms.tripTypeLabel).toBe('localWithinCity');
    expect(terms.hasAgreedTerms).toBe(false);
  });
});

test('quick replies differ by role and are translated', () => {
  const customer = getCoordinationQuickReplies('customer');
  const driver = getCoordinationQuickReplies('driver');
  expect(customer).toHaveLength(4);
  expect(driver).toHaveLength(4);
  expect(customer.filter((k) => driver.includes(k))).toEqual([]);
  for (const key of [...customer, ...driver]) {
    const { en, mr, hi } = translations[key];
    expect(en && mr && hi).toBeTruthy();
    expect(new Set([en, mr, hi]).size).toBe(3);
  }
});

describe('service lock', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  const locked = { code: 'negotiation_locked_after_accept' };

  test.each(['awaiting_confirmation_payment', 'accepted', 'in_progress', 'completed'] as const)(
    'rejects propose, accept, reject and counter on a %s booking',
    async (status) => {
      mockStore.set('bookings/b1', booking({ status, currentOffer: pendingOffer }));
      await expect(
        ChatService.proposePrice({ bookingId: 'b1', amount: 2500, proposedBy: 'customer', proposedByName: 'A' }),
      ).rejects.toMatchObject(locked);
      for (const response of ['accept', 'reject', 'counter'] as const) {
        await expect(
          ChatService.respondToOffer({
            bookingId: 'b1',
            response,
            responderRole: 'customer',
            responderName: 'A',
            counterAmount: 2500,
          }),
        ).rejects.toMatchObject(locked);
      }
      expect(mockTxUpdate).not.toHaveBeenCalled();
      expect(mockSetDoc).not.toHaveBeenCalled();
    },
  );

  test('sendMessage blocks offers but allows logistics text after acceptance', async () => {
    mockStore.set('bookings/b1', booking({ status: 'accepted', agreedPrice: 3000 }));
    const base = { bookingId: 'b1', senderRole: 'customer' as const, senderName: 'A' };
    await expect(
      ChatService.sendMessage({ ...base, text: 'offer', type: 'price_offer', offerAmount: 2500 }),
    ).rejects.toMatchObject(locked);
    await expect(ChatService.sendMessage({ ...base, text: 'offer', offerAmount: 2500 })).rejects.toMatchObject(
      locked,
    );
    await expect(ChatService.sendMessage({ ...base, text: 'At the main gate' })).resolves.toMatchObject({
      type: 'chat',
    });
  });

  test('sendMessage is closed once the trip is over', async () => {
    mockStore.set('bookings/b1', booking({ status: 'completed' }));
    await expect(
      ChatService.sendMessage({ bookingId: 'b1', senderRole: 'customer', senderName: 'A', text: 'hi' }),
    ).rejects.toMatchObject({ code: 'chat_closed' });
  });

  test('a driver without Outstation clearance cannot have an Outstation offer accepted', async () => {
    mockStore.set('bookings/b1', booking());
    mockStore.set('users/drv_1', { role: 'driver' });
    await expect(
      ChatService.respondToOffer({
        bookingId: 'b1',
        response: 'accept',
        responderRole: 'customer',
        responderName: 'Asha',
      }),
    ).rejects.toMatchObject({ code: 'outstation_unlock_required' });
    expect(mockTxUpdate).not.toHaveBeenCalled();
  });

  test('accepting an offer before the lock stores the 210 = 200 + 10 split', async () => {
    mockStore.set('users/drv_1', { role: 'driver', outstationFastTrackApproved: true });
    mockStore.set('bookings/b1', booking({ currentOffer: pendingOffer, negotiationHistory: [pendingOffer] }));
    await ChatService.respondToOffer({
      bookingId: 'b1',
      response: 'accept',
      responderRole: 'customer',
      responderName: 'A',
    });
    expect(mockStore.get('bookings/b1')).toMatchObject({
      status: 'awaiting_confirmation_payment',
      agreedPrice: 2800,
      confirmationDepositAmount: 210,
      driverSettlementAmount: 200,
      platformFeeAmount: 10,
      collectFromCustomerAmount: 2600,
    });
  });

  test('standard acceptance supersedes a lingering offer', () => {
    const update = buildStandardAcceptanceUpdate(
      booking({ currentOffer: pendingOffer, negotiationHistory: [pendingOffer] }),
      'driver',
      NOW.toISOString(),
    );
    expect(update.currentOffer?.status).toBe('superseded');
    expect(update.negotiationHistory?.map((o) => o.status)).toEqual(['superseded']);
  });
});

test('firestore.rules gate offer messages by booking phase', () => {
  const rules = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8').replace(/\s+/g, ' ');
  expect(rules).toContain(
    "(type in ['price_offer', 'offer_countered', 'offer_rejected'] && b.status in ['requested', 'negotiating']",
  );
  expect(rules).toContain("type in ['chat', 'system'] && !('offerAmount' in msg)");
  expect(rules).toContain('&& messageAllowedInPhase(request.resource.data,');
});
