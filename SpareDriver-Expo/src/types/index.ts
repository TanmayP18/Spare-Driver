import type { SavedGarageCar } from '../utils/customerTrustUtils';

/** One permanent role per mobile number (phone_registry). */
export type UserRole = 'customer' | 'driver' | 'travel_company' | 'admin';
/** Roles a person can pick at sign-up. */
export type RegistrationRole = Exclude<UserRole, 'admin'>;

export type VehicleType = 'hatchback' | 'sedan' | 'suv_muv' | 'luxury';
export type TransmissionType = 'manual' | 'automatic';
export type TripDirection = 'round_trip' | 'one_way';

export interface DailyRateCard {
  local: number;
  multiDay: number;
  outstation: number;
}

export interface StandardRateCard {
  version: string;
  effectiveDate: string;
  updatedAt: string;
  updatedBy: string;
  dailyRateLocal: number;         // Platform minimum floor (Local): e.g. 800
  dailyRateOutstation: number;    // Platform minimum floor (Outstation): e.g. 1000
  standardDutyHours: number;      // e.g. 8
  extraHourRate: number;          // Standardized: 100/hr
  multiDayDiscountDailyRate?: number; // Platform minimum floor (Multi-day): e.g. 900
  nightAllowance: number;         // Discontinued (0)
  foodAllowancePerDay: number;    // Standardized: 500
  advanceDepositPercent?: number; // e.g. 20
  cancellationPolicyHours?: number; // e.g. 24
  termsAndConditions?: string;
  // Phase 4A Hybrid Pricing Policy additions
  outstationOneWayReturnAllowance?: number; // e.g. 500
  /** @deprecated Removed in V2 Sprint 1 (flat daily outstation rate; kept at 0 for schema compatibility). */
  outstationIncludedKmPerDay?: number;
  /** @deprecated Removed in V2 Sprint 1 (no ₹3/km extra distance surcharge; kept at 0 for schema compatibility). */
  outstationExtraKmRate?: number;
  suvMultiplier?: number;                   // e.g. 1.15
  luxuryMultiplier?: number;                // e.g. 1.30
  // Phase 6A Deposit Escrow & Cancellation Window Defaults
  confirmationDepositAmount?: number;       // e.g. 210 (200 driver advance + 10 platform fee)
  platformBookingFee?: number;              // e.g. 10 (paid by the customer on top of the fare)
  freeCancellationHours?: number;           // e.g. 8
  sameDayGraceMinutes?: number;             // e.g. 15
  paymentWindowMinutes?: number;            // e.g. 30
  // V2 Sprint 1 immutable booking rate snapshot fields
  local?: number;
  multiDay?: number;
  outstation?: number;
  overtimePerHour?: number;
  capturedAt?: string;
}

export interface RecommendationReasonDescriptor {
  key: string;
  params?: Record<string, string | number>;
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
  // Daily pricing additions (V2 Sprint 1 driver-editable 3 base daily rates)
  rateCard?: DailyRateCard;
  dailyRateLocal?: number;       // e.g. 800 (Local day rate)
  dailyRateOutstation?: number;  // e.g. 1000 (Outstation day rate)
  multiDayDailyRate?: number;    // per-day rate for multi-day trips
  extraHourRate?: number;        // optional hourly extension rate
  advanceDepositRequired?: number; // optional advance deposit
  foodAllowancePerDay?: number;  // optional default food allowance
  customTerms?: string;          // optional driver custom terms & rules
  distanceRatePerKm?: number;    // optional per km rate
  // Phase 5 Explainable AI Recommendation & Cached AI Review Summary
  status?: 'active' | 'suspended';
  completedTrips?: number;
  cancelledTrips?: number;
  completionRate?: number;
  recommendationScore?: number;
  recommendationReasons?: string[];
  recommendationReasonDescriptors?: RecommendationReasonDescriptor[];
  aiReviewSummary?: string;
  aiReviewSummaryUpdatedAt?: string;
  aiReviewSummaryReviewCount?: number;
  aiReviewSummarySource?: 'gemini' | 'extractive';
  // Driver payout UPI ID (only editable once verified)
  upiId?: string;
  isAvailable?: boolean;
  // V2 Sprint 5 Skill, Drivetrain & Route Comfort Badges
  skillProfile?: DriverSkillProfile;
  endorsedBadges?: string[];
  nonSmokerAdminClearedAt?: string;
  // AI-Recommended driver ranking (computed client-side, never persisted)
  aiScore?: number;
  isAiRecommended?: boolean;
  aiReasonKey?: string;
  aiReasonParams?: Record<string, string | number>;
  uniqueCustomerCount?: number;
  // V2.5 Outstation Unlock Gate. The fast-track fields are written by Admin only.
  outstationFastTrackApproved?: boolean;
  outstationFastTrackAt?: string;
  outstationFastTrackBy?: string;
  /** Computed at query time by OutstationGateService, never stored. */
  outstationCleared?: boolean;
}

export type DrivetrainBadge = 'manual' | 'automatic' | 'large_suv' | 'ev';
export type RouteBadge = 'highway_expressway' | 'ghat_specialist' | 'city_traffic';
export type CustomerSkillEndorsementTag =
  | 'smooth_auto_suv'
  | 'skilled_ghat'
  | 'smoke_free_cabin';
export type CustomerEtiquetteFlag = 'smoking_or_tobacco';

export interface DriverSkillProfile {
  drivetrain: DrivetrainBadge[];
  routes: RouteBadge[];
  nonSmokerDeclared: boolean;
  endorsedBadges?: string[];
  nonSmokerAdminClearedAt?: string;
}

export type BookingMode = 'self' | 'guardian' | 'car_drop';

export interface GuardianDetails {
  passengerName: string;
  passengerPhone: string;
  pickupNote?: string;
}

export interface CarDropDetails {
  senderType: 'self' | 'other';
  senderName?: string;
  senderPhone?: string;
  dropoffHandoverType: 'receiver' | 'park_at_drop';
  receiverName?: string;
  receiverPhone?: string;
  parkingInstructions?: string;
  returnTravelAllowanceNote: string;
  returnAllowanceAmount?: number;
  documentsAndValuablesConfirmed: boolean;
  nonBaileeAcknowledged: boolean;
}

export interface DriverDiscoveryFilters {
  date: string;
  time: string;
  durationHours: number;
  endDate?: string;
  tripType?: 'local' | 'outstation';
  tripDirection?: TripDirection;
  vehicleType?: VehicleType;
  transmission?: TransmissionType;
  maxBudget?: number;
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
  preferredDriverIds?: string[];
  phoneVerified?: boolean;
  /** Level 2 "Verified Owner" badge. Written by Admin only. */
  customerOwnerVerified?: boolean;
}

/** `users/{uid}/private/garage`: readable by its owner and Admin only. */
export interface PrivateGarage {
  savedCars: SavedGarageCar[];
  defaultPickupArea: string;
}

/** V2.5 Safety Suite: the customer's single default emergency contact (`users/{uid}/private/safety`). */
export interface EmergencyContact {
  name: string;
  /** Local 10-digit Indian mobile, without the 91 prefix. */
  phone: string;
  updatedAt?: string;
}

/** Live front-camera selfie the driver takes at trip start. */
export interface DriverStartSelfie {
  photoUri: string;
  capturedAt: string;
  capturedBy: string;
}

export type PreTripConditionStatus = 'no_visible_marks' | 'pre_existing_marks';

export interface VehicleEssentialsCheck {
  rcInsurancePucPresent: boolean;
  fastagActive: boolean;
  spareWheelAndJackPresent: boolean;
}

export interface PreTripHandover {
  startOdometerKm: number;
  dashboardFuelPhotoUri: string;
  conditionStatus: PreTripConditionStatus;
  preExistingMarksNote?: string;
  preExistingMarksPhotoUri?: string;
  essentialsCheck: VehicleEssentialsCheck;
  submittedAt: string;
  submittedBy: string;
}

export interface PreTripCustomerConfirmation {
  confirmed: boolean;
  confirmedAt: string;
  confirmedBy: string;
}

export interface DriverSafeArrivalCheckIn {
  checkedInAt: string;
  checkedInBy: string;
  note?: string;
}

export type BookingStatus = 
  | 'requested' 
  | 'negotiating'
  | 'awaiting_confirmation_payment'
  | 'accepted' 
  | 'in_progress' 
  | 'completed' 
  | 'cancelled_by_customer' 
  | 'cancelled_by_driver' 
  | 'rejected';

export type EscrowStatus =
  | 'not_required'
  | 'pending_payment'
  | 'held'
  | 'released_to_driver'
  | 'refunded_to_customer'
  | 'forfeited_to_driver'
  | 'held_under_dispute';

export type CancellationPolicyOutcome =
  | 'no_payment_made'
  | 'free_cancel_over_8h'
  | 'same_day_grace_15m'
  | 'late_cancel_forfeited'
  | 'driver_cancelled_refund'
  | 'mid_trip_mutual_settled'
  | 'mid_trip_safety_dispute';

export type PaymentMode = 'razorpay_test_demo' | 'replacement_credit_carryover';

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

export interface MidTripCancelRequest {
  status: 'pending' | 'confirmed';
  reason: string;
  requestedBy: 'customer';
  requestedAt: string;
  confirmedAt?: string;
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
  customerSummary?: {
    id: string;
    name: string;
    reliabilityScore: number;
    phone?: string;
    phoneVerified?: boolean;
    customerOwnerVerified?: boolean;
  };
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
  agreedDriverWage?: number;            // Negotiated driver wage (Phase 4A: wage-only negotiation)
  agreedAt?: string;                    // set once, when the booking is accepted
  agreedVia?: 'standard' | 'negotiated';     // how agreedPrice was established
  currentOffer?: PriceOffer;
  negotiationHistory?: PriceOffer[];
  rateCardSnapshot?: StandardRateCard;
  // Phase 4A Hybrid Pricing Breakdown (immutable snapshots at request creation)
  vehicleType?: VehicleType;
  carModel?: string;                    // customer-friendly car label, e.g. "Hyundai Creta"
  carRegistrationNumber?: string;       // number plate, e.g. "MH 09 AB 1234"
  transmission?: TransmissionType;
  tripDirection?: TripDirection;
  baseDriverWage?: number;
  overtimeHours?: number;
  overtimeAmount?: number;
  nightCount?: number;
  nightAllowanceAmount?: number;
  returnTransitAmount?: number;
  distanceSurchargeAmount?: number;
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
  completionConfirmation?: TripConfirmationAudit | null;
  tripStartedAt?: string;
  completedAt?: string;
  startOdometerKm?: number;
  midTripCancelRequest?: MidTripCancelRequest;
  safetyEscalation?: boolean;
  cancellationPenaltyFrozen?: boolean;
  safetyConcernReported?: boolean;
  safetyConcernDetails?: string;
  safetyReportedAt?: string;
  // Phase 6A Deposit Escrow & Settlement Lifecycle
  escrowStatus?: EscrowStatus;
  confirmationDepositAmount?: number;
  platformFeeAmount?: number;
  /** No platform fee: a customer's 5th, 10th... trip, or a travel company past its monthly volume. */
  platformFeeWaived?: boolean;
  loyaltyWaiverReason?: string;
  driverSettlementAmount?: number;
  collectFromCustomerAmount?: number;
  paymentDeadlineAt?: string;
  paymentMode?: PaymentMode;
  paymentId?: string;
  paidAt?: string;
  refundAmount?: number;
  driverCompensationAmount?: number;
  cancellationPolicyOutcome?: CancellationPolicyOutcome;
  creditCarryoverEligible?: boolean;
  /** Set on the cancelled booking once its credit has paid for another booking. */
  creditUsedByBookingId?: string;
  carriedOverFromBookingId?: string;
  /** ISO time the customer ticked the Intermediary Terms & Liability Disclaimer. */
  customerTermsAcceptedAt?: string;
  /** LEGAL_TERMS_VERSION the customer accepted. */
  termsVersion?: string;
  // V2 Sprint 2 Mutual Trip Extension
  pendingExtension?: TripExtensionRequest | null;
  extensionHistory?: TripExtensionHistoryEntry[];
  // V2 Sprint 3 Billing Transparency & Handover Loop
  haltAgreement?: OutstationHaltAgreement;
  postTripHandover?: PostTripHandover | null;
  finalSettlement?: FinalSettlementSnapshot | null;
  // V2 Sprint 4 Priority Preferred Driver Request
  isPriorityPreferredRequest?: boolean;
  priorityRequestExpiresAt?: string;
  priorityDriverId?: string;
  // V2 Sprint 5 Booking Modes (Guardian Mode & Unaccompanied Car Drop)
  bookingMode?: BookingMode;
  guardianDetails?: GuardianDetails;
  carDropDetails?: CarDropDetails;
  dropoffOtp?: string;
  // V2.5 Travel Company fleet partner bookings (absent on Car Owner bookings)
  isTravelCompanyBooking?: boolean;
  companyName?: string;
  /** `users/{customerId}/fleet_vehicles/{fleetVehicleId}`: the company car this driver is sent for. */
  fleetVehicleId?: string;
  // V2.5 Safety Suite & Two-Sided Pre-Trip Handover (absent on older bookings)
  driverStartSelfie?: DriverStartSelfie;
  preTripHandover?: PreTripHandover;
  preTripCustomerConfirmation?: PreTripCustomerConfirmation;
  driverSafeArrivalCheckIn?: DriverSafeArrivalCheckIn;
}

export type CustomerPositiveTag =
  | 'paid_on_time'
  | 'respectful'
  | 'good_car_condition'
  | 'clear_schedule';

export type CustomerCautionTag =
  | 'payment_dispute'
  | 'rude_behavior'
  | 'excessive_unpaid_wait'
  | 'unsafe_car';

export interface CustomerReview {
  id: string;
  bookingId: string;
  customerId: string;
  driverId: string;
  rating: number;
  positiveTags: CustomerPositiveTag[];
  cautionTags: CustomerCautionTag[];
  tripCompletedAt?: string;
  tripDurationMinutes?: number | null;
  createdAt: string;
}

export interface CustomerReviewNote {
  bookingId: string;
  customerId: string;
  driverId: string;
  note: string;
  createdAt: string;
}

export interface CustomerReputationSummary {
  averageRating: number | null;
  ratedTripsCount: number;
  completedTripsCount: number;
  /** Completed trips any viewer can confirm; drives the Trusted Regular badge. */
  provenTripsCount?: number;
  positiveTags: { tag: CustomerPositiveTag; count: number }[];
  visibleCautionTags: { tag: CustomerCautionTag; count: number }[];
}

export interface OutstationHaltAgreement {
  mealsArrangement: 'customer_provides' | 'allowance_500';
  overnightStay?: 'customer_arranges' | 'driver_arranges';
  overnightHaltNote?: string;
  returnType: 'round_trip' | 'one_way_drop';
  returnTravelNote?: string;
  lockedAtAcceptance?: boolean;
}

export interface PostTripHandover {
  startOdometerKm?: number | null;
  endOdometerKm: number;
  totalDistanceKm?: number | null;
  odometerPhotoUri: string;
  exteriorPhotoUris?: string[];
  driverNote?: string;
  submittedAt: string;
  submittedBy: string;
  customerSignOffStatus: 'pending' | 'confirmed_ok' | 'issue_reported';
  customerRespondedAt?: string;
  customerIssueNote?: string;
  customerIssuePhotoUri?: string;
  // V2 Sprint 5 Car Drop dual-end verification fields
  dropoffOtpVerified?: boolean;
  parkingProofPhotoUri?: string;
}

export interface FinalSettlementSnapshot {
  baseTripTotal: number;
  baseWageExcludingFood: number;
  extensionExtraTotal: number;
  extensionAddedDays: number;
  overtimeHours: number;
  overtimeAmount: number;
  foodAllowanceAmount: number;
  mealsProvidedByCustomer: boolean;
  nightCharges: number;
  extraKmCharge: number;
  grossTotal: number;
  depositTotal: number;
  driverDepositAdvance: number;
  platformFeePaid: number;
  balancePayableToDriver: number;
  elapsedMinutes: number;
  dutyThresholdMinutes: number;
  startOdometerKm?: number | null;
  endOdometerKm?: number | null;
  totalDistanceDrivenKm?: number | null;
  startedAt?: string | null;
  completedAt: string;
  isIndicativeIntermediarySummary: true;
}

export interface TripExtensionRequest {
  newEndDate: string;          // YYYY-MM-DD strictly > currentEndDate
  addedDays: number;
  newTotalDays: number;
  dailyRateUsed: number;
  foodAllowanceAdded: number;
  suggestedExtraAmount: number;
  extraBonusAmount: number;
  proposedExtraAmount: number;
  proposedTotalAmount: number;
  newBalanceDue: number;
  note?: string;
  requestedBy: 'customer';
  requestedAt: string;
  status: 'pending' | 'approved' | 'declined' | 'withdrawn';
  respondedAt?: string;
  declineReason?: string;
}

export interface TripExtensionHistoryEntry {
  previousEndDate: string;
  newEndDate: string;
  addedDays: number;
  previousTotalDays: number;
  newTotalDays: number;
  previousTotalAmount: number;
  newTotalAmount: number;
  addedAmount: number;
  extraBonusAmount: number;
  foodAllowanceAdded?: number;
  newBalanceDue: number;
  note?: string;
  requestedAt: string;
  approvedAt: string;
  approvedBy: string;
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
  reporterUid?: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  category:
    | 'misconduct'
    | 'incorrect_info'
    | 'unprofessional'
    | 'dangerous_behaviour'
    | 'harassment'
    | 'sos_emergency'
    | 'other';
  description?: string;
  status: ReportStatus;
  date: string;
  createdAt?: string;
  bookingId?: string;
  safetyEscalation?: boolean;
  /** SOS panic reports only. */
  severity?: 'critical';
  reporterRole?: 'customer' | 'driver';
  counterpartyName?: string;
  lat?: number;
  lng?: number;
  mapsUrl?: string;
  penaltyFrozenPendingAdminReview?: boolean;
  escrowResolution?: 'refunded_to_customer' | 'released_to_driver';
  resolvedAt?: string;
}

export interface UserSummary {
  id: string;
  name: string;
  role: UserRole;
  status: 'active' | 'suspended';
  verificationStatus?: 'verified' | 'pending' | 'rejected' | 'unverified';
  rating?: number;
  completedTrips: number;
  outstationFastTrackApproved?: boolean;
  customerOwnerVerified?: boolean;
  travelCompanyVerified?: boolean;
}

export interface AdminStats {
  totalUsers: number;
  customers: number;
  drivers: number;
  pendingVerifications: number;
  activeBookings: number;
  completedBookings: number;
  openReports: number;
  /** Set when the numbers could not be read, so zeros are not mistaken for an empty queue. */
  loadFailed?: boolean;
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
  tripCompletedAt?: string;
  tripDurationMinutes?: number | null;
  // V2 Sprint 5 customer skill endorsements & etiquette flag
  skillTags?: CustomerSkillEndorsementTag[];
  etiquetteFlags?: CustomerEtiquetteFlag[];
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
  notes?: string;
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
  sandboxMode?: boolean;
  oauthStateToken?: string;
  authScopes?: string[];
  redirectUri?: string;
}

export interface CustomerReference {
  id: string;
  driverId: string;
  customerId: string;
  /** The completed trip behind the reference. Missing on records made before V2.5 QA. */
  bookingId?: string;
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
