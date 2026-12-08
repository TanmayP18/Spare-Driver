import {
  BookingActor,
  buildOfferAcceptanceUpdate,
  buildOfferRejectionUpdate,
  buildProposalUpdate,
  buildStandardAcceptanceUpdate,
  buildStatusUpdate,
  buildTripDetailsUpdate,
  canTransition,
  getEffectivePrice,
  getStandardAcceptancePrice,
  isChatWritable,
  isNegotiationOpen,
  resolveActor,
} from '../src/utils/bookingStateMachine';
import { Booking, BookingStatus, PriceOffer, StandardRateCard } from '../src/types';

const NOW = '2026-10-23T10:00:00.000Z';

const snapshot = { version: '1.0', dailyRateLocal: 800 } as StandardRateCard;

const base = (over: Partial<Booking> = {}): Booking => ({
  id: 'b1',
  customerId: 'cust',
  driverId: 'drv',
  date: '25 Oct 2026',
  startDate: '25 Oct 2026',
  endDate: '25 Oct 2026',
  startTime: '9:00 AM',
  durationHours: 8,
  pickupLocation: 'Kolhapur',
  serviceType: 'local_daily',
  estimatedRate: 800,
  indicativePrice: 800,
  rateCardSnapshot: snapshot,
  status: 'requested',
  ...over,
});

const offer = (over: Partial<PriceOffer> = {}): PriceOffer => ({
  id: 'o1',
  bookingId: 'b1',
  amount: 950,
  proposedBy: 'driver',
  status: 'pending',
  createdAt: NOW,
  ...over,
});

const ALL: BookingStatus[] = [
  'requested', 'negotiating', 'accepted', 'in_progress', 'completed',
  'cancelled_by_customer', 'cancelled_by_driver', 'rejected',
];

describe('canTransition: allowed table', () => {
  const allowed: Array<[BookingStatus, BookingStatus, BookingActor]> = [
    ['requested', 'negotiating', 'customer'],
    ['requested', 'negotiating', 'driver'],
    ['negotiating', 'negotiating', 'customer'],
    ['negotiating', 'negotiating', 'driver'],
    ['requested', 'accepted', 'driver'],
    ['requested', 'accepted', 'customer'],
    ['negotiating', 'accepted', 'driver'],
    ['negotiating', 'accepted', 'customer'],
    ['requested', 'rejected', 'driver'],
    ['negotiating', 'rejected', 'driver'],
    ['requested', 'cancelled_by_customer', 'customer'],
    ['negotiating', 'cancelled_by_customer', 'customer'],
    ['accepted', 'cancelled_by_customer', 'customer'],
    ['in_progress', 'cancelled_by_customer', 'customer'],
    ['accepted', 'cancelled_by_driver', 'driver'],
    ['in_progress', 'cancelled_by_driver', 'driver'],
    ['accepted', 'in_progress', 'driver'],
    ['accepted', 'in_progress', 'customer'],
    ['in_progress', 'completed', 'driver'],
    ['in_progress', 'completed', 'customer'],
  ];

  test.each(allowed)('%s -> %s by %s is allowed', (from, to, actor) => {
    expect(canTransition(from, to, actor)).toBe(true);
  });

  test('every other (from, to, actor) combination is rejected', () => {
    const allowedKeys = new Set(allowed.map(([f, t, a]) => `${f}|${t}|${a}`));
    for (const from of ALL) {
      for (const to of ALL) {
        for (const actor of ['customer', 'driver'] as BookingActor[]) {
          if (!allowedKeys.has(`${from}|${to}|${actor}`)) {
            expect({ from, to, actor, ok: canTransition(from, to, actor) }).toEqual({ from, to, actor, ok: false });
          }
        }
      }
    }
  });

  test('no backwards transitions and nothing leaves a final state', () => {
    expect(canTransition('in_progress', 'accepted', 'driver')).toBe(false);
    expect(canTransition('in_progress', 'negotiating', 'customer')).toBe(false);
    expect(canTransition('accepted', 'negotiating', 'driver')).toBe(false);
    expect(canTransition('completed', 'in_progress', 'driver')).toBe(false);
    for (const final of ['completed', 'rejected', 'cancelled_by_customer', 'cancelled_by_driver'] as BookingStatus[]) {
      for (const to of ALL) {
        expect(canTransition(final, to, 'driver')).toBe(false);
        expect(canTransition(final, to, 'customer')).toBe(false);
      }
    }
  });
});

describe('resolveActor', () => {
  test('derives the role from the authenticated uid', () => {
    expect(resolveActor(base(), 'drv')).toBe('driver');
    expect(resolveActor(base(), 'cust')).toBe('customer');
  });
  test('rejects non-participants and unauthenticated callers', () => {
    expect(() => resolveActor(base(), 'someone-else')).toThrow(/not a participant/);
    expect(() => resolveActor(base(), undefined)).toThrow(/signed in/);
  });
});

describe('isNegotiationOpen / isChatWritable', () => {
  test('open only for requested/negotiating with no agreed price', () => {
    expect(isNegotiationOpen(base({ status: 'requested' }))).toBe(true);
    expect(isNegotiationOpen(base({ status: 'negotiating', currentOffer: offer() }))).toBe(true);
    expect(isNegotiationOpen(base({ status: 'negotiating', agreedPrice: 900 }))).toBe(false);
    for (const s of ['accepted', 'in_progress', 'completed', 'rejected', 'cancelled_by_customer', 'cancelled_by_driver'] as BookingStatus[]) {
      expect(isNegotiationOpen(base({ status: s }))).toBe(false);
    }
  });
  test('legacy accepted booking without agreedPrice is closed to negotiation', () => {
    expect(isNegotiationOpen(base({ status: 'accepted', agreedPrice: undefined }))).toBe(false);
  });
  test('chat is writable until the booking reaches a final state', () => {
    expect(isChatWritable('requested')).toBe(true);
    expect(isChatWritable('accepted')).toBe(true);
    expect(isChatWritable('in_progress')).toBe(true);
    expect(isChatWritable('completed')).toBe(false);
    expect(isChatWritable('rejected')).toBe(false);
    expect(isChatWritable('cancelled_by_driver')).toBe(false);
  });
});

describe('Defect 1: accepting an offer preserves the original estimate and snapshot', () => {
  test('offer acceptance sets agreedPrice only; estimatedRate/indicativePrice/rateCardSnapshot untouched', () => {
    const b = base({ status: 'negotiating', currentOffer: offer(), negotiationHistory: [offer()] });
    const update = buildOfferAcceptanceUpdate(b, 'customer', NOW, 'o1');

    expect(update.status).toBe('awaiting_confirmation_payment');
    expect(update.escrowStatus).toBe('pending_payment');
    expect(update.agreedPrice).toBe(950);
    expect(update.agreedVia).toBe('negotiated');
    expect(update.agreedAt).toBe(NOW);
    expect(update).not.toHaveProperty('estimatedRate');
    expect(update).not.toHaveProperty('indicativePrice');
    expect(update).not.toHaveProperty('rateCardSnapshot');
    expect(update.currentOffer?.status).toBe('accepted');
    expect(update.negotiationHistory).toHaveLength(1);
    expect(update.negotiationHistory?.[0].status).toBe('accepted');
  });
});

describe('Defect 2: agreed price cannot change after acceptance', () => {
  const closedStatuses: BookingStatus[] = ['accepted', 'in_progress', 'completed', 'rejected', 'cancelled_by_customer', 'cancelled_by_driver'];

  test.each(closedStatuses)('proposal on %s booking is rejected', (status) => {
    const b = base({ status, agreedPrice: status === 'accepted' ? 800 : undefined });
    expect(() =>
      buildProposalUpdate(b, { offerId: 'o2', amount: 1200, actor: 'driver', actorName: 'D', nowIso: NOW })
    ).toThrow(/negotiation is closed/i);
  });

  test.each(closedStatuses)('accepting a leftover pending offer on %s booking is rejected', (status) => {
    const b = base({ status, currentOffer: offer(), negotiationHistory: [offer()] });
    expect(() => buildOfferAcceptanceUpdate(b, 'customer', NOW)).toThrow(/negotiation is closed/i);
  });

  test('a negotiating booking that already has agreedPrice cannot take a new offer or acceptance', () => {
    const b = base({ status: 'negotiating', agreedPrice: 900, currentOffer: offer({ amount: 1500 }) });
    expect(() => buildOfferAcceptanceUpdate(b, 'customer', NOW)).toThrow(/negotiation is closed/i);
    expect(() =>
      buildProposalUpdate(b, { offerId: 'o2', amount: 1500, actor: 'driver', actorName: 'D', nowIso: NOW })
    ).toThrow(/negotiation is closed/i);
  });

  test('standard acceptance cannot run twice', () => {
    const b = base({ status: 'accepted', agreedPrice: 800 });
    expect(() => buildStandardAcceptanceUpdate(b, 'driver', NOW)).toThrow();
  });
});

describe('Offer responses', () => {
  test('cannot accept or reject your own offer', () => {
    const b = base({ status: 'negotiating', currentOffer: offer({ proposedBy: 'driver' }) });
    expect(() => buildOfferAcceptanceUpdate(b, 'driver', NOW)).toThrow(/own proposed offer/);
    expect(() => buildOfferRejectionUpdate(b, 'driver')).toThrow(/own proposed offer/);
  });

  test('stale offer id is rejected', () => {
    const b = base({ status: 'negotiating', currentOffer: offer({ id: 'o2' }) });
    expect(() => buildOfferAcceptanceUpdate(b, 'customer', NOW, 'o1')).toThrow(/replaced/);
  });

  test('no pending offer means nothing to accept', () => {
    const b = base({ status: 'negotiating', currentOffer: offer({ status: 'rejected' }) });
    expect(() => buildOfferAcceptanceUpdate(b, 'customer', NOW)).toThrow(/no active pending offer/i);
  });

  test('rejection keeps status, keeps negotiation open, and records history', () => {
    const b = base({ status: 'negotiating', currentOffer: offer(), negotiationHistory: [offer()] });
    const update = buildOfferRejectionUpdate(b, 'customer', 'o1');
    expect(update).not.toHaveProperty('status');
    expect(update.currentOffer?.status).toBe('rejected');
    expect(update.negotiationHistory).toEqual([{ ...offer(), status: 'rejected' }]);
  });

  test('counter-proposal marks the previous offer countered and appends the new one', () => {
    const b = base({ status: 'negotiating', currentOffer: offer(), negotiationHistory: [offer()] });
    const update = buildProposalUpdate(b, { offerId: 'o2', amount: 900.4, actor: 'customer', actorName: 'C', note: ' ok ', nowIso: NOW });
    expect(update.status).toBe('negotiating');
    expect(update.currentOffer).toMatchObject({ id: 'o2', amount: 900, proposedBy: 'customer', status: 'pending', note: 'ok' });
    expect(update.negotiationHistory?.map((o) => [o.id, o.status])).toEqual([['o1', 'countered'], ['o2', 'pending']]);
    expect(update).not.toHaveProperty('agreedPrice');
  });

  test('proposal amount must be positive', () => {
    expect(() =>
      buildProposalUpdate(base(), { offerId: 'o2', amount: 0, actor: 'customer', actorName: 'C', nowIso: NOW })
    ).toThrow(/positive/);
  });
});

describe('Standard-rate acceptance', () => {
  test('uses indicativePrice and supersedes a pending offer, preserving history', () => {
    const pending = offer({ proposedBy: 'customer', amount: 700 });
    const b = base({ status: 'negotiating', indicativePrice: 850, estimatedRate: 850, currentOffer: pending, negotiationHistory: [pending] });
    const update = buildStandardAcceptanceUpdate(b, 'driver', NOW);
    expect(update).toMatchObject({ status: 'awaiting_confirmation_payment', escrowStatus: 'pending_payment', agreedPrice: 850, agreedVia: 'standard', agreedAt: NOW });
    expect(update.currentOffer?.status).toBe('superseded');
    expect(update.negotiationHistory).toEqual([{ ...pending, status: 'superseded' }]);
    expect(update).not.toHaveProperty('estimatedRate');
    expect(update).not.toHaveProperty('indicativePrice');
  });

  test('falls back to estimatedRate for legacy records without indicativePrice', () => {
    const b = base({ indicativePrice: undefined, estimatedRate: 1200 });
    expect(buildStandardAcceptanceUpdate(b, 'driver', NOW).agreedPrice).toBe(1200);
  });

  test('without a pending offer, offer fields are not touched', () => {
    const update = buildStandardAcceptanceUpdate(base(), 'driver', NOW);
    expect(update).not.toHaveProperty('currentOffer');
    expect(update).not.toHaveProperty('negotiationHistory');
  });

  test('only the driver can accept at the standard price', () => {
    expect(() => buildStandardAcceptanceUpdate(base(), 'customer', NOW)).toThrow(/Only the driver/);
  });

  test('rejects a booking with no usable standard price', () => {
    const b = base({ indicativePrice: undefined, estimatedRate: 0 });
    expect(() => buildStandardAcceptanceUpdate(b, 'driver', NOW)).toThrow(/no saved standard price/);
  });

  test('buildStatusUpdate routes acceptance through standard-rate rules', () => {
    expect(buildStatusUpdate(base(), 'accepted', 'driver', NOW)).toMatchObject({ status: 'awaiting_confirmation_payment', agreedPrice: 800 });
    expect(buildStatusUpdate(base({ status: 'accepted', agreedPrice: 800 }), 'in_progress', 'driver', NOW)).toEqual({ status: 'in_progress' });
    expect(() => buildStatusUpdate(base({ status: 'completed' }), 'in_progress', 'driver', NOW)).toThrow(/cannot move/);
  });

  test('buildStatusUpdate never moves to negotiating without a proposal', () => {
    for (const actor of ['customer', 'driver'] as const) {
      expect(() => buildStatusUpdate(base(), 'negotiating', actor, NOW)).toThrow(/price proposal/);
    }
  });
});

describe('Price helpers for legacy records (display only, never written back)', () => {
  test('getEffectivePrice prefers agreedPrice, then indicativePrice, then estimatedRate', () => {
    expect(getEffectivePrice(base({ agreedPrice: 950 }))).toBe(950);
    expect(getEffectivePrice(base({ agreedPrice: undefined, indicativePrice: 800, estimatedRate: 950 }))).toBe(800);
    expect(getEffectivePrice(base({ agreedPrice: undefined, indicativePrice: undefined, estimatedRate: 700 }))).toBe(700);
  });
  test('getStandardAcceptancePrice ignores non-positive values', () => {
    expect(getStandardAcceptancePrice({ indicativePrice: 0, estimatedRate: 650 })).toBe(650);
    expect(getStandardAcceptancePrice({})).toBeUndefined();
  });
});

describe('Trip details editing and pending offer superseding', () => {
  test('customer can edit permitted trip fields before acceptance', () => {
    const b = base({ status: 'requested', pickupLocation: 'Kothrud' });
    const update = buildTripDetailsUpdate(b, 'customer', { pickupLocation: 'Baner', distanceKm: 22 }, NOW);
    expect(update.pickupLocation).toBe('Baner');
    expect(update.distanceKm).toBe(22);
    expect(update.tripDetailsUpdatedAt).toBe(NOW);
  });

  test('driver cannot edit trip details', () => {
    const b = base({ status: 'requested' });
    expect(() => buildTripDetailsUpdate(b, 'driver', { pickupLocation: 'Baner' }, NOW)).toThrow(
      /Only the customer can edit/
    );
  });

  test('trip details are locked once accepted or in progress', () => {
    const accepted = base({ status: 'accepted', agreedPrice: 800 });
    expect(() => buildTripDetailsUpdate(accepted, 'customer', { pickupLocation: 'Baner' }, NOW)).toThrow(
      /Trip details are locked/
    );
  });

  test('editing trip details supersedes any active pending offer', () => {
    const pendingOffer = {
      id: 'off-1',
      bookingId: 'b-1',
      amount: 1100,
      proposedBy: 'driver' as const,
      status: 'pending' as const,
      createdAt: '2026-04-10T10:00:00.000Z',
    };
    const b = base({
      status: 'negotiating',
      currentOffer: pendingOffer,
      negotiationHistory: [pendingOffer],
    });

    const update = buildTripDetailsUpdate(b, 'customer', { destination: 'Hinjawadi Phase 3' }, NOW);
    expect(update.destination).toBe('Hinjawadi Phase 3');
    expect(update.currentOffer?.status).toBe('superseded');
    expect(update.negotiationHistory?.[0].status).toBe('superseded');
  });

  test('rejects uneditable or empty fields', () => {
    const b = base({ status: 'requested' });
    expect(() => buildTripDetailsUpdate(b, 'customer', { pickupLocation: '' }, NOW)).toThrow(/Pickup location is required/);
    expect(() => buildTripDetailsUpdate(b, 'customer', { durationHours: 6 } as any, NOW)).toThrow(/cannot be edited/);
  });
});
