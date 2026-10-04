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
  phone?: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: string;
  rating: number;
  completedTrips: number;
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
  driverSummary?: DriverSummary & { phone?: string };
  customerSummary?: { id: string; name: string; reliabilityScore: number; phone?: string };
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

export type BlockType = 'UNAVAILABLE' | 'BOOKED';

export interface ScheduleBlock {
  id: string;
  driverId: string;
  type: BlockType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  reason?: string;
  bookingId?: string;
}

export interface Review {
  id: string;
  bookingId: string;
  reviewerUid: string;
  reviewerName?: string;
  revieweeUid: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  recipientUid: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  relatedBookingId?: string;
}
