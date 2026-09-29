# Spare Driver — Final Implementation Plan

> **Date:** September 2026
> **Version:** 2.0 (Consolidated with Final Requirements Integration)
> **Stack:** React Native CLI, Firebase (Blaze), TypeScript

This document serves as the technical implementation plan for the Spare Driver project. It incorporates all original requirements and all finalized decisions (D-11, D-12, D-17 through D-24) from the integration plan.

---

## A. Product Vision & V1 Scope

Spare Driver is a freelance marketplace connecting vehicle owners with independent temporary drivers. 

**V1 Business Rules:**
1. NO payment gateway, APIs, SDKs, advance payment, refunds, commission, or premium charges in V1.
2. Two-sided reviews (Customer ↔ Driver), available only after `completed`.
3. Reviews are validated via backend Cloud Functions (no direct client writes).
4. Cancellation of accepted/in-progress bookings impacts reliability metrics (request-stage cancellations do not).
5. Replacement driver workflow is supported (max 2 attempts).
6. Driver verification is manual for V1. Architecture is KYC-ready for future updates.
7. Drivers see only summarized customer reliability stats pre-accept (privacy first).
8. Silent reporting system for trust & safety.

---

## B. Architecture Stack

* **Frontend:** React Native CLI with TypeScript. (Decision D-11: Full control over native modules like Google Maps, FCM).
* **Backend Platform:** Firebase Blaze Plan (Decision D-12: Required for Cloud Functions and external APIs).
* **Database:** Cloud Firestore (NoSQL).
* **Auth:** Firebase Authentication (Email/Password + Google Sign-In).
* **Serverless Functions:** Firebase Cloud Functions v2.
* **Storage:** Firebase Storage (for photos, verification docs).
* **AI:** Gemini API (Review summarization).
* **Maps:** Google Maps APIs (Distance Matrix) + React Native Maps.

---

## C. Core Modules Breakdown

1. **Authentication:** Register, Login, Role Selection, Password Reset.
2. **Profile Management:** Customer & Driver profiles, photo upload, computed statistics.
3. **Role-Based Access:** Role-enforced navigation and Firestore security rules.
4. **Driver Discovery:** Paginated listing, filters (experience, rating, rate), sorting.
5. **Availability Management:** Driver sets calendar slots (start/end time).
6. **Rate Management:** Indicative base hourly, outstation, night rates.
7. **Booking System:** Request → Accept → In Progress → Complete, cancellation, audit trail.
8. **Ratings & Reviews (P0):** Customer ↔ Driver reviews, backend enforced.
9. **Reputation/XP:** Multi-factor driver reputation, customer reliability model, XP gamification.
10. **Driver Verification:** Document upload (DL, Govt ID), admin review, KYC-ready fields.
11. **AI Recommendation:** Weighted scoring algorithm for driver discovery.
12. **AI Review Summarization:** Gemini API summaries for drivers with 5+ reviews.
13. **Notifications:** FCM push notifications for booking states.
14. **Maps & Location:** Pickup location picker, proximity calculations.
15. **Admin Panel:** Verification queue, user management.
16. **Reporting / Trust & Safety:** Silent report submission (user, booking, review), admin moderation.
17. **Replacement Workflow:** Streamlined rebooking on driver cancellation, max 2 attempts.

---

## D. Database Schema (Firestore)

### `users`
`uid`, `email`, `displayName`, `phone`, `profilePhotoUrl`, `role`, `city`, `isActive`, `isSuspended`, `fcmToken`, `createdAt`

### `customers`
`uid`, `displayName`, `profilePhotoUrl`, `phone`, `city`
*Computed stats:* `totalBookings`, `completedBookings`, `cancelledBookings`, `cancellationRate`, `completionRate`, `avgDriverRating`, `totalDriverRatings`

### `drivers`
`uid`, `displayName`, `profilePhotoUrl`, `phone`, `city`, `bio`, `experienceYears`, `vehicleTypes`, `languages`, `baseHourlyRate`, `outstationDailyRate`, `nightRateMultiplier`, `location` (GeoPoint)
*Computed stats:* `avgRating`, `totalRatings`, `totalBookingsReceived`, `completedBookings`, `cancelledBookings`, `rejectedRequests`, `cancellationRate`, `completionRate`, `reputationScore`, `xpLevel`, `xpPoints`, `lastActiveAt`, `totalCustomerRatings`, `verificationStatus`, `reviewSummary`

### `availabilitySlots`
`slotId`, `driverUid`, `date`, `startTime`, `endTime`, `status` (available, booked)

### `bookings`
`bookingId`, `customerUid`, `driverUid`, `date`, `startTime`, `estimatedDuration`, `tripType`, `serviceType` ('driver_only'), `pickupLocation`, `dropoffLocation`, `notes`, `estimatedRate`, `agreedRate`, `status`, `cancelType` ('full_cancel' | 'replace_driver' | null), `cancelledBy`, `cancellationReason`, `originalBookingId`, `replacementBookingId`, `replacementDepth`, `customerReviewId`, `driverReviewId`, `requestedAt`, `respondedAt`, `startedAt`, `completedAt`, `cancelledAt`
*History:* `statusHistory` [{status, previousStatus, timestamp, reason, triggeredBy}]

### `reviews`
`reviewId`, `bookingId`, `reviewerUid`, `reviewerRole`, `revieweeUid`, `rating`, `comment`, `isModerated`, `createdAt`

### `verifications`
`driverUid`, `documents` [{type, storageUrl}], `verificationProvider` (manual), `verificationMethod` (document_upload), `verificationReference` (null), `verifiedAt`, `status`, `rejectionReason`

### `reports`
`reportId`, `reporterUid`, `reportType`, `targetId`, `targetType`, `reason`, `description`, `status`, `createdAt`

---

## E. Firestore Security Strategy

* **Computed Fields:** `customers` and `drivers` stats (e.g., `cancellationRate`, `reputationScore`) are locked via rules. Only Cloud Functions (Admin SDK) can write to them.
* **Reviews:** `allow create: if false;` — Reviews can ONLY be created via Cloud Function.
* **Reports:** Silent submission. User can create, but only admin can read all/update.
* **Bookings:** Read/write restricted to participants.
* **Verifications:** Read restricted to driver owner and admin. Storage bucket private.

---

## F. Booking & State Machine

```mermaid
stateDiagram-v2
    [*] --> requested
    requested --> accepted
    requested --> rejected
    requested --> cancelled_by_customer
    requested --> expired

    accepted --> in_progress
    accepted --> cancelled_by_customer
    accepted --> cancelled_by_driver

    in_progress --> completed
    in_progress --> cancelled_by_customer
    in_progress --> cancelled_by_driver

    completed --> [*]
```

* **Request-stage cancellation:** No impact on cancellation rate stats.
* **Post-commitment cancellation:** Recalculates stats. If customer cancels `in_progress`, a warning dialog is shown.
* **Replacement Workflow:** 
  - Max 2 replacement attempts (`replacementDepth`).
  - Linked via `originalBookingId` and `replacementBookingId`.
  - UI shows "Replacement for cancelled booking" banner.
  - Complete audit trail preserved.

---

## G. Reputation & AI Recommendation

* **Reputation (0-100):** Rating (25%), Completion Rate (25%), Cancellation Penalty (15%), Experience (10%), Verification (10%), Total Bookings (10%), Recent Activity (5% - based on last booking action).
* **AI Recommendation Weights:** Availability (25%), Proximity (15%), Rating (15%), Experience (10%), Reputation (10%), Verification (10%), Completion Rate (8%), Rate fit (5%), Recent Activity (2%).
* **New Driver Boost:** +15 points for drivers with < 3 bookings.

---

## H. Navigation & Screens (34 Total)

* **Auth (5):** Welcome, Login, Register, Role Selection, Forgot Password
* **Customer (11):** Discovery, Driver Detail, Driver Reviews, Create Booking, Map Picker, Booking Detail, My Bookings, Write Review, Notifications, Profile, Edit Profile
* **Driver (13):** Dashboard, Request Detail, My Bookings, Availability, Profile, Edit Profile, Set Rates, Verification, Reputation/XP, Notifications, Rate Customer, Customer Profile (Driver View - stats only), Replacement Discovery
* **Admin (5):** Dashboard, Verification Queue, Verification Review, User Management, Report Moderation

---

## I. Folder Structure

```text
src/
  app/
  components/
  features/
    auth/
    customer/
    driver/
    bookings/
    reviews/
    reporting/
    notifications/
    admin/
  services/
  utils/
functions/src/
  booking/
  reputation/
  stats/
  ai/
  reviews/
```

---

## J. Development Roadmap

* **Phase 1 (W1-2):** Foundation (Auth, Navigation, Firebase setup)
* **Phase 2 (W3-4):** Profiles & Discovery
* **Phase 3 (W5-7):** Booking System (including Cancellations & Replacements)
* **Phase 4 (W8-9):** Reviews, Reputation, Reporting
* **Phase 5 (W10-11):** Verification & Admin
* **Phase 6 (W12-13):** AI Features (Summarization, Recommendations)
* **Phase 7 (W14-16):** Polish, FCM Notifications, Testing

---

## K. Remaining Decisions (TBD during dev)

* **Phase 2:** Driver location handling (manual vs GPS), Outstation pricing, Base rate presentation, Strict vs flexible requests.
* **Phase 3:** Booking expiry timeout, Single vs separate multi-day bookings, Minimum duration, Completion trigger.
* **Phase 6:** Gemini API model selection.
* **End of project:** Deployment strategy.

---

> **Note on Updates:** This `plan.md` replaces the preliminary `spare-driver-implementation-plan.md` and `spare-driver-final-integration-plan.md`. It consolidates the architecture into a single source of truth alongside `SRS.md`.
