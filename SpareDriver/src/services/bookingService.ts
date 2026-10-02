import { MOCK_BOOKINGS, addMockBooking, updateMockBookingStatus } from '../mocks/bookings';
import { Booking } from '../types';

export const BookingService = {
  createBookingRequest: async (bookingData: Omit<Booking, 'id' | 'status'>): Promise<Booking> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const newBooking: Booking = {
          ...bookingData,
          id: `bk_${Date.now()}`,
          status: 'requested',
          replacementAttemptCount: bookingData.isReplacement ? bookingData.replacementAttemptCount : 0
        };
        addMockBooking(newBooking);
        resolve(newBooking);
      }, 500);
    });
  },

  getCustomerBookings: async (customerId: string): Promise<Booking[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_BOOKINGS.filter(b => b.customerId === customerId));
      }, 300);
    });
  },

  getDriverBookings: async (driverId: string): Promise<Booking[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Exclude 'requested' from active schedule
        resolve(MOCK_BOOKINGS.filter(b => b.driverId === driverId && b.status !== 'requested'));
      }, 300);
    });
  },

  getDriverRequests: async (driverId: string): Promise<Booking[]> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_BOOKINGS.filter(b => b.driverId === driverId && b.status === 'requested'));
      }, 300);
    });
  },

  getBookingById: async (bookingId: string): Promise<Booking | undefined> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(MOCK_BOOKINGS.find(b => b.id === bookingId));
      }, 300);
    });
  },

  updateStatus: async (bookingId: string, status: Booking['status']): Promise<Booking> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        updateMockBookingStatus(bookingId, status);
        const updated = MOCK_BOOKINGS.find(b => b.id === bookingId)!;
        resolve(updated);
      }, 300);
    });
  }
};
