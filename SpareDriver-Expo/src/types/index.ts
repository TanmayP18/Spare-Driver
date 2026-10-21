export interface DriverSummary {
  id: string;
  name: string;
  initials: string;
  verificationStatus: 'verified' | 'pending' | 'rejected' | 'none';
  avgRating: number;
  reviewCount: number;
  experienceYears: number;
  indicativeRate: number; // Legacy rate preserved
  isRecommended: boolean;
  about: string;
  reputationScore?: number;
  level?: number;
  serviceArea?: string;
  phone?: string;
  // Daily pricing additions
  dailyRateLocal?: number;       // e.g. 800 (Local day rate)
  dailyRateOutstation?: number;  // e.g. 1000 (Outstation day rate)
  multiDayDailyRate?: number;    // optional discounted rate for multi-day trips
  extraHourRate?: number;        // optional hourly extension rate
  advanceDepositRequired?: number; // optional advance deposit
  foodAllowancePerDay?: number;  // optional default food allowance
  customTerms?: string;          // optional driver custom terms & rules
  distanceRatePerKm?: number;    // optional per km rate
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

export type BookingStatus = 
  | 'requested' 
  | 'negotiating'
  | 'accepted' 
  | 'in_progress' 
  | 'completed' 
  | 'cancelled_by_customer' 
  | 'cancelled_by_driver' 
  | 'rejected';

export interface PriceOffer {
  id: string;
  bookingId: string;
  amount: number;
  proposedBy: 'customer' | 'driver';
  proposedByName?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  createdAt: string;
  note?: string;
}

export interface BookingMessage {
  id: string;
  bookingId: string;
  senderId: string;
  senderRole: 'customer' | 'driver' | 'system';
  senderName: string;
  text: string;
  createdAt: string;
  type: 'chat' | 'price_offer' | 'offer_accepted' | 'offer_rejected' | 'offer_countered' | 'system';
  offerAmount?: number;
}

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
  startDate?: string;
  endDate?: string;
  isMultiDay?: boolean;
  cancellationReason?: string;
  rejectionReason?: string;
  // Daily Pricing & Negotiation Additions
  tripType?: 'local' | 'outstation';
  destination?: string;
  daysCount?: number;
  estimatedPickupTime?: string;
  estimatedReturnTime?: string;
  distanceKm?: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  foodAllowanceAmount?: number;
  accommodation?: 'not_required' | 'provided_by_customer' | 'allowance';
  additionalRequirements?: string;
  indicativePrice?: number;
  agreedPrice?: number;
  currentOffer?: PriceOffer;
  negotiationHistory?: PriceOffer[];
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
  date: string; // YYYY-MM-DD or display date
  startTime: string; // HH:mm or hh:mm AM/PM
  endTime: string; // HH:mm or hh:mm AM/PM
  startDate?: string;
  endDate?: string;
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
  titleKey?: string;
  messageKey?: string;
  params?: Record<string, string | number>;
}
