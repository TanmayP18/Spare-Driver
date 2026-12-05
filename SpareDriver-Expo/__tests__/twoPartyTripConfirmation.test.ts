import {
  buildTripStartRequest,
  buildTripStartConfirmation,
  buildSafetyConcernReport,
  buildTripCompletionRequest,
  buildTripCompletionConfirmation,
  BookingRuleError,
} from '../src/utils/bookingStateMachine';
import { Booking } from '../src/types';

describe('FEATURE 3 — Two-Party Trip Start & Completion Confirmation', () => {
  const baseBooking: Booking = {
    id: 'b-start-101',
    customerId: 'cust-999',
    driverId: 'drv-777',
    customerName: 'Aarav Patel',
    driverSummary: { name: 'Sanjay Shinde' } as any,
    date: '2026-10-25',
    startDate: '2026-10-25',
    endDate: '2026-10-25',
    daysCount: 1,
    pickupLocation: 'Rankala Lake, Kolhapur',
    serviceType: 'local_daily',
    tripType: 'local',
    startTime: '09:00 AM',
    durationHours: 8,
    estimatedRate: 1300,
    status: 'accepted',
    agreedPrice: 1300,
  };

  describe('1. Trip Start Two-Party Workflow', () => {
    test('driver initiates trip start request ("Driver has arrived")', () => {
      const now = '2026-10-25T09:00:00.000Z';
      const coords = { lat: 16.6913, lng: 74.2244 };
      const update = buildTripStartRequest(baseBooking, 'drv-777', now, coords);

      expect(update.startConfirmation).toBeDefined();
      expect(update.startConfirmation?.status).toBe('pending');
      expect(update.startConfirmation?.requestedBy).toBe('driver');
      expect(update.startConfirmation?.requestedAt).toBe(now);
      expect(update.startConfirmation?.driverLocation).toEqual(coords);
      // Status remains accepted until customer confirms
      expect(update.status).toBeUndefined();
    });

    test('rejects trip start request from non-driver actor', () => {
      expect(() => {
        buildTripStartRequest(baseBooking, 'cust-999', new Date().toISOString());
      }).toThrow(BookingRuleError);

      expect(() => {
        buildTripStartRequest(baseBooking, 'stranger', new Date().toISOString());
      }).toThrow('Only the assigned driver can request trip start');
    });

    test('customer confirms driver arrival and transitions status to in_progress', () => {
      const bookingWithRequest: Booking = {
        ...baseBooking,
        startConfirmation: {
          status: 'pending',
          requestedBy: 'driver',
          requestedAt: '2026-10-25T09:00:00.000Z',
        },
      };

      const now = '2026-10-25T09:05:00.000Z';
      const custCoords = { lat: 16.6914, lng: 74.2245 };
      const update = buildTripStartConfirmation(bookingWithRequest, 'cust-999', now, custCoords);

      expect(update.status).toBe('in_progress');
      expect(update.startConfirmation?.status).toBe('confirmed');
      expect(update.startConfirmation?.confirmedBy).toBe('customer');
      expect(update.startConfirmation?.confirmedAt).toBe(now);
      expect(update.startConfirmation?.customerLocation).toEqual(custCoords);
    });

    test('rejects customer start confirmation if driver has not requested start yet', () => {
      expect(() => {
        buildTripStartConfirmation(baseBooking, 'cust-999', new Date().toISOString());
      }).toThrow('Driver has not yet requested to start the trip');
    });

    test('customer reports safety concern: halts trip start and records audit log', () => {
      const bookingWithRequest: Booking = {
        ...baseBooking,
        startConfirmation: {
          status: 'pending',
          requestedBy: 'driver',
          requestedAt: '2026-10-25T09:00:00.000Z',
        },
      };

      const now = '2026-10-25T09:03:00.000Z';
      const reason = 'Driver is not at the pickup point and cannot be reached.';
      const update = buildSafetyConcernReport(bookingWithRequest, 'cust-999', reason, now);

      expect(update.startConfirmation?.status).toBe('safety_concern');
      expect(update.safetyConcernReported).toBe(true);
      expect(update.safetyConcernDetails).toBe(reason);
      expect(update.safetyReportedAt).toBe(now);
      // Status does NOT transition to in_progress
      expect(update.status).toBeUndefined();
    });
  });

  describe('2. Trip Completion Two-Party Workflow', () => {
    const inProgressBooking: Booking = {
      ...baseBooking,
      status: 'in_progress',
      startConfirmation: {
        status: 'confirmed',
        requestedBy: 'driver',
        confirmedBy: 'customer',
        confirmedAt: '2026-10-25T09:05:00.000Z',
      },
    };

    test('driver initiates trip completion request with optional toll/extras', () => {
      const now = '2026-10-25T17:00:00.000Z';
      const details = {
        odometerReading: 12450,
        tollOrExtraCharges: 250,
        location: { lat: 16.7050, lng: 74.2433 },
      };
      const update = buildTripCompletionRequest(inProgressBooking, 'drv-777', now, details);

      expect(update.completionConfirmation).toBeDefined();
      expect(update.completionConfirmation?.status).toBe('pending');
      expect(update.completionConfirmation?.requestedBy).toBe('driver');
      expect(update.completionConfirmation?.requestedAt).toBe(now);
      expect(update.completionConfirmation?.tollOrExtraCharges).toBe(250);
      expect(update.completionConfirmation?.odometerReading).toBe(12450);
      // Status remains in_progress until customer confirms
      expect(update.status).toBeUndefined();
    });

    test('customer confirms arrival and transitions status to completed', () => {
      const bookingWithCompRequest: Booking = {
        ...inProgressBooking,
        completionConfirmation: {
          status: 'pending',
          requestedBy: 'driver',
          requestedAt: '2026-10-25T17:00:00.000Z',
          tollOrExtraCharges: 250,
        },
      };

      const now = '2026-10-25T17:04:00.000Z';
      const custCoords = { lat: 16.7051, lng: 74.2435 };
      const update = buildTripCompletionConfirmation(bookingWithCompRequest, 'cust-999', now, custCoords);

      expect(update.status).toBe('completed');
      expect(update.completionConfirmation?.status).toBe('confirmed');
      expect(update.completionConfirmation?.confirmedBy).toBe('customer');
      expect(update.completionConfirmation?.confirmedAt).toBe(now);
      expect(update.completionConfirmation?.customerLocation).toEqual(custCoords);
    });

    test('rejects customer completion confirmation if driver has not requested completion', () => {
      expect(() => {
        buildTripCompletionConfirmation(inProgressBooking, 'cust-999', new Date().toISOString());
      }).toThrow('Driver has not yet requested trip completion');
    });

    test('rejects trip completion if booking is not in_progress', () => {
      expect(() => {
        buildTripCompletionRequest(baseBooking, 'drv-777', new Date().toISOString());
      }).toThrow('Trip can only be completed from in_progress status');
    });
  });
});
