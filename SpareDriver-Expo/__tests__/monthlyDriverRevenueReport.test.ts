import {
  filterCompletedBookingsForMonth,
  calculateMonthlyEarningsSummary,
  generateHtmlReport,
  MonthlyEarningsSummary,
} from '../src/utils/pdfReportGenerator';
import { Booking } from '../src/types';

describe('Monthly Driver Revenue PDF Report Generator', () => {
  const mockDriver = {
    id: 'drv_test_123',
    name: 'Rajesh Patil',
    phone: '+919822012345',
  };

  const sampleBookings: Booking[] = [
    // October 2026 completed local booking (1 day)
    {
      id: 'bk_oct_01',
      customerId: 'cust_01',
      customerName: 'Amit Desai',
      driverId: 'drv_test_123',
      date: '2026-10-05',
      startTime: '09:00',
      durationHours: 8,
      pickupLocation: 'Tarabai Park, Kolhapur',
      serviceType: 'local',
      tripType: 'local',
      daysCount: 1,
      estimatedRate: 1300,
      agreedPrice: 1300, // 800 base + 500 food
      foodAllowanceAmount: 500,
      status: 'completed',
      completionConfirmation: {
        status: 'confirmed',
        requestedBy: 'driver',
        confirmedBy: 'customer',
        tollOrExtraCharges: 100, // Parking/tolls
      },
    },
    // October 2026 completed outstation booking (3 days)
    {
      id: 'bk_oct_02',
      customerId: 'cust_02',
      customerName: 'Sunil Jadhav',
      driverId: 'drv_test_123',
      startDate: '2026-10-15',
      endDate: '2026-10-17',
      date: '2026-10-15',
      startTime: '06:00',
      durationHours: 24,
      pickupLocation: 'Rajarampuri, Kolhapur',
      destination: 'Goa',
      serviceType: 'outstation',
      tripType: 'outstation',
      daysCount: 3,
      isMultiDay: true,
      estimatedRate: 4500,
      agreedPrice: 4500, // 3000 base + 1500 food (500*3)
      foodAllowanceAmount: 1500,
      status: 'completed',
      completionConfirmation: {
        status: 'confirmed',
        requestedBy: 'driver',
        confirmedBy: 'customer',
        tollOrExtraCharges: 350, // NH4 toll reimbursement
      },
    },
    // October 2026 in-progress booking (MUST BE EXCLUDED)
    {
      id: 'bk_oct_active',
      customerId: 'cust_03',
      driverId: 'drv_test_123',
      date: '2026-10-20',
      startTime: '10:00',
      durationHours: 4,
      pickupLocation: 'Rankala Lake, Kolhapur',
      serviceType: 'local',
      tripType: 'local',
      daysCount: 1,
      estimatedRate: 1300,
      status: 'in_progress',
    },
    // October 2026 cancelled booking (MUST BE EXCLUDED)
    {
      id: 'bk_oct_cancelled',
      customerId: 'cust_04',
      driverId: 'drv_test_123',
      date: '2026-10-10',
      startTime: '11:00',
      durationHours: 8,
      pickupLocation: 'Station Road, Kolhapur',
      serviceType: 'local',
      tripType: 'local',
      daysCount: 1,
      estimatedRate: 1300,
      status: 'cancelled_by_customer',
    },
    // November 2026 completed booking (DIFFERENT MONTH)
    {
      id: 'bk_nov_01',
      customerId: 'cust_05',
      customerName: 'Priya Kulkarni',
      driverId: 'drv_test_123',
      date: '2026-11-02',
      startTime: '08:00',
      durationHours: 8,
      pickupLocation: 'Nagala Park, Kolhapur',
      serviceType: 'local',
      tripType: 'local',
      daysCount: 1,
      estimatedRate: 1300,
      agreedPrice: 1300,
      foodAllowanceAmount: 500,
      status: 'completed',
    },
  ];

  describe('filterCompletedBookingsForMonth', () => {
    it('filters only completed bookings for October 2026', () => {
      const filtered = filterCompletedBookingsForMonth(sampleBookings, 2026, 10);
      expect(filtered.length).toBe(2);
      expect(filtered.map((b) => b.id)).toEqual(['bk_oct_01', 'bk_oct_02']);
    });

    it('filters completed bookings for November 2026', () => {
      const filtered = filterCompletedBookingsForMonth(sampleBookings, 2026, 11);
      expect(filtered.length).toBe(1);
      expect(filtered[0].id).toBe('bk_nov_01');
    });

    it('returns empty array for months with no completed bookings', () => {
      const filtered = filterCompletedBookingsForMonth(sampleBookings, 2026, 9);
      expect(filtered).toEqual([]);
    });

    it('deduplicates duplicate bookings by id', () => {
      const withDuplicates = [sampleBookings[0], sampleBookings[0], sampleBookings[1]];
      const filtered = filterCompletedBookingsForMonth(withDuplicates, 2026, 10);
      expect(filtered.length).toBe(2);
    });

    it('sorts bookings chronologically ascending', () => {
      const reversed = [sampleBookings[1], sampleBookings[0]];
      const filtered = filterCompletedBookingsForMonth(reversed, 2026, 10);
      expect(filtered[0].id).toBe('bk_oct_01'); // Oct 5
      expect(filtered[1].id).toBe('bk_oct_02'); // Oct 15
    });
  });

  describe('calculateMonthlyEarningsSummary', () => {
    it('correctly calculates driver service earnings vs customer reimbursements', () => {
      const summary = calculateMonthlyEarningsSummary(sampleBookings, mockDriver, 2026, 10);

      expect(summary.driverId).toBe('drv_test_123');
      expect(summary.driverName).toBe('Rajesh Patil');
      expect(summary.month).toBe(10);
      expect(summary.year).toBe(2026);
      expect(summary.monthName).toBe('October');
      expect(summary.completedTripCount).toBe(2);

      // Trip 1: 1 day, total 1300 (800 base + 500 food), tolls 100 => trip total = 1400
      // Trip 2: 3 days, total 4500 (3000 base + 1500 food), tolls 350 => trip total = 4850
      // Total Driver Earnings: 800 + 3000 = 3800
      expect(summary.totalDriverEarnings).toBe(3800);

      // Customer Reimbursements:
      // Food allowance: 500 + 1500 = 2000
      expect(summary.totalFoodAllowance).toBe(2000);
      // Tolls: 100 + 350 = 450
      expect(summary.totalTollsAndExtras).toBe(450);
      // Total Reimbursements: 2000 + 450 = 2450
      expect(summary.totalCustomerReimbursements).toBe(2450);

      // Total Gross Revenue: 3800 + 2450 = 6250
      expect(summary.totalGrossRevenue).toBe(6250);

      // Integrity assertion: driver earnings + customer reimbursements === total gross revenue
      expect(summary.totalDriverEarnings + summary.totalCustomerReimbursements).toBe(
        summary.totalGrossRevenue
      );

      // Phase 6A settlement split: legacy trips without deposit fall entirely under Direct Cash/UPI
      expect(summary.totalDirectCashUpiCollected).toBe(6250);
      expect(summary.totalPlatformSettlements).toBe(0);
      expect(summary.totalPlatformFeesDeducted).toBe(0);

      // Check itemized breakdown
      expect(summary.items.length).toBe(2);
      expect(summary.items[0]).toMatchObject({
        id: 'bk_oct_01',
        date: '2026-10-05',
        customerName: 'Amit Desai',
        tripType: 'local',
        daysCount: 1,
        baseFare: 800,
        foodAllowance: 500,
        tollsAndExtras: 100,
        tripTotal: 1400,
        directCashUpiAmount: 1400,
        platformSettlementAmount: 0,
        platformFeeAmount: 0,
      });

      expect(summary.items[1]).toMatchObject({
        id: 'bk_oct_02',
        date: '2026-10-15',
        customerName: 'Sunil Jadhav',
        tripType: 'outstation',
        daysCount: 3,
        baseFare: 3000,
        foodAllowance: 1500,
        tollsAndExtras: 350,
        tripTotal: 4850,
        directCashUpiAmount: 4850,
        platformSettlementAmount: 0,
        platformFeeAmount: 0,
      });
    });

    it('gracefully handles empty months without NaN or negative amounts', () => {
      const summary = calculateMonthlyEarningsSummary(sampleBookings, mockDriver, 2026, 8);

      expect(summary.completedTripCount).toBe(0);
      expect(summary.totalDriverEarnings).toBe(0);
      expect(summary.totalFoodAllowance).toBe(0);
      expect(summary.totalTollsAndExtras).toBe(0);
      expect(summary.totalCustomerReimbursements).toBe(0);
      expect(summary.totalGrossRevenue).toBe(0);
      expect(summary.items).toEqual([]);
      expect(summary.monthName).toBe('August');
    });
  });

  describe('generateHtmlReport', () => {
    it('generates HTML containing branding, driver details, breakdown table and registered service region context', () => {
      const summary = calculateMonthlyEarningsSummary(sampleBookings, mockDriver, 2026, 10);
      const html = generateHtmlReport(summary);

      expect(html).toContain('SPARE DRIVER');
      expect(html).toContain('Rajesh Patil');
      expect(html).toContain('+919822012345');
      expect(html).toContain('October 2026');
      expect(html).toContain('Registered Service Region, Maharashtra');
      expect(html).toContain('Amit Desai');
      expect(html).toContain('Sunil Jadhav');
      expect(html).toContain('₹3,800'); // Driver Earnings
      expect(html).toContain('₹2,450'); // Customer Reimbursements
      expect(html).toContain('₹6,250'); // Gross Total
      expect(html).toContain('2 Trips');
    });

    it('generates friendly empty state message in HTML for empty months', () => {
      const emptySummary = calculateMonthlyEarningsSummary([], mockDriver, 2026, 7);
      const html = generateHtmlReport(emptySummary);

      expect(html).toContain('No completed trips recorded for July 2026.');
      expect(html).toContain('0 Trips');
      expect(html).toContain('₹0');
    });
  });
});
