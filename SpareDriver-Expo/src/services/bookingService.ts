import { CustomerService } from './customerService';
import { DriverService } from './driverService';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  updateDoc, 
  getDoc, 
  query, 
  where, 
  writeBatch,
  runTransaction,
  deleteDoc
} from '@react-native-firebase/firestore';
import { Booking, ScheduleBlock } from '../types';
import { 
  createTimeInterval, 
  hasIntervalOverlap, 
  checkBookingConflict, 
  bookingToInterval, 
  formatIsoToDisplay 
} from '../utils/scheduleUtils';

export const BookingService = {
  createBookingRequest: async (bookingData: Omit<Booking, 'id' | 'status'>): Promise<Booking> => {
    try {
      const db = getFirestore();
      const bookingRef = doc(collection(db, 'bookings'));
      
      const interval = createTimeInterval({
        startDate: bookingData.startDate,
        endDate: bookingData.endDate,
        date: bookingData.date,
        startTime: bookingData.startTime,
        durationHours: bookingData.durationHours,
      });

      const newBooking: Booking = {
        ...bookingData,
        id: bookingRef.id,
        status: 'requested',
        replacementAttemptCount: bookingData.isReplacement ? bookingData.replacementAttemptCount : 0,
        startDate: bookingData.startDate || interval.startDate,
        endDate: bookingData.endDate || interval.endDate,
        isMultiDay: bookingData.isMultiDay !== undefined 
          ? bookingData.isMultiDay 
          : (interval.startDate !== interval.endDate),
        date: bookingData.date || formatIsoToDisplay(interval.startDate),
      };
      await setDoc(bookingRef, newBooking);

      import('./notificationService').then(({ NotificationService }) => {
        NotificationService.createNotification({
          recipientUid: newBooking.driverId,
          type: 'new_booking',
          title: 'New Booking Request',
          message: `You have a new booking request for ${newBooking.date}.`,
          titleKey: 'notif_new_booking_title',
          messageKey: 'notif_new_booking_body',
          params: { date: newBooking.date },
          relatedBookingId: newBooking.id
        });
      });

      return newBooking;
    } catch (e) {
      console.error("Error creating booking", e);
      throw e;
    }
  },

  getCustomerBookings: async (customerId: string): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('customerId', '==', customerId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking));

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
      return [];
    }
  },

  getDriverBookings: async (driverId: string): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking)).filter(b => b.status !== 'requested');

      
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
      return [];
    }
  },

  getDriverRequests: async (driverId: string): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId));
      const snap = await getDocs(q);
      const bookings = snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking));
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
      return [];
    }
  },

  getActiveCustomerBookings: async (customerId: string): Promise<Booking[]> => {
    try {
      const all = await BookingService.getCustomerBookings(customerId);
      const activeStatuses = ['requested', 'negotiating', 'accepted', 'in_progress'];
      return all.filter(b => activeStatuses.includes(b.status));
    } catch (e) {
      console.error("Error getting active customer bookings", e);
      return [];
    }
  },

  getActiveDriverBookings: async (driverId: string): Promise<Booking[]> => {
    try {
      const all = await BookingService.getDriverBookings(driverId);
      const activeStatuses = ['accepted', 'in_progress'];
      return all.filter(b => activeStatuses.includes(b.status));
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
      return docSnap.data() as Booking;
    } catch (e) {
      console.error("Error getting booking", e);
      return undefined;
    }
  },

  updateStatus: async (bookingId: string, status: Booking['status']): Promise<Booking> => {
    try {
      const db = getFirestore();
      const bookingRef = doc(db, 'bookings', bookingId);

      const docSnap = await getDoc(bookingRef);
      if (!docSnap.exists()) throw new Error("Booking not found");
      const b = docSnap.data() as Booking;

      if (b.status === status) return b;
      if (status === 'accepted' && b.status !== 'requested' && b.status !== 'negotiating') {
        throw new Error("Booking is no longer requested or negotiating");
      }

      const reqInterval = bookingToInterval(b);

      if (status === 'accepted') {
        // Query ALL blocks for this driver to ensure zero conflict
        const blocksQuery = query(
          collection(db, 'blocks'),
          where('driverId', '==', b.driverId)
        );
        const blocksSnap = await getDocs(blocksQuery);
        const driverBlocks = blocksSnap.docs.map(d => ({ ...d.data(), id: d.id } as ScheduleBlock));

        const hasConflict = checkBookingConflict(b, driverBlocks);
        if (hasConflict) {
          throw new Error("This driver is no longer available for this time slot due to a scheduling conflict.");
        }
      }

      // Concurrency protection: Use runTransaction to atomically verify status and transition
      await runTransaction(db, async (transaction) => {
        const freshSnap = await transaction.get(bookingRef);
        if (!freshSnap.exists()) throw new Error("Booking not found");
        const freshData = freshSnap.data() as Booking;

        if (status === 'accepted' && freshData.status !== 'requested' && freshData.status !== 'negotiating') {
          throw new Error("Booking has already been updated by another process");
        }

        transaction.update(bookingRef, { status });
      });

      // Post-transaction handling: blocks creation/cleanup and auto-rejections
      if (status === 'accepted') {
        // 1. Create schedule block for driver (idempotent check)
        const existingBlocksQuery = query(
          collection(db, 'blocks'),
          where('bookingId', '==', b.id)
        );
        const existingSnap = await getDocs(existingBlocksQuery);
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

        // 2. Automatically decline/reject any conflicting pending requests or negotiations for the same driver
        try {
          const pendingQ = query(
            collection(db, 'bookings'),
            where('driverId', '==', b.driverId)
          );
          const pendingSnap = await getDocs(pendingQ);
          const conflictingPending = pendingSnap.docs
            .map(d => ({ ...d.data(), id: d.id } as Booking))
            .filter(other => 
              (other.status === 'requested' || other.status === 'negotiating') &&
              other.id !== b.id && 
              hasIntervalOverlap(reqInterval, bookingToInterval(other))
            );

          for (const pending of conflictingPending) {
            await updateDoc(doc(db, 'bookings', pending.id), {
              status: 'rejected',
              rejectionReason: 'Driver accepted another booking for this overlapping time slot'
            });

            import('./notificationService').then(({ NotificationService }) => {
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
        } catch (pendingErr) {
          console.warn("Failed to auto-reject conflicting pending requests:", pendingErr);
        }
      } else if (status === 'cancelled_by_customer' || status === 'cancelled_by_driver') {
        // Clean up corresponding block(s) to free driver schedule
        try {
          const blocksQ = query(
            collection(db, 'blocks'),
            where('driverId', '==', b.driverId)
          );
          const blocksSnap = await getDocs(blocksQ);
          const matchingBlocks = blocksSnap.docs.filter(d => d.data().bookingId === b.id);
          for (const blockDoc of matchingBlocks) {
            await deleteDoc(doc(db, 'blocks', blockDoc.id));
          }
        } catch (cleanupErr) {
          console.warn("Failed to clean up cancelled booking block:", cleanupErr);
        }
      }

      const updatedSnap = await getDoc(bookingRef);
      const updatedBooking = updatedSnap.data() as Booking;

      import('./notificationService').then(({ NotificationService }) => {
        let title = 'Booking Update';
        let message = `Your booking on ${updatedBooking.date} is now ${status}.`;
        let titleKey = 'notif_booking_update_title';
        let messageKey = 'notif_booking_update_body';
        let params: Record<string, string | number> = { date: updatedBooking.date, status };
        let recipientUid = updatedBooking.customerId;

        if (status === 'accepted') {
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
      });

      return updatedBooking;
    } catch (e) {
      console.error("Error updating booking status", e);
      throw e;
    }
  },

  getMyDrivers: async (customerId: string): Promise<any[]> => {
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
      return [];
    }
  }
};
