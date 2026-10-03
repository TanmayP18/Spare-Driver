import { getFirestore, collection, getDocs, doc, setDoc, updateDoc, getDoc, query, where, writeBatch } from '@react-native-firebase/firestore';
import { Booking } from '../types';

export const BookingService = {
  createBookingRequest: async (bookingData: Omit<Booking, 'id' | 'status'>): Promise<Booking> => {
    try {
      const db = getFirestore();
      const bookingRef = doc(collection(db, 'bookings'));
      const newBooking: Booking = {
        ...bookingData,
        id: bookingRef.id,
        status: 'requested',
        replacementAttemptCount: bookingData.isReplacement ? bookingData.replacementAttemptCount : 0
      };
      await setDoc(bookingRef, newBooking);

      import('./notificationService').then(({ NotificationService }) => {
        NotificationService.createNotification({
          recipientUid: newBooking.driverId,
          type: 'new_booking',
          title: 'New Booking Request',
          message: `You have a new booking request for ${newBooking.date}.`,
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
      return snap.docs.map(d => d.data() as Booking);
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
      return snap.docs.map(d => d.data() as Booking).filter(b => b.status !== 'requested');
    } catch (e) {
      console.error("Error getting driver bookings", e);
      return [];
    }
  },

  getDriverRequests: async (driverId: string): Promise<Booking[]> => {
    try {
      const db = getFirestore();
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId), where('status', '==', 'requested'));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as Booking);
    } catch (e) {
      console.error("Error getting driver requests", e);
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

      // Calculate new end time
      const [hrs, mins] = b.startTime.split(':').map(Number);
      const endHrs = hrs + Math.floor(b.durationHours);
      const endMins = mins + (b.durationHours % 1) * 60;
      const endHrFormatted = Math.floor(endHrs + endMins / 60).toString().padStart(2, '0');
      const endMinFormatted = Math.floor(endMins % 60).toString().padStart(2, '0');
      const endTimeStr = `${endHrFormatted}:${endMinFormatted}`;

      if (status === 'accepted') {
        // Check overlap
        const q = query(
          collection(db, 'blocks'),
          where('driverId', '==', b.driverId),
          where('date', '==', b.date)
        );
        const blocksSnap = await getDocs(q);
        
        const toMinutes = (timeStr: string) => {
          const [h, m] = timeStr.split(':').map(Number);
          return h * 60 + m;
        };
        const reqStart = toMinutes(b.startTime);
        const reqEnd = toMinutes(endTimeStr);

        for (const blockDoc of blocksSnap.docs) {
          const block = blockDoc.data();
          const blockStart = toMinutes(block.startTime);
          const blockEnd = toMinutes(block.endTime);

          if (reqStart < blockEnd && reqEnd > blockStart) {
            throw new Error("This driver is no longer available for this time.");
          }
        }
      }

      const batch = writeBatch(db);
      batch.update(bookingRef, { status });

      if (status === 'accepted') {
        const blockRef = doc(collection(db, 'blocks'));
        batch.set(blockRef, {
          id: blockRef.id,
          driverId: b.driverId,
          type: 'BOOKED',
          date: b.date,
          startTime: b.startTime,
          endTime: endTimeStr,
          bookingId: b.id
        });
      }

      await batch.commit();

      const updatedSnap = await getDoc(bookingRef);
      const updatedBooking = updatedSnap.data() as Booking;

      import('./notificationService').then(({ NotificationService }) => {
        let title = 'Booking Update';
        let message = `Your booking on ${updatedBooking.date} is now ${status}.`;
        let recipientUid = updatedBooking.customerId; // Typically driver updates status, so notify customer

        if (status === 'accepted') {
          title = 'Booking Accepted';
          message = `Driver has accepted your booking for ${updatedBooking.date}.`;
        } else if (status === 'rejected') {
          title = 'Booking Rejected';
          message = `Driver is unavailable for your request on ${updatedBooking.date}.`;
        } else if (status === 'cancelled_by_customer') {
          title = 'Booking Cancelled';
          message = `Customer cancelled the booking for ${updatedBooking.date}.`;
          recipientUid = updatedBooking.driverId; // Notify driver
        }

        NotificationService.createNotification({
          recipientUid,
          type: 'status_change',
          title,
          message,
          relatedBookingId: updatedBooking.id
        });
      });

      return updatedBooking;
    } catch (e) {
      console.error("Error updating booking status", e);
      throw e;
    }
  }
};
