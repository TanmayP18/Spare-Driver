# SPARE DRIVER — IMPLEMENTATION ROADMAP & SAFE CHANGE PLAN
**Target Deadline:** 24 October 2026  
**Baseline Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Strict Safety Rule:** Zero breaking changes to previously verified flows (Customer discovery, Booking requests, Driver acceptance, Admin controls).  

---

## 1. Phased Priority Architecture (Deadline: 24 October 2026)

```mermaid
flowchart TD
    subgraph Sprint 1 : Core Business & Schedule Integrity (Oct 20-21)
        F1["Phase 1: Multi-Day & Overlap Prevention (Req I)"] --> F2["Phase 2: Pricing Structure & Agreed Terms (Req B, D)"]
        F2 --> F3["Phase 3: Food & Trip Arrangements (Req E)"]
    end
    subgraph Sprint 2 : Identity & Direct Negotiation (Oct 21-22)
        F3 --> F4["Phase 4: Photos, Private Docs & Verification (Req A, H)"]
        F4 --> F5["Phase 5: Booking Chat & Negotiation (Req C)"]
    end
    subgraph Sprint 3 : Localization & Reporting (Oct 22-23)
        F5 --> F6["Phase 6: Multi-Language (EN, MR, HI) (Req F)"]
        F6 --> F7["Phase 7: Trip Analytics & PDF Earnings Export (Req G)"]
    end
    subgraph Sprint 4 : External Services & AI (Oct 23-24)
        F7 --> F8["Phase 8: Maps & Route Visualization (Req J)"]
        F8 --> F9["Phase 9: Razorpay Payment Gateway Test Mode (Req K)"]
        F9 --> F10["Phase 10: Genuine AI Review Summarization (Req L)"]
    end
```

---

## 2. Feature-by-Feature Detailed Specifications

### Feature A & H: Driver Profile Photos, Private Document Storage & Verification
- **Objectives:**
  1. Allow drivers and customers to upload/update real profile photos.
  2. Implement a secure, compliant document submission pipeline for driver verification (Driving License, Masked Govt ID, Live Selfie).
  3. Comply strictly with UIDAI / Indian regulations: Collect only voluntarily submitted, masked government ID documents; never claim official UIDAI biometric authentication.
  4. Build an Admin inspection portal with document zoom/preview, approve/reject controls, and platform verification badge display.
- **Existing Files Affected:**
  - `src/components/Avatar.tsx` (Add `imageUri` prop, fallback to initials).
  - `src/screens/driver/DriverProfile.tsx` (Display photo, add camera/photo picker button).
  - `src/screens/customer/CustomerProfile.tsx` (Display photo, add edit photo button).
  - `src/screens/driver/VerificationUI.tsx` (Add document upload form: License, Masked ID, Selfie).
  - `src/screens/admin/VerificationDetails.tsx` (Render actual images/PDFs from Firebase Storage).
  - `src/services/driverService.ts` & `src/services/adminService.ts`.
- **New Files Required:**
  - `src/services/storageService.ts` (Handles upload to Firebase Storage or Base64/Cloudinary with compression).
  - `src/components/DocumentPickerCard.tsx` (Reusable document upload card with preview, retry, and status).
  - `src/components/VerificationBadge.tsx` (Standardized green verified badge with compliance explanation).
- **Firestore Schema Changes:**
  - `users/{uid}.photoURL`: string (Profile picture URL).
  - Subcollection `users/{uid}/verification/data`:
    ```typescript
    {
      licenseNumber: string;
      licenseExpiry: string;
      licenseFrontUrl: string;
      licenseBackUrl: string;
      govtIdType: 'aadhaar_masked' | 'pan' | 'voter_id';
      govtIdDocUrl: string;
      selfieUrl: string;
      submittedAt: string;
      reviewedAt?: string;
      rejectionReason?: string;
    }
    ```
- **Security Rules:**
  - Profile photos: Publicly readable by all authenticated users.
  - Verification documents (`users/{uid}/verification/*`): Readable and writable ONLY by the document owner (`request.auth.uid == uid`) and Admin (`isAdmin()`).
- **Dependencies Required:**
  - `expo-image-picker` (~16.0.x) or native camera/picker.
- **Risk & Mitigation:**
  - *Risk:* Heavy uncompressed images crashing app or filling device memory.
  - *Mitigation:* Apply strict client-side compression (e.g. `quality: 0.6`, max width `1024px`) before upload.

---

### Feature B & D: Daily Pricing, Local/Outstation Rates, Distance Rates & Agreed Terms
- **Objectives:**
  1. Expand driver rates beyond single hourly rate to support Local Daily, Outstation Daily, Extra Hours, and Distance Rates.
  2. Distinguish explicitly between `estimatedRate` (initial computed estimate) and `agreedRate` (final binding contractual rate).
  3. Provide full breakdown in customer review and driver booking details.
- **Existing Files Affected:**
  - `src/types/index.ts` (Update `DriverSummary` and `Booking` interfaces).
  - `src/screens/driver/EditDriverProfile.tsx` (Form for hourly rate, daily local rate, daily outstation rate, extra hour rate).
  - `src/screens/customer/TripRequirements.tsx` (Select trip type: Local Hourly, Local Full Day, Outstation).
  - `src/screens/customer/BookingReview.tsx` (Dynamic pricing calculation with breakdown).
  - `src/screens/driver/DriverBookingDetails.tsx` & `src/screens/customer/BookingDetails.tsx` (Show breakdown & agreed terms).
  - `src/services/bookingService.ts`.
- **New Files Required:**
  - `src/utils/pricingEngine.ts` (Deterministic calculation utility with unit tests).
- **Firestore Schema Changes:**
  - In `users/{driverId}`:
    ```typescript
    pricing: {
      hourlyRate: number;        // e.g. ₹150
      dailyRateLocal: number;    // e.g. ₹1200 (up to 8 hrs)
      dailyRateOutstation: number;// e.g. ₹1600 (up to 12 hrs/day)
      extraHourRate: number;     // e.g. ₹150/hr
      perKmRate?: number;        // optional distance rate
      nightAllowance?: number;   // e.g. ₹300 (10 PM - 6 AM)
    }
    ```
  - In `bookings/{bookingId}`:
    ```typescript
    tripType: 'local_hourly' | 'local_daily' | 'outstation_daily';
    estimatedRate: number;
    agreedRate: number;
    priceBreakdown: {
      baseAmount: number;
      extraHoursAmount: number;
      nightAllowanceAmount: number;
      foodAllowanceAmount: number;
      totalAmount: number;
    };
    agreedAt: string;
    ```
- **Backward Compatibility:**
  - If a driver has only legacy `indicativeRate`, the pricing engine automatically falls back to:
    `hourlyRate = indicativeRate`, `dailyRateLocal = indicativeRate * 8`, `extraHourRate = indicativeRate`.

---

### Feature E: Food, Food Allowance & Accommodation Arrangements
- **Objectives:**
  1. Establish contractual trip arrangements for food, driver food allowance, and outstation overnight stays.
  2. Avoid disputes between customer and driver during long outstation trips.
- **Existing Files Affected:**
  - `src/screens/customer/TripRequirements.tsx` (Select food & accommodation options).
  - `src/screens/customer/BookingReview.tsx` (Display selected arrangements).
  - `src/screens/driver/RequestDetails.tsx` (Driver sees arrangements before accepting).
  - `src/screens/driver/DriverBookingDetails.tsx` & `src/screens/customer/BookingDetails.tsx`.
- **Firestore Schema Changes:**
  - In `bookings/{bookingId}`:
    ```typescript
    arrangements: {
      food: 'provided_by_customer' | 'allowance_paid' | 'driver_self';
      foodAllowancePerDay: number; // e.g. ₹250
      accommodation: 'provided_by_customer' | 'allowance_paid' | 'not_applicable';
      accommodationAllowancePerNight: number; // e.g. ₹500
      tollAndParking: 'customer_pays_direct' | 'included_in_fare';
    }
    ```

---

### Feature I: Overlapping Bookings, Concurrent Requests & Multi-Day Scheduling
- **Objectives:**
  1. Support multi-day date ranges (`startDate` through `endDate`).
  2. Prevent concurrent double-booking of a single driver by multiple customers.
  3. When a driver accepts a request for a time range, automatically notify and cancel or reject conflicting pending requests.
- **Existing Files Affected:**
  - `src/services/bookingService.ts` (`createBookingRequest`, `updateStatus`).
  - `src/services/driverService.ts` (`getAvailableDrivers`).
  - `src/services/availabilityService.ts` (`getDriverBlocks`, `addBlock`).
  - `src/screens/customer/TripRequirements.tsx` (Start date and End date pickers).
  - `src/screens/driver/AvailabilityManager.tsx`.
- **New Files Required:**
  - `src/utils/dateScheduleUtils.ts` (Date range generators, time slot overlap intersection algorithms).
- **Firestore Schema Changes:**
  - In `bookings/{bookingId}`:
    ```typescript
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
    isMultiDay: boolean;
    ```
  - In `blocks/{blockId}`:
    ```typescript
    driverId: string;
    type: 'BOOKED' | 'UNAVAILABLE';
    startDate: string;
    endDate: string;
    startTime: string; // e.g. "08:00 AM" or null for whole-day
    endTime: string;   // e.g. "08:00 PM" or null for whole-day
    bookingId?: string;
    ```
- **Concurrency & Atomic Transaction Flow:**
  - In `BookingService.updateStatus(bookingId, 'accepted')`:
    1. Run inside a `runTransaction(db, ...)`.
    2. Read driver's existing `blocks` spanning `startDate` to `endDate`.
    3. If an overlapping block exists, abort transaction with descriptive error.
    4. Write the new `blocks` document.
    5. Update `booking.status = 'accepted'`.
    6. Query any conflicting requests for this driver in status `'requested'` and mark them `'auto_rejected_overlap'` with an explanatory notification sent to the other customer.

---

### Feature C: Booking-Specific Chat & Price Negotiation
- **Objectives:**
  1. Direct, secure in-app messaging between Customer and Driver per active booking.
  2. Built-in price negotiation: Either party can make a formal "Price Offer".
  3. Acceptance of an offer automatically locks `booking.agreedRate` and updates booking status.
- **Existing Files Affected:**
  - `src/navigation/CustomerNavigator.tsx` & `src/navigation/DriverNavigator.tsx` (Add `BookingChat` screen).
  - `src/screens/customer/BookingDetails.tsx` & `src/screens/driver/DriverBookingDetails.tsx` (Add "Chat with Driver / Customer" button).
- **New Files Required:**
  - `src/screens/common/BookingChatScreen.tsx` (Chat UI with message list, text input, offer creator modal).
  - `src/services/chatService.ts` (Real-time Firestore listeners, message creation, offer submission & acceptance).
- **Firestore Schema:**
  - Collection: `bookings/{bookingId}/messages/{messageId}`
    ```typescript
    {
      id: string;
      bookingId: string;
      senderId: string;
      senderRole: 'customer' | 'driver';
      text: string;
      type: 'text' | 'price_offer' | 'system';
      offerPrice?: number;
      offerStatus?: 'pending' | 'accepted' | 'declined';
      createdAt: string;
    }
    ```
- **Security Rules:**
  - Only authenticated users where `request.auth.uid == booking.customerId || request.auth.uid == booking.driverId || isAdmin()` can read or create messages.

---

### Feature F: Multi-Language Support (English, Marathi, Hindi)
- **Objectives:**
  1. Complete trilingual interface (English, मराठी, हिंदी).
  2. Persistent language preference stored locally in `AsyncStorage`.
  3. Seamless runtime language switching without requiring app restart.
- **Existing Files Affected:**
  - `App.tsx` (Wrap in `LocalizationProvider`).
  - Profile screens (`CustomerProfile.tsx`, `DriverProfile.tsx`) — Add Language Switcher dropdown/modal.
  - All UI screens to use translation hooks `useTranslation()` / `t('key')`.
- **New Files Required:**
  - `src/i18n/LocalizationContext.tsx` (Lightweight React Context provider).
  - `src/i18n/translations/en.ts` (English dictionary).
  - `src/i18n/translations/mr.ts` (Marathi dictionary).
  - `src/i18n/translations/hi.ts` (Hindi dictionary).
- **Key Namespaces:**
  - `auth`: Login, registration, role selection, validation errors.
  - `booking`: Trip requirements, dates, pricing terms, food arrangements.
  - `driver`: Dashboard, requests, availability, earnings.
  - `common`: Buttons, statuses, alerts, confirmations.

---

### Feature G: Customer/Driver Trip Histories, Completed-Trip Statistics & PDF Earnings Export
- **Objectives:**
  1. Aggregated trip analytics: Completed trips, cancellation rate, total gross earnings, average daily income.
  2. Monthly earnings statement for drivers with trip-by-trip breakdown.
  3. Client-side PDF generation and native sharing via `expo-print` and `expo-sharing`.
- **Existing Files Affected:**
  - `src/screens/driver/DriverBookingHistory.tsx` & `src/screens/customer/BookingHistory.tsx`.
  - `src/screens/driver/DriverHome.tsx` (Dashboard revenue summary).
- **New Files Required:**
  - `src/screens/driver/DriverEarningsScreen.tsx` (Monthly earnings breakdown & PDF export trigger).
  - `src/services/earningsReportService.ts` (Trip aggregation and calculations).
  - `src/utils/pdfGenerator.ts` (HTML invoice template generator rendered into PDF via `expo-print`).
- **Dependencies Required:**
  - `expo-print` (~14.0.x)
  - `expo-sharing` (~13.0.x)

---

### Feature J: Google Maps & Route Visualization
- **Objectives:**
  1. Map display of pickup and destination locations.
  2. Distance estimation (km) to drive distance-based pricing.
  3. "Open in Google Maps" external navigation button for active drivers.
- **Existing Files Affected:**
  - `src/screens/customer/TripRequirements.tsx` (Add destination input, map preview).
  - `src/screens/customer/BookingDetails.tsx` & `src/screens/driver/DriverBookingDetails.tsx`.
- **New Files Required:**
  - `src/components/RouteMapPreview.tsx` (Lightweight map component rendering origin/destination pins).
  - `src/utils/mapsHelper.ts` (Google Maps Intent launcher: `Linking.openURL('google.navigation:q=...')`).
- **Dependencies Required:**
  - `react-native-maps` (~1.20.x).

---

### Feature K: Razorpay Test-Mode Integration with Server-Side Verification
- **Objectives:**
  1. In-app digital payment test mode via Razorpay Checkout.
  2. Cash on completion fallback.
  3. Secure verification: Signature verification via HMAC SHA-256 before marking booking as `paid`.
- **Existing Files Affected:**
  - `src/screens/customer/BookingReview.tsx` (Payment method selector: Online vs Cash).
  - `src/screens/customer/BookingDetails.tsx` (Pay Now button for completed/in-progress bookings).
  - `src/services/bookingService.ts` (Payment status fields).
- **New Files Required:**
  - `src/services/paymentService.ts` (Razorpay order creation and payment verification).
  - `src/components/PaymentModal.tsx` (Razorpay checkout wrapper).
- **Security & Safety Standards:**
  - Razorpay Key Secret is NEVER embedded in client bundle.
  - Test Key ID (`rzp_test_...`) used strictly in test mode.

---

### Feature L: Genuine AI Review Summarization
- **Objectives:**
  1. Replace static mock text with genuine review summarization.
  2. Enforce minimum review threshold (requires ≥ 3 reviews).
  3. Cache summaries in Firestore (`users/{driverId}.aiReviewSummary`) to minimize API calls and latency.
- **Existing Files Affected:**
  - `src/screens/customer/DriverProfile.tsx` (Display genuine summary or threshold message).
  - `src/services/reviewService.ts`.
- **New Files Required:**
  - `src/services/aiSummaryService.ts` (Review aggregation, threshold check, Gemini API prompt execution).
- **Threshold Rule:**
  - If `reviews.length < 3`: Render *"New driver on platform. Insufficient reviews for AI summary (3 verified reviews required)."*
  - If `reviews.length >= 3`: Execute Gemini 1.5 Flash summarization with prompt constrained to verified review texts. Cache in Firestore document.
