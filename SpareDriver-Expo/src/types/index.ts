export interface StandardRateCard {
  version: string;
  effectiveDate: string;
  updatedAt: string;
  updatedBy: string;
  dailyRateLocal: number;         // Platform standard rate: e.g. 800
  dailyRateOutstation: number;    // Platform standard outstation: e.g. 1000
  standardDutyHours: number;      // e.g. 8
  extraHourRate: number;          // e.g. 100/hr
  multiDayDiscountDailyRate?: number; // e.g. 900
  nightAllowance: number;         // e.g. 300
  foodAllowancePerDay: number;    // e.g. 200
  advanceDepositPercent?: number; // e.g. 20
  cancellationPolicyHours?: number; // e.g. 24
  termsAndConditions?: string;
}

export interface DriverSummary {
  id: string;
  name: string;
  initials: string;
  photoUrl?: string;
  verificationStatus: 'verified' | 'pending' | 'rejected' | 'none' | 'unverified' | 'suspended';
  avgRating: number;
  reviewCount: number;
  experienceYears: number;
  indicativeRate: number; // Legacy rate preserved
  isRecommended: boolean;
  about: string;
  reputationScore?: number;
  level?: number;
  serviceArea?: string;
  baseLocation?: TripLocation;       // Operating base for 10 km radius discovery
  distanceKm?: number;               // Distance in km from customer search location (computed at query time)
  phone?: string;
  // Verification details (V1: Driving Licence + Alternative Govt Photo ID; Aadhaar excluded)
  drivingLicenceNumber?: string;
  dlExpiryDate?: string;
  dlVehicleClasses?: string[];
  governmentIdType?: 'pan' | 'voter_id' | 'passport';
  governmentIdNumber?: string;
  rejectionReason?: string;
  verificationDocuments?: DriverVerificationDocument[];
  // DigiLocker verification (Phase 4)
  digiLockerStatus?: 'not_started' | 'awaiting_credentials' | 'consent_pending' | 'verified_pending_admin' | 'verified' | 'failed' | 'expired';
  digiLockerSessionId?: string;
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

export interface DriverDiscoveryFilters {
  date: string;
  time: string;
  durationHours: number;
  endDate?: string;
  tripType?: 'local' | 'outstation';
  customerLocation?: TripLocation;   // Customer pickup location for proximity filtering
  maxRadiusKm?: number;              // Straight-line radius threshold (default: 10 km)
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
  status: 'pending' | 'accepted' | 'rejected' | 'countered' | 'superseded';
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
  agreedAt?: string;                    // set once, when the booking is accepted
  agreedVia?: 'standard' | 'negotiated';     // how agreedPrice was established
  currentOffer?: PriceOffer;
  negotiationHistory?: PriceOffer[];
  rateCardSnapshot?: StandardRateCard;
  createdAt?: string;                   // set once, when the request is created
  updatedAt?: string;
  // Locations (Phase 2 & Phase 3 Multi-Stop)
  pickupArea?: string;
  destinationArea?: string;
  stops?: TripLocation[];               // Legacy/non-private mode fallback; private mode stores in private/trip
  stopAreas?: string[];                 // Locality/area names of intermediate stops (safe before acceptance)
  stopsCount?: number;
  hasPrivateTripDetails?: boolean;
  tripDetailsUpdatedAt?: string;        // last customer edit before acceptance
  // Two-party Trip Start & Completion Confirmations (Phase 4)
  startConfirmation?: TripConfirmationAudit;
  completionConfirmation?: TripConfirmationAudit;
  safetyConcernReported?: boolean;
  safetyConcernDetails?: string;
  safetyReportedAt?: string;
}

/** A trip location chosen by search (Places), typed manually, or from map/device. */
export interface TripLocation {
  address: string;                      // full address or landmark entered/selected
  area: string;                         // locality/area: safe to show before acceptance
  lat?: number;
  lng?: number;
  placeId?: string;
  source: 'manual' | 'places' | 'device' | 'map';
}

/** bookings/{id}/private/trip: exact locations, accessible after acceptance. */
export interface PrivateTripDetails {
  pickup?: TripLocation;
  stops?: TripLocation[];
  destination?: TripLocation;
  updatedAt: string;
}

export type DriverDocumentType =
  | 'driving_licence'
  | 'driving_licence_front'
  | 'driving_licence_back'
  | 'government_id'
  | 'government_id_front'
  | 'government_id_back'
  | 'profile_photo';

export interface DriverVerificationDocument {
  id: string;
  driverId: string;
  documentType: DriverDocumentType;
  type?: string;
  storagePath?: string;
  documentNumberMasked?: string;
  fileUrl: string;
  status: 'pending' | 'verified' | 'rejected';
  submittedAt: string;
  verifiedAt?: string;
  rejectionReason?: string;
  contentType?: string;
  sizeBytes?: number;
  governmentIdType?: 'pan' | 'voter_id' | 'passport';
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
  isVerifiedTrip?: boolean;
  customerReferenceConsent?: boolean;
}

export interface TripConfirmationAudit {
  status: 'none' | 'pending' | 'confirmed' | 'declined' | 'safety_concern';
  requestedBy: 'driver';
  requestedAt?: string;
  driverLocation?: { lat: number; lng: number };
  confirmedBy?: 'customer' | 'system_timeout';
  confirmedAt?: string;
  customerLocation?: { lat: number; lng: number };
  safetyConcernReported?: boolean;
  safetyConcernDetails?: string;
  safetyReportedAt?: string;
  odometerReading?: number;
  tollOrExtraCharges?: number;
}

export interface DigiLockerDocument {
  documentType: 'driving_licence' | 'pan';
  documentNumberMasked: string;
  issuedToName: string;
  issueDate?: string;
  expiryDate?: string;
  verifiedVia: 'digilocker';
}

export interface DigiLockerSession {
  sessionId: string;
  driverId: string;
  driverName?: string;
  status: 'initiated' | 'awaiting_credentials' | 'consent_pending' | 'documents_fetched' | 'completed' | 'expired' | 'cancelled' | 'failed' | 'verified_pending_admin';
  createdAt: string;
  expiresAt: string;
  consentGiven: boolean;
  consentTimestamp?: string;
  fetchedDocuments?: DigiLockerDocument[];
  matchScore?: number;
  requiresAdminReview: boolean;
  adminReviewStatus?: 'pending' | 'approved' | 'rejected';
  error?: string;
}

export interface CustomerReference {
  id: string;
  driverId: string;
  customerId: string;
  customerDisplayName: string; // Privacy-safe: First name + Last initial (e.g., "Rahul S.")
  tripDateMonth: string;       // e.g., "October 2026"
  rating: number;              // 1 to 5
  quote: string;
  consentGiven: boolean;
  consentTimestamp: string;
  consentWithdrawn?: boolean;
}

export interface ReferenceContactRequest {
  id: string;
  driverId: string;
  referenceId: string;
  requesterCustomerId: string;
  requesterName: string;
  status: 'pending' | 'accepted' | 'declined';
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
  bookingId?: string;
  relatedBookingId?: string;
  titleKey?: string;
  messageKey?: string;
  params?: Record<string, string | number>;
}
