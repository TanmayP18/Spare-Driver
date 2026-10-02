export interface DriverSummary {
  id: string;
  name: string;
  initials: string;
  verificationStatus: 'verified' | 'pending' | 'rejected' | 'none';
  avgRating: number;
  reviewCount: number;
  experienceYears: number;
  indicativeRate: number;
  isRecommended: boolean;
  about: string;
  reputationScore?: number;
  level?: number;
  serviceArea?: string;
}

export type BookingStatus = 'requested' | 'accepted' | 'in_progress' | 'completed' | 'cancelled_by_customer' | 'cancelled_by_driver' | 'rejected';

export interface Booking {
  id: string;
  customerId: string;
  customerName?: string;
  customerReliability?: string;
  driverId: string;
  date: string;
  startTime: string;
  durationHours: number;
  pickupLocation: string;
  serviceType: string;
  estimatedRate: number;
  status: BookingStatus;
  notes?: string;
  driverSummary?: DriverSummary;
  isReplacement?: boolean;
  originalBookingId?: string;
  replacementAttemptCount?: number;
}

export interface NotificationPayload {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  type: string;
}

export interface Review {
  id: string;
  bookingId: string;
  driverId: string;
  rating: number;
  text: string;
  date?: string;
  customerName?: string;
}

export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  category: 'misconduct' | 'incorrect_info' | 'unprofessional' | 'other';
  description?: string;
  status: ReportStatus;
  date: string;
}

export interface UserSummary {
  id: string;
  name: string;
  role: 'customer' | 'driver';
  status: 'active' | 'suspended';
  verificationStatus?: 'verified' | 'pending' | 'rejected' | 'unverified';
  rating?: number;
  completedTrips: number;
}

export interface AdminStats {
  totalUsers: number;
  customers: number;
  drivers: number;
  pendingVerifications: number;
  activeBookings: number;
  completedBookings: number;
  openReports: number;
}

export interface AvailabilitySlot {
  id: string;
  driverId: string;
  date: string;
  startTime: string;
  endTime: string;
}
