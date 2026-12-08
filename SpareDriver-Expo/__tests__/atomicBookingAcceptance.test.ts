import {
  acceptAtStandardPrice,
  confirmDepositPayment,
  respondToOffer,
  proposePrice,
  findScheduleConflict,
  getDatesCoveredByInterval,
  HandlerError,
  CONFLICT_MESSAGE,
  ScheduleLockDoc,
} from '../functions/src/bookingHandlers';
import { Booking, ScheduleBlock } from '../src/types';
import { bookingToInterval } from '../src/utils/scheduleUtils';

// ============================================================================
// IN-MEMORY OCC TRANSACTIONAL FIRESTORE SIMULATOR
// Faithfully simulates Firestore's Optimistic Concurrency Control (OCC):
// If transaction A reads a document that transaction B updates before A commits,
// transaction A detects a version conflict and retries.
// ============================================================================

interface StoredDoc {
  data: Record<string, any>;
  version: number;
}

class MockFirestore {
  docs = new Map<string, StoredDoc>();

  doc(path: string) {
    const parts = path.split('/').filter(Boolean);
    const id = parts[parts.length - 1];
    return {
      id,
      path,
      collection: (subCol: string) => this.collection(`${path}/${subCol}`),
      get: async () => {
        const stored = this.docs.get(path);
        return {
          id,
          exists: !!stored,
          data: () => (stored ? { ...stored.data } : undefined),
        };
      },
      set: async (data: any) => {
        const current = this.docs.get(path);
        this.docs.set(path, {
          data: { ...data },
          version: (current?.version || 0) + 1,
        });
      },
      update: async (data: any) => {
        const current = this.docs.get(path);
        if (!current) throw new Error(`Document not found for update: ${path}`);
        this.docs.set(path, {
          data: { ...current.data, ...data },
          version: current.version + 1,
        });
      },
    };
  }

  collection(path: string) {
    return {
      doc: (id?: string) => {
        const docId = id || `auto_${Math.random().toString(36).substring(2, 9)}`;
        return this.doc(`${path}/${docId}`);
      },
      where: (field: string, op: string, val: any) => {
        return {
          collectionPath: path,
          filter: { field, op, val },
        };
      },
    };
  }

  async runTransaction<T>(updateFunction: (tx: any) => Promise<T>): Promise<T> {
    const maxRetries = 5;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const readVersions = new Map<string, number>();
      const stagedWrites = new Map<string, { type: 'set' | 'update'; data: any }>();

      const tx = {
        get: async (target: any) => {
          // If query
          if (target && target.collectionPath) {
            const { collectionPath, filter } = target;
            const matchingDocs: any[] = [];
            for (const [p, doc] of this.docs.entries()) {
              if (p.startsWith(`${collectionPath}/`) && p.split('/').length === collectionPath.split('/').length + 1) {
                if (filter.op === '==' && doc.data[filter.field] === filter.val) {
                  readVersions.set(p, doc.version);
                  matchingDocs.push({
                    id: p.split('/').pop()!,
                    data: () => ({ ...doc.data }),
                    exists: true,
                  });
                }
              }
            }
            return {
              docs: matchingDocs,
              size: matchingDocs.length,
              empty: matchingDocs.length === 0,
            };
          }

          // Document reference
          const path = target.path;
          const current = this.docs.get(path);
          readVersions.set(path, current ? current.version : 0);
          return {
            id: target.id,
            exists: !!current,
            data: () => (current ? { ...current.data } : undefined),
          };
        },

        set: (docRef: any, data: any) => {
          stagedWrites.set(docRef.path, { type: 'set', data: { ...data } });
        },

        update: (docRef: any, data: any) => {
          stagedWrites.set(docRef.path, { type: 'update', data: { ...data } });
        },
      };

      try {
        const result = await updateFunction(tx);

        // Commit phase: check for OCC version contention
        let hasConflict = false;
        for (const [readPath, readVer] of readVersions.entries()) {
          const liveDoc = this.docs.get(readPath);
          const liveVer = liveDoc ? liveDoc.version : 0;
          if (liveVer !== readVer) {
            hasConflict = true;
            break;
          }
        }

        if (hasConflict) {
          // Contention detected! Simulate OCC backoff and retry
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 10 + 5));
          continue; // Retry transaction
        }

        // Apply atomic staged writes
        for (const [writePath, writeOp] of stagedWrites.entries()) {
          const liveDoc = this.docs.get(writePath);
          if (writeOp.type === 'set') {
            this.docs.set(writePath, {
              data: { ...writeOp.data },
              version: (liveDoc?.version || 0) + 1,
            });
          } else {
            this.docs.set(writePath, {
              data: { ...(liveDoc?.data || {}), ...writeOp.data },
              version: (liveDoc?.version || 0) + 1,
            });
          }
        }

        return result;
      } catch (err) {
        if (err instanceof HandlerError) throw err;
        throw err;
      }
    }
    throw new HandlerError('failed-precondition', 'Transaction contention retry limit exceeded.');
  }
}

describe('Atomic Server-Side Booking Acceptance Suite (Deterministic Lock Architecture)', () => {
  let db: MockFirestore;
  const DRV = 'driver_101';
  const CUST = 'customer_201';
  const CUST2 = 'customer_202';

  const baseBooking = (id: string, overrides: Partial<Booking> = {}): Booking => ({
    id,
    customerId: CUST,
    customerName: 'Priya Sharma',
    driverId: DRV,
    date: '2026-10-25',
    startDate: '2026-10-25',
    endDate: '2026-10-25',
    startTime: '09:00 AM',
    durationHours: 8,
    pickupLocation: 'Kothrud, Pune',
    destination: 'Hinjawadi, Pune',
    serviceType: 'local_daily',
    tripType: 'local',
    indicativePrice: 800,
    estimatedRate: 800,
    status: 'requested',
    ...overrides,
  });

  beforeEach(() => {
    db = new MockFirestore();
    // Seed active verified driver
    db.docs.set(`users/${DRV}`, {
      data: {
        id: DRV,
        name: 'Suresh Patil',
        role: 'driver',
        status: 'active',
        verificationStatus: 'verified',
      },
      version: 1,
    });
  });

  describe('1. Valid Standard Acceptance', () => {
    test('assigned driver accepts pending request at standard price -> awaiting deposit, then customer confirms deposit atomically', async () => {
      db.docs.set('bookings/b1', { data: baseBooking('b1', { indicativePrice: 850 }), version: 1 });

      const acceptRes = await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b1' });
      expect(acceptRes).toMatchObject({
        status: 'awaiting_confirmation_payment',
        agreedPrice: 850,
        rejectedBookingIds: [],
      });
      expect(db.docs.get('bookings/b1')!.data.status).toBe('awaiting_confirmation_payment');
      expect(db.docs.get('blocks/booked_b1')).toBeUndefined();

      const payRes = await confirmDepositPayment(db as any, CUST, {
        bookingId: 'b1',
        paymentId: 'pay_test_std_1',
        paymentMode: 'razorpay_test_demo',
      });
      expect(payRes).toMatchObject({ status: 'accepted', agreedPrice: 850, rejectedBookingIds: [] });

      // Verify booking status, agreedPrice, and agreedVia
      const b1 = db.docs.get('bookings/b1')!.data;
      expect(b1.status).toBe('accepted');
      expect(b1.escrowStatus).toBe('held');
      expect(b1.agreedPrice).toBe(850);
      expect(b1.agreedVia).toBe('standard');

      // Verify deterministic schedule block written
      const block = db.docs.get('blocks/booked_b1')!.data;
      expect(block).toMatchObject({
        id: 'booked_b1',
        driverId: DRV,
        type: 'BOOKED',
        bookingId: 'b1',
        startDate: '2026-10-25',
        endDate: '2026-10-25',
      });

      // Verify deterministic schedule lock document updated
      const lock = db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-25`)!.data as ScheduleLockDoc;
      expect(lock).toBeDefined();
      expect(lock.activeIntervals).toHaveLength(1);
      expect(lock.activeIntervals[0].bookingId).toBe('b1');
      expect(lock.version).toBe(1);
    });
  });

  describe('2. Caller Authentication & Assignment Authorization', () => {
    test('unauthenticated caller is rejected with unauthenticated code', async () => {
      db.docs.set('bookings/b1', { data: baseBooking('b1'), version: 1 });

      await expect(acceptAtStandardPrice(db as any, undefined, { bookingId: 'b1' })).rejects.toMatchObject({
        code: 'unauthenticated',
      });
    });

    test('driver attempting to accept another driver booking is rejected with permission-denied', async () => {
      db.docs.set('bookings/b1', { data: baseBooking('b1'), version: 1 });

      await expect(acceptAtStandardPrice(db as any, 'driver_intruder_999', { bookingId: 'b1' })).rejects.toMatchObject({
        code: 'permission-denied',
      });
    });

    test('customer attempting to accept booking as driver is rejected with permission-denied', async () => {
      db.docs.set('bookings/b1', { data: baseBooking('b1'), version: 1 });

      await expect(acceptAtStandardPrice(db as any, CUST, { bookingId: 'b1' })).rejects.toMatchObject({
        code: 'permission-denied',
      });
    });
  });

  describe('3. Concurrency Protection & Mutual Exclusion (Race Condition Eliminated)', () => {
    test('two concurrent acceptances for overlapping trips: exactly ONE succeeds, other rejected', async () => {
      // Two requests for overlapping time slots on 2026-10-25:
      // b1: 09:00 AM (8 hrs -> ends 05:00 PM)
      // b2: 01:00 PM (8 hrs -> ends 09:00 PM)
      db.docs.set('bookings/b1', { data: baseBooking('b1', { startTime: '09:00 AM', durationHours: 8 }), version: 1 });
      db.docs.set('bookings/b2', { data: baseBooking('b2', { customerId: CUST2, startTime: '01:00 PM', durationHours: 8 }), version: 1 });

      // Driver accepts both pending requests (-> awaiting_confirmation_payment)
      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b1' });
      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b2' });

      // Fire both deposit confirmations concurrently (OCC race)
      const results = await Promise.allSettled([
        confirmDepositPayment(db as any, CUST, {
          bookingId: 'b1',
          paymentId: 'pay_race_1',
          paymentMode: 'razorpay_test_demo',
        }),
        confirmDepositPayment(db as any, CUST2, {
          bookingId: 'b2',
          paymentId: 'pay_race_2',
          paymentMode: 'razorpay_test_demo',
        }),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      // Exactly ONE must succeed and exactly ONE must fail
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      // Verify final status in Firestore: exactly one accepted, other rejected
      const s1 = db.docs.get('bookings/b1')!.data.status;
      const s2 = db.docs.get('bookings/b2')!.data.status;
      const statuses = [s1, s2].sort();
      expect(statuses).toEqual(['accepted', 'rejected']);

      // Verify schedule lock has only ONE active interval
      const lock = db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-25`)!.data as ScheduleLockDoc;
      expect(lock.activeIntervals).toHaveLength(1);
    });

    test('two NON-overlapping bookings on the same date both succeed', async () => {
      // b_morning: 08:00 AM (4 hrs -> ends 12:00 PM)
      // b_evening: 04:00 PM (4 hrs -> ends 08:00 PM)
      db.docs.set('bookings/b_morning', { data: baseBooking('b_morning', { startTime: '08:00 AM', durationHours: 4 }), version: 1 });
      db.docs.set('bookings/b_evening', { data: baseBooking('b_evening', { customerId: CUST2, startTime: '04:00 PM', durationHours: 4 }), version: 1 });

      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_morning' });
      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_evening' });

      const resMorning = await confirmDepositPayment(db as any, CUST, {
        bookingId: 'b_morning',
        paymentId: 'pay_morning',
        paymentMode: 'razorpay_test_demo',
      });
      const resEvening = await confirmDepositPayment(db as any, CUST2, {
        bookingId: 'b_evening',
        paymentId: 'pay_evening',
        paymentMode: 'razorpay_test_demo',
      });

      expect(resMorning.agreedPrice).toBe(800);
      expect(resEvening.agreedPrice).toBe(800);

      expect(db.docs.get('bookings/b_morning')!.data.status).toBe('accepted');
      expect(db.docs.get('bookings/b_evening')!.data.status).toBe('accepted');

      // Verify schedule lock contains BOTH intervals
      const lock = db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-25`)!.data as ScheduleLockDoc;
      expect(lock.activeIntervals).toHaveLength(2);
    });
  });

  describe('4. Schedule Conflicts with Blocks & Accepted Bookings', () => {
    test('acceptance fails when an accepted booking already exists for an overlapping time', async () => {
      // Existing accepted booking on schedule lock
      db.docs.set(`drivers/${DRV}/schedule_locks/2026-10-25`, {
        data: {
          driverId: DRV,
          date: '2026-10-25',
          activeIntervals: [
            {
              bookingId: 'prior_accepted',
              startMs: new Date('2026-10-25T09:00:00Z').getTime(),
              endMs: new Date('2026-10-25T17:00:00Z').getTime(),
              startTime: '09:00 AM',
              endTime: '05:00 PM',
              status: 'accepted',
            },
          ],
          version: 1,
          updatedAt: '2026-10-24T00:00:00Z',
        },
        version: 1,
      });

      db.docs.set('bookings/b_conflict', {
        data: baseBooking('b_conflict', { startTime: '01:00 PM', durationHours: 4 }),
        version: 1,
      });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_conflict' })).rejects.toMatchObject({
        code: 'failed-precondition',
        message: CONFLICT_MESSAGE,
      });

      expect(db.docs.get('bookings/b_conflict')!.data.status).toBe('requested');
    });

    test('acceptance fails when driver has a conflicting schedule block in /blocks', async () => {
      db.docs.set('blocks/block_personal_leave', {
        data: {
          id: 'block_personal_leave',
          driverId: DRV,
          type: 'UNAVAILABLE',
          date: '2026-10-25',
          startDate: '2026-10-25',
          endDate: '2026-10-25',
          startTime: '10:00 AM',
          endTime: '02:00 PM',
        },
        version: 1,
      });

      db.docs.set('bookings/b1', { data: baseBooking('b1', { startTime: '09:00 AM', durationHours: 8 }), version: 1 });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b1' })).rejects.toMatchObject({
        code: 'failed-precondition',
        message: CONFLICT_MESSAGE,
      });
    });
  });

  describe('5. Multi-Day & Cross-Midnight Trips', () => {
    test('cross-midnight trip locks both calendar dates and blocks overlapping morning trip on day 2', async () => {
      // Trip 1: 2026-10-25 10:00 PM (8 hrs) -> ends 2026-10-26 06:00 AM
      db.docs.set('bookings/b_overnight', {
        data: baseBooking('b_overnight', {
          date: '2026-10-25',
          startDate: '2026-10-25',
          startTime: '10:00 PM',
          durationHours: 8,
        }),
        version: 1,
      });

      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_overnight' });
      await confirmDepositPayment(db as any, CUST, {
        bookingId: 'b_overnight',
        paymentId: 'pay_overnight',
        paymentMode: 'razorpay_test_demo',
      });

      // Verify BOTH schedule lock documents were created
      expect(db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-25`)).toBeDefined();
      expect(db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-26`)).toBeDefined();

      // Trip 2: Starts 2026-10-26 04:00 AM (overlaps with overnight trip until 06:00 AM)
      db.docs.set('bookings/b_day2_morning', {
        data: baseBooking('b_day2_morning', {
          date: '2026-10-26',
          startDate: '2026-10-26',
          endDate: '2026-10-26',
          startTime: '04:00 AM',
          durationHours: 4,
        }),
        version: 1,
      });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_day2_morning' })).rejects.toMatchObject({
        code: 'failed-precondition',
        message: CONFLICT_MESSAGE,
      });
    });

    test('multi-day trip (3 days) locks all touched dates and rejects single-day trip on intermediate day', async () => {
      // Multi-day trip: 2026-10-25 to 2026-10-27
      db.docs.set('bookings/b_multi', {
        data: baseBooking('b_multi', {
          date: '2026-10-25',
          startDate: '2026-10-25',
          endDate: '2026-10-27',
          durationHours: 72,
        }),
        version: 1,
      });

      await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_multi' });
      await confirmDepositPayment(db as any, CUST, {
        bookingId: 'b_multi',
        paymentId: 'pay_multi',
        paymentMode: 'razorpay_test_demo',
      });

      // Locks for Oct 25, 26, 27 must all exist
      expect(db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-25`)).toBeDefined();
      expect(db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-26`)).toBeDefined();
      expect(db.docs.get(`drivers/${DRV}/schedule_locks/2026-10-27`)).toBeDefined();

      // Intermediate day request: 2026-10-26
      db.docs.set('bookings/b_inter', {
        data: baseBooking('b_inter', {
          date: '2026-10-26',
          startDate: '2026-10-26',
          endDate: '2026-10-26',
          startTime: '10:00 AM',
          durationHours: 4,
        }),
        version: 1,
      });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_inter' })).rejects.toMatchObject({
        code: 'failed-precondition',
        message: CONFLICT_MESSAGE,
      });
    });
  });

  describe('6. Stale Booking Status & Suspended Driver Guards', () => {
    test('attempting to accept a cancelled or already completed booking is refused', async () => {
      db.docs.set('bookings/b_cancelled', {
        data: baseBooking('b_cancelled', { status: 'cancelled_by_customer' }),
        version: 1,
      });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b_cancelled' })).rejects.toMatchObject({
        code: 'failed-precondition',
      });
    });

    test('suspended driver is strictly prohibited from accepting bookings', async () => {
      db.docs.set(`users/${DRV}`, {
        data: { id: DRV, role: 'driver', status: 'suspended', verificationStatus: 'verified' },
        version: 2,
      });

      db.docs.set('bookings/b1', { data: baseBooking('b1'), version: 1 });

      await expect(acceptAtStandardPrice(db as any, DRV, { bookingId: 'b1' })).rejects.toMatchObject({
        code: 'failed-precondition',
        message: expect.stringContaining('suspended'),
      });
    });
  });

  describe('7. Offer Negotiation & Superseded Offer Rejection', () => {
    test('counter-party accepts pending offer with agreedPrice locked and system messages posted', async () => {
      const offer = {
        id: 'offer_99',
        bookingId: 'b_neg',
        amount: 1100,
        proposedBy: 'driver' as const,
        status: 'pending' as const,
        createdAt: '2026-10-24T10:00:00Z',
      };

      db.docs.set('bookings/b_neg', {
        data: baseBooking('b_neg', {
          status: 'negotiating',
          currentOffer: offer,
          negotiationHistory: [offer],
        }),
        version: 1,
      });

      // Customer accepts driver's offer
      const res = await respondToOffer(db as any, CUST, {
        bookingId: 'b_neg',
        response: 'accept',
        offerId: 'offer_99',
        actorName: 'Priya',
      });

      expect(res).toMatchObject({ status: 'awaiting_confirmation_payment', agreedPrice: 1100 });
      const pendingDoc = db.docs.get('bookings/b_neg')!.data;
      expect(pendingDoc.status).toBe('awaiting_confirmation_payment');
      expect(pendingDoc.agreedPrice).toBe(1100);
      expect(pendingDoc.agreedVia).toBe('negotiated');

      const paidRes = await confirmDepositPayment(db as any, CUST, {
        bookingId: 'b_neg',
        paymentId: 'pay_offer_99',
        paymentMode: 'razorpay_test_demo',
      });
      expect(paidRes).toMatchObject({ status: 'accepted', agreedPrice: 1100 });
      const updated = db.docs.get('bookings/b_neg')!.data;
      expect(updated.status).toBe('accepted');
    });

    test('attempting to accept a superseded, rejected, or non-matching offer is rejected', async () => {
      const supersededOffer = {
        id: 'offer_old',
        bookingId: 'b_neg',
        amount: 900,
        proposedBy: 'driver' as const,
        status: 'superseded' as const,
        createdAt: '2026-10-24T09:00:00Z',
      };

      db.docs.set('bookings/b_neg', {
        data: baseBooking('b_neg', {
          status: 'negotiating',
          currentOffer: supersededOffer,
        }),
        version: 1,
      });

      await expect(
        respondToOffer(db as any, CUST, {
          bookingId: 'b_neg',
          response: 'accept',
          offerId: 'offer_old',
        })
      ).rejects.toMatchObject({
        code: 'failed-precondition',
      });
    });

    test('driver cannot accept their own offer (must be accepted by counter-party)', async () => {
      const driverOffer = {
        id: 'offer_drv',
        bookingId: 'b_neg',
        amount: 1000,
        proposedBy: 'driver' as const,
        status: 'pending' as const,
        createdAt: '2026-10-24T09:00:00Z',
      };

      db.docs.set('bookings/b_neg', {
        data: baseBooking('b_neg', {
          status: 'negotiating',
          currentOffer: driverOffer,
        }),
        version: 1,
      });

      await expect(
        respondToOffer(db as any, DRV, {
          bookingId: 'b_neg',
          response: 'accept',
          offerId: 'offer_drv',
        })
      ).rejects.toMatchObject({
        code: 'failed-precondition',
      });
    });
  });

  describe('8. Idempotent Retries after Uncertain Response', () => {
    test('re-attempting acceptance on already accepted booking returns success without conflict', async () => {
      db.docs.set('bookings/b1', {
        data: baseBooking('b1', { status: 'accepted', agreedPrice: 800, agreedVia: 'standard' }),
        version: 1,
      });

      const res = await acceptAtStandardPrice(db as any, DRV, { bookingId: 'b1' });

      expect(res).toMatchObject({
        agreedPrice: 800,
        alreadyAccepted: true,
        rejectedBookingIds: [],
      });
    });
  });
});
