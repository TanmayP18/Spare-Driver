import { Report, UserSummary, AdminStats } from '../types';
import { MOCK_DRIVERS } from './drivers';
import { MOCK_BOOKINGS } from './bookings';

export let MOCK_REPORTS: Report[] = [
  {
    id: 'rep_1',
    reporterId: 'cust_1',
    reporterName: 'Amit Patel',
    reportedUserId: MOCK_DRIVERS[0].id,
    reportedUserName: MOCK_DRIVERS[0].name,
    category: 'unprofessional',
    description: 'Driver was very rude during the trip.',
    status: 'open',
    date: '10 Oct 2026'
  },
  {
    id: 'rep_2',
    reporterId: MOCK_DRIVERS[1].id,
    reporterName: MOCK_DRIVERS[1].name,
    reportedUserId: 'cust_2',
    reportedUserName: 'Sneha Rao',
    category: 'misconduct',
    description: 'Customer refused to pay toll charges.',
    status: 'under_review',
    date: '12 Oct 2026'
  }
];

export let MOCK_USERS: UserSummary[] = [
  {
    id: 'cust_1',
    name: 'Amit Patel',
    role: 'customer',
    status: 'active',
    completedTrips: 12
  },
  {
    id: 'cust_2',
    name: 'Sneha Rao',
    role: 'customer',
    status: 'active',
    completedTrips: 5
  },
  ...MOCK_DRIVERS.map(d => ({
    id: d.id,
    name: d.name,
    role: 'driver' as const,
    status: 'active' as const,
    verificationStatus: (d.verificationStatus === 'none' ? 'unverified' : d.verificationStatus) as any,
    rating: d.avgRating,
    completedTrips: 45
  }))
];

export const getAdminStats = (): AdminStats => {
  const pendingVerifications = MOCK_USERS.filter(u => u.verificationStatus === 'pending').length;
  const activeBookings = MOCK_BOOKINGS.filter(b => b.status === 'accepted' || b.status === 'in_progress').length;
  const completedBookings = MOCK_BOOKINGS.filter(b => b.status === 'completed').length;
  const openReports = MOCK_REPORTS.filter(r => r.status === 'open').length;

  return {
    totalUsers: MOCK_USERS.length,
    customers: MOCK_USERS.filter(u => u.role === 'customer').length,
    drivers: MOCK_USERS.filter(u => u.role === 'driver').length,
    pendingVerifications,
    activeBookings,
    completedBookings,
    openReports
  };
};

export const updateMockReport = (id: string, status: Report['status']) => {
  const index = MOCK_REPORTS.findIndex(r => r.id === id);
  if (index > -1) MOCK_REPORTS[index].status = status;
};

export const updateMockUserVerification = (id: string, status: 'verified' | 'rejected' | 'suspended') => {
  const index = MOCK_USERS.findIndex(u => u.id === id);
  if (index > -1) MOCK_USERS[index].verificationStatus = status as any;
  
  // Keep in sync with drivers mock
  const driverIndex = MOCK_DRIVERS.findIndex(d => d.id === id);
  if (driverIndex > -1 && (status === 'verified' || status === 'rejected')) {
    MOCK_DRIVERS[driverIndex].verificationStatus = status;
  }
};
