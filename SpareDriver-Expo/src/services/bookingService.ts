import { CustomerService } from './customerService';
import { DriverService } from './driverService';
import { NotificationService } from './notificationService';
import { ReportService } from './reportService';
import { OutstationGateService } from './outstationGateService';
import { TripCreditService } from './tripCreditService';
import { TravelCompanyService } from './travelCompanyService';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  getDocsFromServer,
  doc, 
  setDoc, 
  updateDoc, 
  getDoc, 
  query, 
  where, 
  writeBatch,
  runTransaction,
  deleteDoc,
  onSnapshot
} from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';
import { Booking, PrivateTripDetails, ScheduleBlock, StandardRateCard, TripLocation } from '../types';
import { 
  createTimeInterval, 
  hasIntervalOverlap, 
  checkBookingConflict, 
  bookingToInterval, 
  formatIsoToDisplay 
} from '../utils/scheduleUtils';
import { withTimeout } from '../utils/async';
import { RateCardService } from './rateCardService';
import { getCanonicalBookingStatus, resolveBookingDepositBreakdown } from '../utils/pricingUtils';
import {
  BookingRuleError,
  MAX_REPLACEMENT_ATTEMPTS,
  buildDepositPaymentConfirmationUpdate,
  buildMidTripCancelConfirmation,
  buildMidTripCancelRequest,
  buildMidTripSafetyEscalationCancel,
  buildStatusUpdate,
  buildTripDetailsUpdate,
  calculateCustomerCancellationMetrics,
  isNegotiationOpen,
  occupiesDriverSchedule,
  resolveActor,
  buildTripStartRequest,
  buildTripStartConfirmation,
  buildSafetyConcernReport,
  buildTripCompletionRequest,
  buildTripCompletionConfirmation,
  buildPreTripCustomerConfirmation,
  buildDriverSafeArrivalCheckIn,
} from '../utils/bookingStateMachine';
import {
  breakdownForRequest,
  findDuplicateRequest,
  isUncertainWriteError,
  priceForRequest,
  stripUndefined,
  validateBookingRequestInput,
} from '../utils/bookingRequest';
import { bookingLocationFields, privateTripDocument } from '../utils/locationUtils';
import { FEATURES } from '../config/features';
import { CustomerTripStats, isActiveBooking, isBookingExpired, summarizeCustomerTrips } from '../utils/bookingLifecycleUtils';
import { LOYALTY_WAIVER_REASON, evaluateCustomerLoyalty } from '../utils/retentionAndLoyaltyUtils';
import {
  TRAVEL_VOLUME_WAIVER_REASON,
  evaluateTravelVolumeWaiver,
  hasOverlappingFleetVehicleBooking,
} from '../utils/travelCompanyUtils';
import { summarizeDriverTripActivity } from '../utils/reputationEngine';
import { canEndTripToday, canStartTripToday } from '../utils/tripDateGateUtils';
import {
  buildTripExtensionRequest,
  calculateTripExtensionQuote,
  hasDriverDateConflict,
  resolveBookingStartEndIso,
} from '../utils/tripExtensionUtils';
import { PostTripHandover, TripExtensionHistoryEntry } from '../types';
import { buildFinalSettlementSnapshot, resolveStartOdometerKm } from '../utils/liveTripMeterUtils';
import { MAX_EXTERIOR_PHOTOS, validateEndOdometer } from '../utils/postTripHandoverUtils';
import {
  PreTripHandoverDraft,
  getPreTripPhotoUris,
  isWithinInlinePhotoBudget,
  validatePreTripHandoverV25,
} from '../utils/safetySuiteUtils';
import { canDriverAcceptBookingMode, generateDropoffOtp, validateCarDropPostTripSubmission } from '../utils/bookingModeUtils';

export { getCanonicalBookingStatus };

const BOOKING_WRITE_TIMEOUT_MS = 12_000;

export interface CreateBookingOptions {
  requestId?: string;
  trip?: { pickup: TripLocation; stops?: TripLocation[]; destination?: TripLocation };
  onStatus?: (status: 'confirming') => void;
  writeTimeoutMs?: number;
}

export interface TripDetailsChanges {
  pickup?: TripLocation;
  stops?: TripLocation[];
  destination?: TripLocation;
  additionalRequirements?: string;
  distanceKm?: number;
}

function pickTripExtras(changes: TripDetailsChanges): Partial<Booking> {
  const out: Partial<Booking> = {};
  if (changes.additionalRequirements !== undefined) out.additionalRequirements = changes.additionalRequirements.trim();
  if (changes.distanceKm !== undefined) out.distanceKm = changes.distanceKm;
  return out;
}

/**
 * Recursively strips all undefined properties from objects to prevent
 * Firestore set/update crashes ("Unsupported field value: undefined").
 */
export function sanitizeForFirestore<T extends Record<string, any>>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeForFirestore(item)) as any;
  }
  const sanitized: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) {
      continue;
    } else if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      sanitized[key] = sanitizeForFirestore(val);
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized as T;
}

export function healBookingStatus(b: Booking): Booking {
  if (b.status === 'negotiating' && (b.agreedPrice !== undefined && b.agreedPrice !== null || b.currentOffer?.status === 'accepted')) {
    const healedStatus = b.escrowStatus === 'pending_payment' ? 'awaiting_confirmation_payment' : 'accepted';
    b.status = healedStatus;
    try {
      const db = getFirestore();
      updateDoc(doc(db, 'bookings', b.id), { status: healedStatus }).catch(() => {});
    } catch {}
  }
  return b;
}

export const BookingService = {
  /**
   * Realtime list of the user's bookings (customer: customerId, driver:
   * driverId). Used to keep local trip reminders in sync. Returns unsubscribe.
   */
  subscribeToUserBookings: (
    uid: string,
    role: 'customer' | 'driver',
    onBookings: (bookings: Booking[]) => void,
    onError?: () => void
  ): (() => void) => {
    try {
      const db = getFirestore();
      const field = role === 'driver' ? 'driverId' : 'customerId';
      const q = query(collection(db, 'bookings'), where(field, '==', uid));
      return onSnapshot(
        q,
        (snap) => {
          if (!snap) return;
          onBookings(snap.docs.map((d: any) => healBookingStatus({ ...d.data(), id: d.id } as Booking)));
        },
        (e) => {
          console.warn('Error listening to user bookings:', e);
          onError?.();
        }
      );
    } catch (e) {
      console.warn('Error subscribing to user bookings:', e);
      onError?.();
      return () => {};
    }
  },

  /** A fresh id for one Send Request attempt. Retries of the same attempt reuse it (no duplicates). */
  newRequestId: (): string => doc(collection(getFirestore(), 'bookings')).id,

  /** The signed-in customer's bookings, read from the server (never the offline cache). */
  getOwnBookingsFromServer: async (customerId: string): Promise<Booking[]> => {
    // Never the local cache: it already contains writes that have not reached the server.
    const snap = await getDocsFromServer(query(collection(getFirestore(), 'bookings'), where('customerId', '==', customerId)));
    return snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking));
  },

  /**
   * After a write whose outcome is uncertain: did booking `id` reach the server?
   */
  confirmBookingSaved: async (customerId: string, id: string): Promise<'saved' | 'not_saved' | 'unknown'> => {
    try {
      const mine = await BookingService.getOwnBookingsFromServer(customerId);
      return mine.some(b => b.id === id) ? 'saved' : 'not_saved';
    } catch (e) {
      console.warn('Could not confirm whether the booking was saved:', e);
      return 'unknown';
    }
  },

  /**
   * Throws if the booking's full interval overlaps any of the driver's schedule blocks or active bookings.
   */
  assertNoScheduleConflict: async (b: Booking): Promise<void> => {
    const db = getFirestore();
    const conflict = () => new BookingRuleError(
      'schedule_conflict',
      "This driver is no longer available for this time slot due to a scheduling conflict."
    );
    try {
      const blocksSnap = await getDocs(
        query(collection(db, 'blocks'), where('driverId', '==', b.driverId))
      );
      const driverBlocks = blocksSnap.docs
        .map(d => ({ ...d.data(), id: d.id } as ScheduleBlock))
        .filter(block => block.bookingId !== b.id);

      if (checkBookingConflict(b, driverBlocks)) {
        throw conflict();
      }

      // When driver is accepting, also check driver's active bookings directly
      if (getAuth().currentUser?.uid === b.driverId) {
        const target = bookingToInterval(b);
        const bookingsSnap = await getDocs(
          query(collection(db, 'bookings'), where('driverId', '==', b.driverId))
        );
        const clash = bookingsSnap.docs
          .map(d => ({ ...d.data(), id: d.id } as Booking))
          .some(other =>
            other.id !== b.id &&
            occupiesDriverSchedule(other) &&
            hasIntervalOverlap(target, bookingToInterval(other))
          );
        if (clash) throw conflict();
      }
    } catch (err: any) {
      if (err instanceof BookingRuleError) throw err;
      if (err?.code === 'schedule_conflict') throw err;
    }
  },

  /**
   * Side effects after a booking has been committed as accepted.
   */
  applyAcceptanceEffects: async (b: Booking): Promise<void> => {
    const db = getFirestore();
    const reqInterval = bookingToInterval(b);

    try {
      const existingSnap = await getDocs(
        query(collection(db, 'blocks'), where('bookingId', '==', b.id))
      );
      if (existingSnap.empty) {
        const blockRef = doc(collection(db, 'blocks'));
        await setDoc(blockRef, {
          id: blockRef.id,
          driverId: b.driverId,
          type: 'BOOKED',
          date: b.date,
          startDate: reqInterval.startDate,
          endDate: reqInterval.endDate,
          startTime: b.startTime,
          endTime: reqInterval.endTime,
          bookingId: b.id
        });
      }
    } catch (blockErr) {
      console.warn('Schedule block creation notice:', blockErr);
    }

    if (getAuth().currentUser?.uid === b.driverId) {
      try {
        const pendingSnap = await getDocs(
          query(collection(db, 'bookings'), where('driverId', '==', b.driverId))
        );
        const conflictingPending = pendingSnap.docs
          .map(d => ({ ...d.data(), id: d.id } as Booking))
          .filter(other =>
            other.id !== b.id &&
            isNegotiationOpen(other) &&
            hasIntervalOverlap(reqInterval, bookingToInterval(other))
          );

        for (const pending of conflictingPending) {
          const pendingRef = doc(db, 'bookings', pending.id);
          let rejected = false;
          await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(pendingRef);
            if (!snap.exists()) return;
            if (!isNegotiationOpen(snap.data() as Booking)) return;
            transaction.update(pendingRef, {
              status: 'rejected',
              rejectionReason: 'Driver accepted another booking for this overlapping time slot'
            });
            rejected = true;
          });

          if (rejected) {
            Promise.resolve().then(() => {
              NotificationService.createNotification({
                recipientUid: pending.customerId,
                type: 'status_change',
                title: 'Booking Unavailable',
                message: `Driver accepted another trip that overlaps with your requested time on ${pending.date}.`,
                titleKey: 'notif_booking_unavailable_title',
                messageKey: 'notif_booking_unavailable_body',
                params: { date: pending.date },
                relatedBookingId: pending.id
              });
            });
          }
        }
      } catch (pendingErr) {
        console.warn("Failed to auto-reject conflicting pending requests:", pendingErr);
      }
    }
  },

  createBookingRequest: async (
    bookingData: Omit<Booking, 'id' | 'status'>,
    options: CreateBookingOptions = {}
  ): Promise<Booking> => {
    let afterSave: (() => Promise<void>) | null = null;
    try {
      // 1. Validate required fields to fail early with clear messages
      if (!bookingData.customerId || bookingData.customerId === 'unknown') {
        throw new Error('User authentication required: Customer ID is missing or invalid.');
      }
      const authUid = getAuth().currentUser?.uid;
      const customerId = bookingData.customerId;
      if (authUid && bookingData.customerId && bookingData.customerId !== authUid) {
        throw new BookingRuleError('customer_mismatch', 'The booking customer must be the signed-in user.');
      }
      if (!bookingData.driverId) {
        throw new Error('No driver selected: Driver ID is required.');
      }
      if (authUid && bookingData.driverId === authUid) {
        throw new BookingRuleError('invalid_driver', 'You cannot book yourself.');
      }
      if (
        bookingData.isReplacement &&
        (bookingData.replacementAttemptCount ?? 1) > MAX_REPLACEMENT_ATTEMPTS
      ) {
        throw new BookingRuleError(
          'replacement_limit_reached',
          `Maximum replacement driver attempts (${MAX_REPLACEMENT_ATTEMPTS}) reached. Please start a fresh booking search.`
        );
      }

      if (!bookingData.date && !bookingData.startDate) {
        throw new Error('Trip date is required.');
      }
      if (!bookingData.pickupLocation && !options.trip?.pickup) {
        throw new Error('Pickup location is required.');
      }

      const db = getFirestore();

      // Check if driver is suspended
      try {
        const driverDoc = await getDoc(doc(db, 'users', bookingData.driverId));
        if (driverDoc.exists()) {
          const driverData = driverDoc.data();
          if (driverData?.status === 'suspended' || driverData?.verificationStatus === 'suspended') {
            throw new BookingRuleError('driver_suspended', 'This driver is currently suspended and cannot accept booking requests.');
          }
        }
      } catch (checkErr) {
        if (checkErr instanceof BookingRuleError) throw checkErr;
      }

      // A locked driver never sees Outstation requests, so do not let one be sent.
      await OutstationGateService.assertDriverCanTake(bookingData);

      const bookingRef = options.requestId
        ? doc(collection(db, 'bookings'), options.requestId)
        : doc(collection(db, 'bookings'));

      const storePrivateTrip = FEATURES.privateTripDetails && !!options.trip;
      const request: Omit<Booking, 'id' | 'status'> = options.trip
        ? { ...bookingData, ...bookingLocationFields(options.trip, FEATURES.privateTripDetails) }
        : bookingData;
      if (storePrivateTrip) {
        // Ensure exact intermediate stops are never written to the root booking document
        delete (request as any).stops;
      }

      const interval = createTimeInterval({
        startDate: request.startDate,
        endDate: request.endDate,
        date: request.date,
        startTime: request.startTime || '09:00 AM',
        durationHours: request.durationHours,
      });

      // 2. Check for idempotency and duplicate requests
      const isFleetBooking = request.isTravelCompanyBooking === true;
      let mine: Booking[] = [];
      try {
        // A fleet booking must not go ahead unchecked, so its read throws on failure.
        mine = isFleetBooking
          ? await TravelCompanyService.getCompanyBookings(customerId)
          : await BookingService.getOwnBookingsFromServer(customerId);
        const alreadySaved = mine.find(b => b.id === bookingRef.id);
        if (alreadySaved) return alreadySaved;
        const duplicate = findDuplicateRequest({ ...request, customerId, id: bookingRef.id }, mine);
        if (duplicate) {
          throw Object.assign(
            new BookingRuleError('duplicate_request', 'You already have an active request or booking with this driver for this time slot.'),
            { existingBookingId: duplicate.id }
          );
        }
        // Different cars may run on the same dates; one car cannot be on two trips.
        if (
          request.fleetVehicleId &&
          hasOverlappingFleetVehicleBooking(mine, request.fleetVehicleId, interval.startDate, interval.endDate)
        ) {
          throw new BookingRuleError('fleet_vehicle_busy', 'This car already has a trip on these dates.');
        }
      } catch (dupErr) {
        if (dupErr instanceof BookingRuleError || isFleetBooking) throw dupErr;
      }

      // Loyalty: the count is taken again here because the reviewed one may be out of date. An
      // empty list means the read failed, since a waived customer has completed trips.
      // Travel companies earn the monthly volume waiver instead of the 5th-trip one.
      const healed = mine.map((b) => healBookingStatus({ ...b }));
      const earnsWaiver = isFleetBooking
        ? evaluateTravelVolumeWaiver(healed, customerId).feeWaived
        : evaluateCustomerLoyalty(summarizeCustomerTrips(healed).completed).isNextTripFeeWaived;
      const platformFeeWaived = mine.length > 0 || isFleetBooking ? earnsWaiver : request.platformFeeWaived === true;
      if (request.platformFeeWaived === true && !platformFeeWaived) {
        throw new BookingRuleError(
          'loyalty_changed',
          'Your trip count has changed, so the platform fee applies to this booking. Please review it and send again.'
        );
      }

      // 3. Conflict check against driver schedule
      await BookingService.assertNoScheduleConflict({ ...request, customerId, id: bookingRef.id } as Booking);

      // 4. Rate Card validation & drift detection
      let rateCardSnapshot: StandardRateCard;
      if (request.rateCardSnapshot) {
        rateCardSnapshot = request.rateCardSnapshot;
      } else {
        try {
          rateCardSnapshot = await RateCardService.getRateCardForBooking(options.writeTimeoutMs || 3000);
        } catch {
          rateCardSnapshot = RateCardService.getCachedRateCard();
        }
      }

      const breakdown = breakdownForRequest(request, rateCardSnapshot);
      const computedPrice = breakdown.totalEstimatedPrice;
      const reviewedPrice = request.indicativePrice ?? request.estimatedRate;
      if (reviewedPrice !== undefined && reviewedPrice !== computedPrice) {
        throw Object.assign(
          new BookingRuleError(
            'rate_card_changed',
            'The standard rates have changed. The price shown has been updated; please review it and send again.'
          ),
          { updatedPrice: computedPrice }
        );
      }

      const price = reviewedPrice ?? computedPrice;
      const nowIso = new Date().toISOString();
      const newBooking: Booking = {
        ...request,
        id: bookingRef.id,
        customerId,
        status: 'requested',
        rateCardSnapshot,
        vehicleType: breakdown.vehicleType,
        transmission: breakdown.transmission,
        tripDirection: breakdown.tripDirection,
        baseDriverWage: breakdown.baseDriverWage,
        overtimeHours: breakdown.overtimeHours,
        overtimeAmount: breakdown.overtimeAmount,
        nightCount: breakdown.nightCount,
        nightAllowanceAmount: breakdown.nightAllowanceAmount,
        returnTransitAmount: breakdown.returnTransitAmount,
        distanceSurchargeAmount: breakdown.distanceSurchargeAmount,
        foodArrangement: breakdown.foodArrangement,
        foodAllowanceAmount: breakdown.foodAllowanceAmount,
        indicativePrice: price,
        estimatedRate: price,
        platformFeeWaived: platformFeeWaived ? true : undefined,
        loyaltyWaiverReason: !platformFeeWaived
          ? undefined
          : isFleetBooking
          ? TRAVEL_VOLUME_WAIVER_REASON
          : LOYALTY_WAIVER_REASON,
        replacementAttemptCount: bookingData.isReplacement ? (bookingData.replacementAttemptCount || 0) : 0,
        startDate: request.startDate || interval.startDate,
        endDate: request.endDate || interval.endDate,
        isMultiDay: request.isMultiDay !== undefined 
          ? request.isMultiDay 
          : (interval.startDate !== interval.endDate),
        date: request.date || formatIsoToDisplay(interval.startDate),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      // Sanitize and strip undefined values before write
      const cleanBooking = sanitizeForFirestore(stripUndefined(newBooking));
      const writeTimeoutMs = options.writeTimeoutMs ?? BOOKING_WRITE_TIMEOUT_MS;
      // Also runs when a slow write turns out to have been saved, so the driver still gets the
      // exact address and the notification.
      afterSave = async () => {
        if (storePrivateTrip && options.trip) {
          try {
            const privRef = doc(collection(bookingRef, 'private'), 'trip');
            await withTimeout(
              setDoc(privRef, sanitizeForFirestore(privateTripDocument(options.trip, nowIso))),
              writeTimeoutMs,
              'write_timeout',
              'Saving the trip details took too long.'
            );
          } catch (privErr) {
            console.warn('Private trip details write notice:', privErr);
          }
        }

        // Asynchronously trigger driver notification without blocking booking flow
        try {
          NotificationService.createNotification(sanitizeForFirestore({
            recipientUid: newBooking.driverId,
            type: 'new_booking',
            title: 'New Booking Request',
            message: `You have a new booking request for ${newBooking.date}.`,
            titleKey: 'notif_new_booking_title',
            messageKey: 'notif_new_booking_body',
            params: { date: newBooking.date },
            relatedBookingId: newBooking.id
          })).catch((notifErr) => {
            console.warn('Non-blocking notification delivery note:', notifErr);
          });
        } catch (notifErr) {
          console.warn('Notification dispatch note:', notifErr);
        }
      };

      // Offline, a write waits for the network forever. After the limit, ask the server instead.
      await withTimeout(setDoc(bookingRef, cleanBooking), writeTimeoutMs, 'write_timeout', 'Saving the booking took too long.');
      await afterSave();

      return newBooking;
    } catch (e: any) {
      if (isUncertainWriteError(e) && options.requestId) {
        options.onStatus?.('confirming');
        const outcome = await BookingService.confirmBookingSaved(bookingData.customerId || getAuth().currentUser?.uid || '', options.requestId);
        if (outcome === 'saved') {
          await afterSave?.();
          return { ...bookingData, id: options.requestId, status: 'requested' } as Booking;
        }
        if (outcome === 'not_saved') {
          throw Object.assign(new BookingRuleError('booking_not_saved', 'Booking request was not saved. Please try again.'), { code: 'booking_not_saved' });
        }
        throw Object.assign(new BookingRuleError('booking_outcome_unknown', 'Could not confirm whether the request was saved.'), { code: 'booking_outcome_unknown' });
      }
      console.error("Error creating booking", e);
      throw e;
    }
  },

  /** `throwOnError` lets a screen tell a failed read apart from an empty list. */
  getCustomerBookings: async (customerId: string, options?: { throwOnError?: boolean }): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('customerId', '==', customerId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => healBookingStatus({ ...d.data(), id: d.id } as Booking));

      // Hydrate driver profiles
      
      const hydrated = await Promise.all(bookings.map(async (b) => {
        if (b.driverId) {
          const driver = await DriverService.getDriverById(b.driverId);
          if (driver) {
            b.driverSummary = { ...driver };
          }
        }
        return b;
      }));
      return hydrated;
    } catch (e) {
      console.error("Error getting customer bookings", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getDriverBookings: async (driverId: string, options?: { throwOnError?: boolean }): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId));
      const snap = await getDocs(q);
      const bookings = snap.docs
        .map(d => healBookingStatus({ ...d.data(), id: d.id } as Booking))
        .filter(b => b.status !== 'requested');

      
      const hydrated = await Promise.all(bookings.map(async (b) => {
        if (b.customerId) {
          const cust = await CustomerService.getCustomerProfile(b.customerId);
          if (cust) {
            b.customerSummary = {
              id: cust.id,
              name: cust.name,
              reliabilityScore: cust.rating
            };
          }
        }
        return b;
      }));
      return hydrated;
    } catch (e) {
      console.error("Error getting driver bookings", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getDriverRequests: async (driverId: string, options?: { throwOnError?: boolean }): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => healBookingStatus({ ...d.data(), id: d.id } as Booking));
      const pending = bookings.filter(b => b.status === 'requested' || b.status === 'negotiating');

      const hydrated = await Promise.all(pending.map(async (b) => {
        if (b.customerId) {
          const cust = await CustomerService.getCustomerProfile(b.customerId);
          if (cust) {
            b.customerSummary = {
              id: cust.id,
              name: cust.name,
              reliabilityScore: cust.rating,
              phone: cust.phone,
              phoneVerified: cust.phoneVerified,
              customerOwnerVerified: cust.customerOwnerVerified,
            };
            if (!b.customerName) b.customerName = cust.name;
            if (b.customerReliability === undefined) b.customerReliability = String(cust.rating);
          }
        }
        return b;
      }));
      return hydrated;
    } catch (e) {
      console.error("Error getting driver requests", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getActiveCustomerBookings: async (customerId: string): Promise<Booking[]> => {
    try {
      const all = await BookingService.getCustomerBookings(customerId);
      return all.filter(b => isActiveBooking(b));
    } catch (e) {
      console.error("Error getting active customer bookings", e);
      return [];
    }
  },

  getActiveDriverBookings: async (driverId: string): Promise<Booking[]> => {
    try {
      const all = await BookingService.getDriverBookings(driverId);
      const activeStatuses = ['awaiting_confirmation_payment', 'accepted', 'in_progress'];
      return all.filter(b => activeStatuses.includes(b.status) && isActiveBooking(b));
    } catch (e) {
      console.error("Error getting active driver bookings", e);
      return [];
    }
  },

  getBookingById: async (bookingId: string): Promise<Booking | undefined> => {
    try {
      const db = getFirestore();
      const docSnap = await getDoc(doc(db, 'bookings', bookingId));
      if (!docSnap.exists()) return undefined;
      const b = { ...docSnap.data(), id: docSnap.id } as Booking;
      return healBookingStatus(b);
    } catch (e) {
      console.error("Error getting booking", e);
      return undefined;
    }
  },

  /**
   * Exact pickup/destination for a booking (bookings/{id}/private/trip), or undefined.
   */
  getPrivateTripDetails: async (bookingId: string): Promise<PrivateTripDetails | undefined> => {
    try {
      const snap = await getDoc(doc(getFirestore(), 'bookings', bookingId, 'private', 'trip'));
      return snap.exists() ? (snap.data() as PrivateTripDetails) : undefined;
    } catch (e) {
      console.warn('Private trip details unavailable:', e);
      return undefined;
    }
  },

  /**
   * Customer edits pickup/destination/notes while the request is still open.
   */
  updateTripDetails: async (bookingId: string, changes: TripDetailsChanges): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    const bookingRef = doc(db, 'bookings', bookingId);
    const privateRef = doc(db, 'bookings', bookingId, 'private', 'trip');
    const nowIso = new Date().toISOString();
    let driverId = '';
    let date = '';
    let hadPendingOffer = false;

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(bookingRef);
      if (!snap.exists()) throw new Error('Booking not found');
      const fresh = { ...snap.data(), id: snap.id } as Booking;
      const actor = resolveActor(fresh, uid);
      const usesPrivate = !!fresh.hasPrivateTripDetails;
      hadPendingOffer = fresh.currentOffer?.status === 'pending';

      const fieldChanges: Partial<Booking> = {};
      if (changes.pickup || changes.destination || changes.stops !== undefined) {
        const current = usesPrivate ? (await transaction.get(privateRef)).data() as PrivateTripDetails | undefined : undefined;
        const pickup = changes.pickup ?? current?.pickup
          ?? { address: fresh.pickupLocation, area: fresh.pickupArea || fresh.pickupLocation, source: 'manual' as const };
        const stops = changes.stops !== undefined ? changes.stops : current?.stops;
        const destination = changes.destination ?? current?.destination;
        const fields = bookingLocationFields({ pickup, stops, destination }, usesPrivate);
        if (changes.pickup) {
          fieldChanges.pickupLocation = fields.pickupLocation;
          fieldChanges.pickupArea = fields.pickupArea;
        }
        if (changes.destination) {
          fieldChanges.destination = fields.destination;
          fieldChanges.destinationArea = fields.destinationArea;
        }
        if (changes.stops !== undefined) {
          fieldChanges.stopAreas = fields.stopAreas;
          fieldChanges.stopsCount = fields.stopsCount;
          if (!usesPrivate) fieldChanges.stops = fields.stops;
        }
        const update = buildTripDetailsUpdate(fresh, actor, { ...fieldChanges, ...pickTripExtras(changes) }, nowIso);
        transaction.update(bookingRef, stripUndefined(update));
        if (usesPrivate) {
          transaction.set(privateRef, stripUndefined(privateTripDocument({ pickup, stops, destination }, nowIso)));
        }
      } else {
        transaction.update(bookingRef, stripUndefined(buildTripDetailsUpdate(fresh, actor, pickTripExtras(changes), nowIso)));
      }
      driverId = fresh.driverId;
      date = fresh.date;
    });

    Promise.resolve().then(() => {
      NotificationService.createNotification({
        recipientUid: driverId,
        type: 'status_change',
        title: hadPendingOffer ? 'Trip Updated & Offer Superseded' : 'Trip Details Updated',
        message: hadPendingOffer
          ? `The customer updated trip details for ${date}. Any pending offer was superseded. Please review the updated trip and submit a new offer if needed.`
          : `The customer updated the trip details for ${date}. Please review them before responding.`,
        titleKey: hadPendingOffer ? 'notif_trip_updated_offer_superseded_title' : 'notif_trip_updated_title',
        messageKey: hadPendingOffer ? 'notif_trip_updated_offer_superseded_body' : 'notif_trip_updated_body',
        params: { date },
        relatedBookingId: bookingId,
      });
    });

    const updated = await getDoc(bookingRef);
    return { ...updated.data(), id: bookingId } as Booking;
  },

  /**
   * Accepts a booking via the trusted server-side atomic Cloud Function.
   * Uses deterministic schedule locks on the server to prevent race conditions.
   * Falls back gracefully to client-side transactional acceptance if Cloud Functions
   * are not yet deployed or in offline development mode.
   */
  acceptBookingViaServer: async (bookingId: string): Promise<{ agreedPrice: number; rejectedBookingIds: string[] }> => {
    const user = getAuth().currentUser;
    if (!user) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    // The server function predates the Outstation gate, so check before calling it.
    const requested = await getDoc(doc(getFirestore(), 'bookings', bookingId));
    if (requested.exists()) await OutstationGateService.assertDriverCanTake(requested.data() as Booking);

    // If server functions are deployed, call the HTTPS callable endpoint:
    try {
      const token = await user.getIdToken?.();
      const projectId = 'spare-driver-2df52';
      const region = 'us-central1';
      const endpoint = `https://${region}-${projectId}.cloudfunctions.net/acceptBookingAtStandardPrice`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token || ''}`,
        },
        body: JSON.stringify({ data: { bookingId } }),
      });

      if (response.ok) {
        const json: any = await response.json();
        return json.result || { agreedPrice: 800, rejectedBookingIds: [] };
      }

      // If function is not deployed (404), fallback to client transaction
      if (response.status === 404) {
        console.warn('Trusted Cloud Function not deployed; falling back to client-side transactional acceptance.');
      } else {
        const errorJson: any = await response.json().catch(() => ({}));
        const errMsg = errorJson?.error?.message || `Server acceptance failed with HTTP ${response.status}`;
        throw new Error(errMsg);
      }
    } catch (e: any) {
      if (e.message && !e.message.includes('404') && !e.message.includes('Network request failed') && !e.message.includes('Failed to fetch')) {
        throw e;
      }
      console.warn('Server callable unreachable; using local transactional acceptance fallback:', e.message);
    }

    // Graceful fallback to existing client-side acceptance (enters awaiting_confirmation_payment)
    const booking = await BookingService.updateStatus(bookingId, 'awaiting_confirmation_payment');
    return { agreedPrice: booking.agreedPrice || 800, rejectedBookingIds: [] };
  },

  updateStatus: async (bookingId: string, status: Booking['status']): Promise<Booking> => {
    try {
      const db = getFirestore();
      const uid = getAuth().currentUser?.uid;
      const bookingRef = doc(db, 'bookings', bookingId);

      const docSnap = await getDoc(bookingRef);
      if (!docSnap.exists()) throw new Error("Booking not found");
      const b = healBookingStatus({ ...docSnap.data(), id: docSnap.id } as Booking);

      // Determine actor
      let actor: 'customer' | 'driver' = 'customer';
      try {
        actor = resolveActor(b, uid);
      } catch {
        actor = (status === 'accepted' || status === 'awaiting_confirmation_payment' || status === 'rejected' || status === 'in_progress') ? 'driver' : 'customer';
      }

      const isPrePaymentAccept = status === 'accepted' || status === 'awaiting_confirmation_payment';
      if (b.status === status && status !== 'accepted' && status !== 'awaiting_confirmation_payment') return b;
      if (isPrePaymentAccept && b.status !== 'requested' && b.status !== 'negotiating' && b.status !== 'accepted' && b.status !== 'awaiting_confirmation_payment') {
        throw new Error("Booking is no longer requested or negotiating");
      }

      if (isPrePaymentAccept) {
        if (b.bookingMode === 'car_drop') {
          const drvSnap = await getDoc(doc(db, 'users', b.driverId));
          const drvData = drvSnap.exists() ? drvSnap.data() : null;
          if (!canDriverAcceptBookingMode({ verificationStatus: drvData?.verificationStatus || 'unverified', isVerified: drvData?.isVerified === true }, 'car_drop')) {
            throw new BookingRuleError(
              'car_drop_verified_driver_only',
              'Only Admin-Verified drivers can accept Unaccompanied Car Drop bookings.'
            );
          }
        }
        if (isNegotiationOpen(b)) await OutstationGateService.assertDriverCanTake(b);
        await BookingService.assertNoScheduleConflict(b);
      }

      // Concurrency protection: Use runTransaction to atomically verify status and transition
      await runTransaction(db, async (transaction) => {
        const freshSnap = await transaction.get(bookingRef);
        if (!freshSnap.exists()) throw new Error("Booking not found");
        const fresh = { ...freshSnap.data(), id: freshSnap.id } as Booking;
        fresh.status = getCanonicalBookingStatus(fresh) as Booking['status'];
        transaction.update(bookingRef, buildStatusUpdate(fresh, status, actor, new Date().toISOString()));
      });

      const updatedSnap = await getDoc(bookingRef);
      const updatedBooking = { ...updatedSnap.data(), id: bookingId } as Booking;

      // Post-transaction handling: ONLY lock schedule when actually in 'accepted'
      if (updatedBooking.status === 'accepted') {
        await BookingService.applyAcceptanceEffects(updatedBooking);
      } else if (
        updatedBooking.status === 'cancelled_by_customer' ||
        updatedBooking.status === 'cancelled_by_driver' ||
        updatedBooking.status === 'completed' ||
        updatedBooking.status === 'rejected'
      ) {
        await BookingService.freeDriverScheduleBlocks(b.driverId, b.id);
      }

      let title = 'Booking Update';
      let message = `Your booking on ${updatedBooking.date} is now ${updatedBooking.status}.`;
      let titleKey = 'notif_booking_update_title';
      let messageKey = 'notif_booking_update_body';
      let params: Record<string, string | number> = { date: updatedBooking.date, status: updatedBooking.status };
      let recipientUid = updatedBooking.customerId;

      if (updatedBooking.status === 'awaiting_confirmation_payment') {
        const dep = resolveBookingDepositBreakdown(updatedBooking).totalDeposit;
        title = 'Driver Accepted — Pay Deposit';
        message = `Driver accepted your trip on ${updatedBooking.date}. Pay ₹${dep} confirmation deposit within 30 mins to confirm.`;
        titleKey = 'notif_booking_payment_pending_title';
        messageKey = 'notif_booking_payment_pending_body';
        params = { date: updatedBooking.date, amount: dep };
      } else if (updatedBooking.status === 'accepted') {
        title = 'Booking Accepted';
        message = `Driver has accepted your booking for ${updatedBooking.date}.`;
        titleKey = 'notif_booking_accepted_title';
        messageKey = 'notif_booking_accepted_body';
        params = { date: updatedBooking.date };
      } else if (status === 'rejected') {
        title = 'Booking Rejected';
        message = `Driver is unavailable for your request on ${updatedBooking.date}.`;
        titleKey = 'notif_booking_rejected_title';
        messageKey = 'notif_booking_rejected_body';
        params = { date: updatedBooking.date };
      } else if (status === 'cancelled_by_customer') {
        title = 'Booking Cancelled';
        message = `Customer cancelled the booking for ${updatedBooking.date}.`;
        titleKey = 'notif_booking_cancelled_title';
        messageKey = 'notif_booking_cancelled_cust_body';
        params = { date: updatedBooking.date };
        recipientUid = updatedBooking.driverId;
      } else if (status === 'cancelled_by_driver') {
        title = 'Booking Cancelled by Driver';
        message = `Driver cancelled the booking for ${updatedBooking.date}.`;
        titleKey = 'notif_booking_cancelled_by_driver_title';
        messageKey = 'notif_booking_cancelled_driver_body';
        params = { date: updatedBooking.date };
        recipientUid = updatedBooking.customerId;
      } else if (status === 'in_progress') {
        title = 'Trip Started';
        message = `Your trip on ${updatedBooking.date} has started.`;
        titleKey = 'notif_trip_started_title';
        messageKey = 'notif_trip_started_body';
        params = { date: updatedBooking.date };
      } else if (status === 'completed') {
        title = 'Trip Completed';
        message = `Your trip on ${updatedBooking.date} has been completed.`;
        titleKey = 'notif_trip_completed_title';
        messageKey = 'notif_trip_completed_body';
        params = { date: updatedBooking.date };
      }

      NotificationService.createNotification({
        recipientUid,
        type: 'status_change',
        title,
        message,
        titleKey,
        messageKey,
        params,
        relatedBookingId: updatedBooking.id
      });

      return updatedBooking;
    } catch (e) {
      console.error("Error updating booking status", e);
      throw e;
    }
  },

  getMyDrivers: async (customerId: string, options?: { throwOnError?: boolean }): Promise<any[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('customerId', '==', customerId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking));
      
      const driverCounts: Record<string, number> = {};
      bookings.forEach(b => {
        if (b.driverId && (b.status === 'completed' || b.status === 'accepted' || b.status === 'in_progress')) {
          driverCounts[b.driverId] = (driverCounts[b.driverId] || 0) + 1;
        }
      });

      const uniqueDriverIds = Object.keys(driverCounts);
      if (uniqueDriverIds.length === 0) return [];

      
      const drivers = await Promise.all(
        uniqueDriverIds.map(async id => {
          const profile = await DriverService.getDriverById(id);
          return profile ? { ...profile, tripsWithMe: driverCounts[id] } : null;
        })
      );
      
      return drivers.filter(Boolean).sort((a, b) => (b?.tripsWithMe || 0) - (a?.tripsWithMe || 0));
    } catch (e) {
      console.error("Error getting my drivers", e);
      if (options?.throwOnError) throw e;
      return [];
    }
  },

  getDriverLiveMetrics: async (driverId: string, options?: { throwOnError?: boolean }): Promise<{
    totalTrips: number;
    completedTrips: number;
    activeTrips: number;
    pendingRequests: number;
    cancelledByDriver: number;
    completionRate: number;
    reliabilityScore: number;
    recentCompletedLast30Days: number;
    uniqueCustomerCount: number;
  }> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => healBookingStatus({ ...d.data(), id: d.id } as Booking));

      const active = bookings.filter(b => (b.status === 'accepted' || b.status === 'in_progress') && isActiveBooking(b)).length;
      const pending = bookings.filter(b => (b.status === 'requested' || b.status === 'negotiating') && !isBookingExpired(b)).length;
      const activity = summarizeDriverTripActivity(bookings);

      return {
        totalTrips: bookings.length,
        completedTrips: activity.completedTrips,
        activeTrips: active,
        pendingRequests: pending,
        cancelledByDriver: activity.cancelledByDriver,
        completionRate: activity.completionRatePercent,
        reliabilityScore: Math.max(70, activity.completionRatePercent),
        recentCompletedLast30Days: activity.recentTripsLast30Days,
        uniqueCustomerCount: activity.uniqueCustomerCount,
      };
    } catch (e) {
      console.warn('Error fetching driver live metrics:', e);
      if (options?.throwOnError) throw e;
      return {
        totalTrips: 0,
        completedTrips: 0,
        activeTrips: 0,
        pendingRequests: 0,
        cancelledByDriver: 0,
        completionRate: 100,
        reliabilityScore: 100,
        recentCompletedLast30Days: 0,
        uniqueCustomerCount: 0,
      };
    }
  },

  /** Live trip counters for the customer's own profile; null when bookings cannot be read. */
  getCustomerTripStats: async (customerId: string): Promise<CustomerTripStats | null> => {
    try {
      const q = query(collection(getFirestore(), 'bookings'), where('customerId', '==', customerId));
      const snap = await getDocs(q);
      return summarizeCustomerTrips(snap.docs.map(d => healBookingStatus({ ...d.data(), id: d.id } as Booking)));
    } catch (e) {
      console.warn('Error fetching customer trip stats:', e);
      return null;
    }
  },

  /**
   * Computes customer cancellation metrics while excluding safety-escalated bookings
   * with frozen penalties pending admin review.
   */
  getCustomerCancellationMetrics: async (customerId: string) => {
    try {
      const bookings = await BookingService.getCustomerBookings(customerId);
      return calculateCustomerCancellationMetrics(bookings);
    } catch (e) {
      console.warn('Error computing customer cancellation metrics:', e);
      return {
        totalTrips: 0,
        penalizedCancellations: 0,
        frozenCancellations: 0,
        cancellationRatePercent: 0,
      };
    }
  },

  /**
   * Customer completes the confirmation deposit (Test Mode Demo or replacement credit carryover):
   * Atomically transitions booking -> `accepted`, sets `escrowStatus: 'held'`, writes schedule
   * block lock, and unlocks exact pickup details for the driver.
   */
  confirmBookingDepositPayment: async (
    bookingId: string,
    options: {
      paymentMode: 'razorpay_test_demo' | 'replacement_credit_carryover';
      paymentId: string;
      enforceDeadline?: boolean;
      carriedOverFromBookingId?: string;
    }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    const preSnap = await getDoc(bookingRef);
    if (!preSnap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
    const preBooking = { ...preSnap.data(), id: preSnap.id } as Booking;

    await BookingService.assertNoScheduleConflict(preBooking);

    const creditUnavailable = () =>
      new BookingRuleError('credit_unavailable', 'This credit is used or does not cover the deposit. Pay the deposit instead.');
    let confirmedBooking!: Booking;
    const payment = runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const fresh = { ...snap.data(), id: snap.id } as Booking;

      const nowIso = new Date().toISOString();
      const update = buildDepositPaymentConfirmationUpdate(fresh, uid, {
        paymentMode: options.paymentMode,
        paymentId: options.paymentId,
        nowIso,
        enforceDeadline: options.enforceDeadline,
      });
      if (options.paymentMode === 'replacement_credit_carryover') {
        // One credit pays for one booking: it is used up in the same transaction.
        const sourceId = options.carriedOverFromBookingId;
        const sourceRef = sourceId ? doc(db, 'bookings', sourceId) : null;
        const source = sourceRef ? ((await tx.get(sourceRef)).data() as Booking | undefined) : undefined;
        const coversDeposit = (source?.refundAmount ?? 0) >= (update.confirmationDepositAmount ?? 0);
        if (!sourceRef || source?.customerId !== uid || source.creditCarryoverEligible !== true || !coversDeposit) {
          throw creditUnavailable();
        }
        update.carriedOverFromBookingId = sourceId;
        tx.update(sourceRef, { creditCarryoverEligible: false, creditUsedByBookingId: bookingId, updatedAt: nowIso });
      }

      tx.update(bookingRef, update);
      confirmedBooking = { ...fresh, ...update };
    });
    await payment.catch((e: any) => {
      // The credit was spent on another booking while this payment was being saved.
      const lostRace = options.paymentMode === 'replacement_credit_carryover' && /permission-denied/.test(String(e?.code));
      throw lostRace ? creditUnavailable() : e;
    });

    try {
      await BookingService.applyAcceptanceEffects(confirmedBooking);
    } catch (effectsErr) {
      console.warn('Post-payment acceptance effects notice:', effectsErr);
    }

    try {
      await NotificationService.createNotification({
        recipientUid: confirmedBooking.driverId,
        type: 'booking_confirmed_paid',
        title: 'Booking Confirmed & Locked!',
        message: `Customer paid confirmation deposit for ${confirmedBooking.date}. Exact pickup details are now unlocked.`,
        titleKey: 'notif_booking_confirmed_paid_title',
        messageKey: 'notif_booking_confirmed_paid_body',
        params: { date: confirmedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (notifErr) {
      console.warn('Could not notify driver of deposit confirmation:', notifErr);
    }

    return confirmedBooking;
  },

  /**
   * Two-Party Trip Start: Driver requests start ("Driver has arrived").
   * The live selfie and pre-trip handover are written in the same update, so a start request
   * from this app never exists without them.
   */
  requestTripStart: async (
    bookingId: string,
    safety: PreTripHandoverDraft & { selfieCapturedAt: string },
    location?: { lat: number; lng: number }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const handoverCheck = validatePreTripHandoverV25(safety);
    if (!handoverCheck.ok) {
      throw new BookingRuleError('handover_incomplete', 'Please complete every pre-trip handover step first.');
    }

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    // Anti-fraud overlapping active trip guard: a driver cannot run two in_progress trips simultaneously.
    try {
      const preSnap = await getDoc(bookingRef);
      if (preSnap.exists()) {
        const pre = preSnap.data() as Booking;
        const activeSnap = await getDocs(
          query(
            collection(db, 'bookings'),
            where('driverId', '==', pre.driverId),
            where('status', '==', 'in_progress')
          )
        );
        if (activeSnap.docs.some((d) => d.id !== bookingId)) {
          throw new BookingRuleError(
            'overlapping_active_trip',
            'You already have another trip currently in progress. Please complete it before starting a new trip.'
          );
        }
      }
    } catch (overlapErr) {
      if (overlapErr instanceof BookingRuleError) throw overlapErr;
    }

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const startGate = canStartTripToday(b);
      if (!startGate.allowed) {
        throw new BookingRuleError(
          'trip_start_date_locked',
          startGate.startDateDisplay
            ? `Trip can only start on ${startGate.startDateDisplay}.`
            : 'Trip cannot be started on this date.'
        );
      }

      const update = sanitizeForFirestore(
        buildTripStartRequest(b, uid, new Date().toISOString(), location, {
          handover: handoverCheck.value,
          selfieCapturedAt: safety.selfieCapturedAt,
        })
      );
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    // Notify customer
    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.customerId,
        type: 'trip_start_requested',
        title: 'Driver Arrived / Start Trip',
        message: 'Your driver has arrived and requested to start the trip. Please confirm when you are in the vehicle.',
        titleKey: 'notif_trip_start_req_title',
        messageKey: 'notif_trip_start_req_body',
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send trip start notification:', e);
    }

    return updatedBooking;
  },

  /**
   * Two-Party Trip Start: Customer confirms driver arrival and begins trip.
   */
  confirmTripStart: async (
    bookingId: string,
    location?: { lat: number; lng: number },
    options?: { startOdometerKm?: number; handoverConfirmed?: boolean }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    // Anti-fraud overlapping active trip guard: driver cannot hold two simultaneous in_progress trips.
    // Customers can only list their own bookings; requestTripStart checks all of the driver's trips.
    try {
      const preSnap = await getDoc(bookingRef);
      if (preSnap.exists()) {
        const pre = preSnap.data() as Booking;
        const activeSnap = await getDocs(
          query(
            collection(db, 'bookings'),
            where('customerId', '==', uid),
            where('driverId', '==', pre.driverId),
            where('status', '==', 'in_progress')
          )
        );
        if (activeSnap.docs.some((d) => d.id !== bookingId)) {
          throw new BookingRuleError(
            'overlapping_active_trip',
            'This driver already has another trip currently in progress.'
          );
        }
      }
    } catch (overlapErr) {
      if (overlapErr instanceof BookingRuleError) throw overlapErr;
    }

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const startGate = canStartTripToday(b);
      if (!startGate.allowed) {
        throw new BookingRuleError(
          'trip_start_date_locked',
          startGate.startDateDisplay
            ? `Trip can only start on ${startGate.startDateDisplay}.`
            : 'Trip cannot be started on this date.'
        );
      }

      const update = buildTripStartConfirmation(b, uid, new Date().toISOString(), location, options);
      if (
        b.bookingMode === 'car_drop' &&
        b.carDropDetails?.dropoffHandoverType === 'receiver' &&
        !b.dropoffOtp
      ) {
        update.dropoffOtp = generateDropoffOtp();
      }
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    // Notify driver
    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'trip_started',
        title: 'Trip Started',
        message: 'Customer confirmed arrival. Have a safe drive!',
        titleKey: 'notif_trip_started_title',
        messageKey: 'notif_trip_started_body',
        params: { date: updatedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send trip started notification:', e);
    }

    return updatedBooking;
  },

  /** Customer locks the pre-trip handover on a trip that is already in progress. */
  confirmPreTripHandover: async (bookingId: string): Promise<void> => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');
    const db = getFirestore();
    const bookingRef = doc(db, 'bookings', bookingId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;
      tx.update(bookingRef, buildPreTripCustomerConfirmation(b, uid, new Date().toISOString()));
    });
  },

  /** Driver's optional one-tap "Reached Safely" check-in. Timestamps the booking and tells the customer. */
  recordDriverSafeArrivalCheckIn: async (bookingId: string, driverId: string, note?: string): Promise<void> => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || uid !== driverId) {
      throw new BookingRuleError('unauthenticated', 'Only the assigned driver can check in.');
    }
    const db = getFirestore();
    const bookingRef = doc(db, 'bookings', bookingId);
    let customerId = '';
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;
      customerId = b.customerId;
      tx.update(bookingRef, buildDriverSafeArrivalCheckIn(b, uid, new Date().toISOString(), note));
    });

    await NotificationService.createNotification({
      recipientUid: customerId,
      type: 'driver_safe_arrival',
      title: 'Driver Reached Safely',
      message: 'Your driver checked in as safely arrived.',
      titleKey: 'notif_safe_arrival_title',
      messageKey: 'notif_safe_arrival_body',
      relatedBookingId: bookingId,
    });
  },

  /**
   * Two-Party Trip Start: Customer reports a safety concern / halts start.
   */
  reportSafetyConcern: async (bookingId: string, details: string, location?: { lat: number; lng: number }): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const update = buildSafetyConcernReport(b, uid, details, new Date().toISOString(), location);
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    // Notify driver and log report
    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'trip_safety_concern',
        title: 'Trip Start Paused',
        message: 'Customer reported a safety concern. Trip start is paused.',
        titleKey: 'notif_safety_concern_title',
        messageKey: 'notif_safety_concern_body',
        params: { date: updatedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send safety concern notification:', e);
    }

    return updatedBooking;
  },

  /**
   * Two-Party Trip Completion: Driver requests completion.
   */
  requestTripCompletion: async (
    bookingId: string,
    details?: {
      odometerReading?: number;
      tollOrExtraCharges?: number;
      notes?: string;
      location?: { lat: number; lng: number };
      postTripHandover?: {
        endOdometerKm: number;
        odometerPhotoUri: string;
        exteriorPhotoUris?: string[];
        driverNote?: string;
        startOdometerKm?: number | null;
        dropoffOtpEntered?: string;
        parkingProofPhotoUri?: string;
      };
    }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      if (b.pendingExtension?.status === 'pending') {
        throw new BookingRuleError(
          'extension_pending_block',
          'Approve or decline the pending trip extension request before ending this trip.'
        );
      }

      const endGate = canEndTripToday(b);
      if (!endGate.allowed) {
        throw new BookingRuleError(
          'trip_end_date_locked',
          endGate.effectiveEndDateDisplay
            ? `Trip can only end on or after ${endGate.effectiveEndDateDisplay}.`
            : 'Trip cannot be ended before its scheduled end date.'
        );
      }

      const nowIso = new Date().toISOString();
      let handoverPayload: PostTripHandover | undefined;
      if (details?.postTripHandover) {
        const startOdo =
          resolveStartOdometerKm(b) ??
          (typeof details.postTripHandover.startOdometerKm === 'number' &&
          Number.isFinite(details.postTripHandover.startOdometerKm)
            ? Math.round(details.postTripHandover.startOdometerKm)
            : null);
        const odoCheck = validateEndOdometer(details.postTripHandover.endOdometerKm, startOdo);
        if (!odoCheck.ok) {
          throw new BookingRuleError(
            'invalid_odometer',
            odoCheck.errorKey === 'handoverErrOdoLessThanStart'
              ? `Ending odometer cannot be less than starting odometer (${startOdo} km).`
              : 'Please enter a valid ending odometer reading.'
          );
        }
        if (!details.postTripHandover.odometerPhotoUri) {
          throw new BookingRuleError('missing_odometer_photo', 'An ending odometer photo is required.');
        }
        const extPhotos = Array.isArray(details.postTripHandover.exteriorPhotoUris)
          ? details.postTripHandover.exteriorPhotoUris.filter(Boolean).slice(0, MAX_EXTERIOR_PHOTOS)
          : [];
        let dropoffOtpVerified: boolean | undefined;
        if (b.bookingMode === 'car_drop' && b.carDropDetails) {
          const cdCheck = validateCarDropPostTripSubmission({
            carDropDetails: b.carDropDetails,
            enteredDropoffOtp: details.postTripHandover.dropoffOtpEntered,
            expectedDropoffOtp: b.dropoffOtp,
            odometerPhotoUri: details.postTripHandover.odometerPhotoUri,
            exteriorPhotoUris: extPhotos,
            parkingProofPhotoUri: details.postTripHandover.parkingProofPhotoUri,
          });
          if (!cdCheck.ok) {
            throw new BookingRuleError(
              'car_drop_handover_invalid',
              'Car Drop handover requires valid Drop-Off OTP or parking proof photo plus arrival photos.'
            );
          }
          if (b.carDropDetails.dropoffHandoverType === 'receiver') {
            dropoffOtpVerified = true;
          }
        }
        const allPhotos = [
          ...getPreTripPhotoUris(b),
          details.postTripHandover.odometerPhotoUri,
          ...extPhotos,
          details.postTripHandover.parkingProofPhotoUri,
        ];
        if (!isWithinInlinePhotoBudget(allPhotos)) {
          throw new BookingRuleError(
            'photo_budget_exceeded',
            'These photos are too large to save together. Please remove or retake an exterior photo.'
          );
        }
        const trimmedNote = details.postTripHandover.driverNote?.trim();
        handoverPayload = sanitizeForFirestore({
          startOdometerKm: startOdo,
          endOdometerKm: odoCheck.value,
          totalDistanceKm: odoCheck.distanceDrivenKm,
          odometerPhotoUri: details.postTripHandover.odometerPhotoUri,
          ...(extPhotos.length > 0 ? { exteriorPhotoUris: extPhotos } : {}),
          ...(trimmedNote ? { driverNote: trimmedNote.slice(0, 200) } : {}),
          ...(dropoffOtpVerified ? { dropoffOtpVerified: true } : {}),
          ...(details.postTripHandover.parkingProofPhotoUri
            ? { parkingProofPhotoUri: details.postTripHandover.parkingProofPhotoUri }
            : {}),
          submittedAt: nowIso,
          submittedBy: uid,
          customerSignOffStatus: 'pending' as const,
        });
      }

      const update = buildTripCompletionRequest(b, uid, nowIso, {
        odometerReading: handoverPayload ? handoverPayload.endOdometerKm : details?.odometerReading,
        tollOrExtraCharges: details?.tollOrExtraCharges,
        notes: details?.notes,
        location: details?.location,
        ...(handoverPayload ? { postTripHandover: handoverPayload } : {}),
      });
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    // Notify customer
    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.customerId,
        type: 'trip_completion_requested',
        title: 'Confirm Trip Completion',
        message: 'Driver has requested to complete the trip. Please confirm arrival.',
        titleKey: 'notif_trip_complete_req_title',
        messageKey: 'notif_trip_complete_req_body',
        params: { date: updatedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send trip completion request notification:', e);
    }

    return updatedBooking;
  },

  /**
   * Two-Party Trip Completion: Customer confirms arrival and marks trip completed.
   */
  confirmTripCompletion: async (
    bookingId: string,
    location?: { lat: number; lng: number },
    handoverSignOff?: {
      status: 'confirmed_ok' | 'issue_reported';
      note?: string;
      photoUri?: string;
    }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      if (b.pendingExtension?.status === 'pending') {
        throw new BookingRuleError(
          'extension_pending_block',
          'Withdraw your pending trip extension request before confirming completion.'
        );
      }

      const endGate = canEndTripToday(b);
      if (!endGate.allowed) {
        throw new BookingRuleError(
          'trip_end_date_locked',
          endGate.effectiveEndDateDisplay
            ? `Trip can only end on or after ${endGate.effectiveEndDateDisplay}.`
            : 'Trip cannot be ended before its scheduled end date.'
        );
      }

      const nowIso = new Date().toISOString();
      const endOdo =
        b.postTripHandover?.endOdometerKm ?? b.completionConfirmation?.odometerReading ?? null;
      const finalSettlement = buildFinalSettlementSnapshot(b, nowIso, endOdo);

      const update = buildTripCompletionConfirmation(b, uid, nowIso, location, {
        handoverSignOff,
        finalSettlement,
      });
      tx.update(bookingRef, sanitizeForFirestore(update));
      updatedBooking = { ...b, ...update };
    });

    // Lets drivers confirm this customer's trip history (Trusted Regular badge).
    TripCreditService.syncOwn(uid, 'customer', [updatedBooking]);

    // Free driver schedule blocks
    try {
      const blocksQ = query(collection(db, 'blocks'), where('driverId', '==', updatedBooking.driverId));
      const blocksSnap = await getDocs(blocksQ);
      const matchingBlocks = blocksSnap.docs.filter((d) => d.data().bookingId === updatedBooking.id);
      for (const blockDoc of matchingBlocks) {
        await deleteDoc(doc(db, 'blocks', blockDoc.id));
      }
    } catch (e) {
      console.warn('Could not clean up schedule blocks on trip completion:', e);
    }

    // Notify driver
    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'trip_completed',
        title: 'Trip Completed',
        message: 'Customer confirmed completion. Trip successfully ended!',
        titleKey: 'notif_trip_completed_title',
        messageKey: 'notif_trip_completed_body',
        params: { date: updatedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send trip completed notification:', e);
    }

    return updatedBooking;
  },

  /**
   * V2 Sprint 2: Customer requests extending an accepted/in_progress trip to a later endDate.
   */
  requestTripExtension: async (
    bookingId: string,
    customerId: string,
    payload: { newEndDate: string; extraBonusAmount?: number; note?: string }
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid || uid !== customerId) {
      throw new BookingRuleError('unauthenticated', 'Only the booking customer can request an extension.');
    }

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;
      if (b.customerId !== uid) {
        throw new BookingRuleError('forbidden', 'Only the booking customer can request an extension.');
      }
      if (isBookingExpired(b)) {
        throw new BookingRuleError('extension_expired', 'Cannot extend an expired booking.');
      }

      const quoteRes = calculateTripExtensionQuote(b, payload.newEndDate, payload.extraBonusAmount ?? 0);
      if (!quoteRes.ok) {
        throw new BookingRuleError(`extension_${quoteRes.error}`, `Cannot extend trip: ${quoteRes.error}`);
      }
      if (b.fleetVehicleId) {
        const others = (await TravelCompanyService.getCompanyBookings(uid)).filter((o) => o.id !== b.id);
        if (hasOverlappingFleetVehicleBooking(others, b.fleetVehicleId, b.startDate || b.date, payload.newEndDate)) {
          throw new BookingRuleError('fleet_vehicle_busy', 'This car already has a trip on these dates.');
        }
      }

      const nowIso = new Date().toISOString();
      const pendingExtension = buildTripExtensionRequest(quoteRes.quote, nowIso, payload.note);
      const cleanUpdate = sanitizeForFirestore({ pendingExtension, updatedAt: nowIso });
      tx.update(bookingRef, cleanUpdate);
      updatedBooking = { ...b, ...cleanUpdate };
    });

    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'status_change',
        title: 'Trip Extension Requested',
        message: `Customer requested to extend your trip to ${payload.newEndDate}.`,
        titleKey: 'notif_ext_requested_title',
        messageKey: 'notif_ext_requested_body',
        params: { date: payload.newEndDate },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send extension request notification:', e);
    }

    return updatedBooking;
  },

  /**
   * V2 Sprint 2: Customer withdraws a pending trip extension request.
   */
  cancelTripExtensionRequest: async (bookingId: string, customerId: string): Promise<void> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid || uid !== customerId) {
      throw new BookingRuleError('unauthenticated', 'Only the booking customer can withdraw an extension request.');
    }

    const bookingRef = doc(db, 'bookings', bookingId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;
      if (b.customerId !== uid) {
        throw new BookingRuleError('forbidden', 'Only the booking customer can withdraw an extension request.');
      }
      if (b.pendingExtension?.status !== 'pending') {
        throw new BookingRuleError('extension_not_pending', 'No pending extension request to withdraw.');
      }
      tx.update(bookingRef, {
        pendingExtension: null,
        updatedAt: new Date().toISOString(),
      });
    });
  },

  /**
   * V2 Sprint 2: Driver approves or declines a pending trip extension request.
   * Approval checks driver calendar conflicts and atomically updates both
   * `bookings/{bookingId}` and the driver's `blocks` document using `writeBatch`.
   */
  respondToTripExtension: async (
    bookingId: string,
    driverId: string,
    decision: 'approve' | 'decline',
    declineReason?: string
  ): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid || uid !== driverId) {
      throw new BookingRuleError('unauthenticated', 'Only the assigned driver can respond to this extension.');
    }

    const bookingRef = doc(db, 'bookings', bookingId);
    const snap = await getDoc(bookingRef);
    if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
    const b = { ...snap.data(), id: snap.id } as Booking;
    if (b.driverId !== uid) {
      throw new BookingRuleError('forbidden', 'Only the assigned driver can respond to this extension.');
    }
    const pending = b.pendingExtension;
    if (!pending || pending.status !== 'pending') {
      throw new BookingRuleError('extension_not_pending', 'No pending extension request found.');
    }
    if (b.status !== 'accepted' && b.status !== 'in_progress') {
      throw new BookingRuleError('extension_ineligible_status', 'Trip is no longer eligible for extension.');
    }
    if (isBookingExpired(b)) {
      throw new BookingRuleError('extension_expired', 'Cannot extend an expired booking.');
    }

    const nowIso = new Date().toISOString();

    if (decision === 'decline') {
      const updatedPending = sanitizeForFirestore({
        ...pending,
        status: 'declined' as const,
        respondedAt: nowIso,
        ...(declineReason?.trim() ? { declineReason: declineReason.trim().slice(0, 200) } : {}),
      });
      await updateDoc(bookingRef, {
        pendingExtension: updatedPending,
        updatedAt: nowIso,
      });

      try {
        await NotificationService.createNotification({
          recipientUid: b.customerId,
          type: 'status_change',
          title: 'Trip Extension Declined',
          message: `Driver declined your extension request to ${pending.newEndDate}.`,
          titleKey: 'notif_ext_declined_title',
          messageKey: 'notif_ext_declined_body',
          params: { date: pending.newEndDate },
          relatedBookingId: bookingId,
        });
      } catch (e) {
        console.warn('Could not send extension declined notification:', e);
      }

      return { ...b, pendingExtension: updatedPending, updatedAt: nowIso };
    }

    // Approve path: re-check live driver calendar conflicts on added dates
    const { startIso, endIso } = resolveBookingStartEndIso(b);
    if (!startIso || !endIso) {
      throw new BookingRuleError('invalid_date', 'Booking dates are invalid.');
    }

    const blocksSnap = await getDocs(query(collection(db, 'blocks'), where('driverId', '==', uid)));
    const driverBlocks = blocksSnap.docs.map((d) => ({ ...d.data(), id: d.id } as ScheduleBlock));
    const conflictCheck = hasDriverDateConflict(driverBlocks, bookingId, endIso, pending.newEndDate);
    if (conflictCheck.conflict) {
      throw new BookingRuleError(
        'extension_date_conflict',
        'You already have another booking on those dates.'
      );
    }

    const previousTotalAmount = Math.round(b.agreedPrice ?? b.estimatedRate ?? b.indicativePrice ?? 0);
    const previousTotalDays = Math.max(1, b.daysCount ?? 1);
    const historyEntry: TripExtensionHistoryEntry = sanitizeForFirestore({
      previousEndDate: endIso,
      newEndDate: pending.newEndDate,
      addedDays: pending.addedDays,
      previousTotalDays,
      newTotalDays: pending.newTotalDays,
      previousTotalAmount,
      newTotalAmount: pending.proposedTotalAmount,
      addedAmount: pending.proposedExtraAmount,
      extraBonusAmount: pending.extraBonusAmount,
      ...(typeof pending.foodAllowanceAdded === 'number'
        ? { foodAllowanceAdded: pending.foodAllowanceAdded }
        : {}),
      newBalanceDue: pending.newBalanceDue,
      ...(pending.note ? { note: pending.note } : {}),
      requestedAt: pending.requestedAt,
      approvedAt: nowIso,
      approvedBy: uid,
    });

    const nextHistory = [...(Array.isArray(b.extensionHistory) ? b.extensionHistory : []), historyEntry];

    const bookingUpdate: Record<string, any> = {
      status: b.status,
      endDate: pending.newEndDate,
      daysCount: pending.newTotalDays,
      isMultiDay: pending.newTotalDays > 1,
      agreedPrice: pending.proposedTotalAmount,
      estimatedRate: pending.proposedTotalAmount,
      indicativePrice: pending.proposedTotalAmount,
      collectFromCustomerAmount: pending.newBalanceDue,
      extensionHistory: nextHistory,
      pendingExtension: null,
      updatedAt: nowIso,
    };
    // Case A: If a completion request was pending when the extension was approved,
    // atomically cancel it so the trip stays cleanly active until the new endDate.
    if (b.completionConfirmation?.status === 'pending') {
      bookingUpdate.completionConfirmation = null;
    }

    const batch = writeBatch(db);
    batch.update(bookingRef, bookingUpdate);

    const ownBlocks = driverBlocks.filter((blk) => blk.bookingId === bookingId);
    if (ownBlocks.length > 0) {
      for (const blk of ownBlocks) {
        batch.update(doc(db, 'blocks', blk.id), { endDate: pending.newEndDate });
      }
    } else {
      const newBlockRef = doc(collection(db, 'blocks'));
      batch.set(newBlockRef, {
        id: newBlockRef.id,
        driverId: uid,
        type: 'BOOKED',
        date: b.date,
        startDate: startIso,
        endDate: pending.newEndDate,
        startTime: b.startTime,
        endTime: '23:59',
        bookingId,
      });
    }

    await batch.commit();

    try {
      await NotificationService.createNotification({
        recipientUid: b.customerId,
        type: 'status_change',
        title: 'Trip Extension Approved',
        message: `Your trip is now extended through ${pending.newEndDate}.`,
        titleKey: 'notif_ext_approved_title',
        messageKey: 'notif_ext_approved_body',
        params: { date: pending.newEndDate },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send extension approved notification:', e);
    }

    return { ...b, ...bookingUpdate } as Booking;
  },

  /**
   * Helper: deletes driver schedule blocks associated with a finished/cancelled booking.
   */
  freeDriverScheduleBlocks: async (driverId: string, bookingId: string): Promise<void> => {
    try {
      const db = getFirestore();
      const blocksQ = query(collection(db, 'blocks'), where('driverId', '==', driverId));
      const blocksSnap = await getDocs(blocksQ);
      const matchingBlocks = blocksSnap.docs.filter((d) => d.data().bookingId === bookingId);
      for (const blockDoc of matchingBlocks) {
        await deleteDoc(doc(db, 'blocks', blockDoc.id));
      }
    } catch (e) {
      console.warn('Could not clean up schedule blocks:', e);
    }
  },

  /**
   * Split Mid-Trip Cancellation — Path A (Routine Early End):
   * Customer submits early-end request; booking stays `in_progress` until driver confirms.
   */
  requestMidTripCancel: async (bookingId: string, reason: string): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const update = buildMidTripCancelRequest(b, uid, reason, new Date().toISOString());
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'mid_trip_cancel_requested',
        title: 'Early Trip End Requested',
        message: 'Customer requested to end the active trip early. Please confirm.',
        titleKey: 'notif_mid_trip_cancel_req_title',
        messageKey: 'notif_mid_trip_cancel_req_body',
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send mid-trip cancel request notification:', e);
    }

    return updatedBooking;
  },

  /**
   * Split Mid-Trip Cancellation — Path A (Driver Confirms Early End):
   * Atomically transitions booking to `cancelled_by_customer` and frees driver schedule blocks.
   */
  confirmMidTripCancel: async (bookingId: string): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const update = buildMidTripCancelConfirmation(b, uid, new Date().toISOString());
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    await BookingService.freeDriverScheduleBlocks(updatedBooking.driverId, updatedBooking.id);

    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.customerId,
        type: 'mid_trip_cancel_confirmed',
        title: 'Early Trip End Confirmed',
        message: 'Driver confirmed the early trip termination.',
        titleKey: 'notif_mid_trip_cancel_conf_title',
        messageKey: 'notif_mid_trip_cancel_conf_body',
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send mid-trip cancel confirmation notification:', e);
    }

    return updatedBooking;
  },

  /**
   * Split Mid-Trip Cancellation — Path B (Safety / Rude Driver Escalation):
   * Immediately halts the active trip without waiting for driver confirmation,
   * sets cancellationPenaltyFrozen: true, frees schedule blocks, and files a private Admin report.
   */
  escalateAndCancelMidTrip: async (bookingId: string, reason: string): Promise<Booking> => {
    const db = getFirestore();
    const uid = getAuth().currentUser?.uid;
    if (!uid) throw new BookingRuleError('unauthenticated', 'User must be signed in.');

    const bookingRef = doc(db, 'bookings', bookingId);
    let updatedBooking!: Booking;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(bookingRef);
      if (!snap.exists()) throw new BookingRuleError('not_found', 'Booking not found.');
      const b = { ...snap.data(), id: snap.id } as Booking;

      const update = buildMidTripSafetyEscalationCancel(b, uid, reason, new Date().toISOString());
      tx.update(bookingRef, update);
      updatedBooking = { ...b, ...update };
    });

    await BookingService.freeDriverScheduleBlocks(updatedBooking.driverId, updatedBooking.id);

    try {
      await ReportService.submitReport({
        reportedUserId: updatedBooking.driverId,
        category: 'dangerous_behaviour',
        bookingId: updatedBooking.id,
        safetyEscalation: true,
        penaltyFrozenPendingAdminReview: true,
        description: `[Mid-Trip Safety Escalation] Booking ${updatedBooking.id} (Driver: ${updatedBooking.driverId}). Customer cancellation penalty frozen pending Admin review. Incident details: ${reason.trim()}`,
      });
    } catch (reportErr) {
      console.warn('Private admin report logging failed:', reportErr);
    }

    try {
      await NotificationService.createNotification({
        recipientUid: updatedBooking.driverId,
        type: 'booking_cancelled',
        title: 'Booking Cancelled',
        message: `Customer terminated the active trip for ${updatedBooking.date} (safety escalation).`,
        titleKey: 'notif_booking_cancelled_title',
        messageKey: 'notif_booking_cancelled_cust_body',
        params: { date: updatedBooking.date },
        relatedBookingId: bookingId,
      });
    } catch (e) {
      console.warn('Could not send safety escalation notification:', e);
    }

    return updatedBooking;
  },
};
