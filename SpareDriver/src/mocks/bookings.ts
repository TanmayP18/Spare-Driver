import { Booking } from '../types';
import { MOCK_DRIVERS } from './drivers';

export let MOCK_BOOKINGS: Booking[] = [
  {
    id: 'bk_mock_1',
    customerId: 'cust_mock_1',
    customerName: 'Anil Sharma',
    customerReliability: 'Excellent',
    driverId: MOCK_DRIVERS[0].id,
    date: '10 Oct 2026',
    startTime: '09:00 AM',
    durationHours: 4,
    pickupLocation: 'Andheri West',
    serviceType: 'driver_only',
    estimatedRate: 1600,
    status: 'completed',
    driverSummary: MOCK_DRIVERS[0]
  },
  {
    id: 'bk_mock_2',
    customerId: 'cust_mock_2',
    customerName: 'Priya Desai',
    customerReliability: 'Good',
    driverId: MOCK_DRIVERS[0].id, // This allows driver_mock_1 to see a pending request
    date: '15 Oct 2026',
    startTime: '10:00 AM',
    durationHours: 8,
    pickupLocation: 'Bandra East',
    serviceType: 'driver_only',
    estimatedRate: 3200,
    status: 'requested',
    driverSummary: MOCK_DRIVERS[0]
  }
];

export const addMockBooking = (booking: Booking) => {
  MOCK_BOOKINGS = [booking, ...MOCK_BOOKINGS];
};

export const updateMockBookingStatus = (id: string, status: Booking['status']) => {
  const index = MOCK_BOOKINGS.findIndex(b => b.id === id);
  if (index > -1) {
    MOCK_BOOKINGS[index] = { ...MOCK_BOOKINGS[index], status };
  }
};
