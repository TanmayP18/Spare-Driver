import { CustomerService } from './customerService';
import { DriverService } from './driverService';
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
      const q = query(collection(db, 'bookings'), where('driverId', '==', driverId), where('status', '==', 'requested'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ ...d.data(), id: d.id } as Booking));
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

      if (b.status === status) return b;
      if (status === 'accepted' && b.status !== 'requested') {
        throw new Error("Booking is no longer requested");
      }

      // Helper to parse "03:30 PM" to minutes from midnight
      const parseTimeToMinutes = (timeStr: string) => {
        const [timePart, modifier] = timeStr.split(' ');
        let [h, m] = timePart.split(':').map(Number);
        if (h === 12) h = 0;
        if (modifier === 'PM') h += 12;
        return h * 60 + m;
      };

      // Helper to format minutes to "03:30 PM"
      const formatMinutesToTime = (totalMins: number) => {
        const h24 = Math.floor(totalMins / 60) % 24;
        const m = Math.round(totalMins % 60);
        const modifier = h24 >= 12 ? 'PM' : 'AM';
        let h12 = h24 % 12;
        if (h12 === 0) h12 = 12;
        return `${h12}:${m.toString().padStart(2, '0')} ${modifier}`;
      };

      const reqStartMinutes = parseTimeToMinutes(b.startTime);
      const reqEndMinutes = reqStartMinutes + Math.round(b.durationHours * 60);
      const endTimeStr = formatMinutesToTime(reqEndMinutes);

      if (status === 'accepted') {
        // Check overlap
        const q = query(
          collection(db, 'blocks'),
          where('driverId', '==', b.driverId),
          where('date', '==', b.date)
        );
        const blocksSnap = await getDocs(q);
        
        const toMinutes = parseTimeToMinutes;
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
