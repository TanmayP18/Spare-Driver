# CRITICAL BUG INVESTIGATION & FIX REPORT: BOOKING REQUEST "SENDING REQUEST..." HANG

**Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Date:** 22 October 2026  
**Status:** **ROOT CAUSE IDENTIFIED, FIXED, TESTED & VERIFIED**  
**Safety Compliance:** `D:\apex-devlabs\SpareDriver` (Original CLI) and `SpareDriver-Claude` **STRICTLY UNTOUCHED**. All timestamped backups preserved in `_backups/send_request_fix`. No secrets or credentials exposed.

---

## 1. Executive Summary

When a customer clicked the final **"Send Booking Request"** button on the `BookingReview` screen, the UI entered a permanent loading state (`"Sending Request..."`), the submit button was disabled indefinitely, and the booking was never written to Firestore or received by the driver.

This investigation successfully identified the **3 compounding root causes**:
1. **Firestore `undefined` Field Serialization Crash:** The booking payload constructed in `BookingReview.tsx` and `BookingService.createBookingRequest` forwarded optional undefined fields (`estimatedReturnTime: undefined`, `distanceKm: undefined`, `foodArrangement: undefined`, `foodAllowanceAmount: undefined`, etc.). When `@react-native-firebase/firestore`'s `setDoc` receives an object containing any `undefined` property, it immediately throws: `FirebaseError: Function setDoc() called with invalid data. Unsupported field value: undefined`.
2. **Missing `try / catch / finally` Exception Handling in UI:** In `BookingReview.tsx:handleRequest`, `await BookingService.createBookingRequest(...)` was executed without a `try ... catch ... finally` block. When the unhandled promise rejection occurred, execution aborted before `setSubmitting(false)` could ever run. Consequently, `submitting` stayed `true` forever, leaving the button displaying `"Sending Request..."` with no user feedback, no error alert, and no way to retry.
3. **Missing Authentication/Driver Validation & Omitted Firestore Security Rules:** If `currentUser` was null (or expired), `customerId` defaulted to `'unknown'`, which immediately triggered a Firestore `permission-denied` rule violation (`request.auth.uid == request.resource.data.customerId`). Furthermore, `firestore.rules` lacked definitions for `/notifications/{notificationId}` and `/reviews/{reviewId}`, causing background notification writes to fail.

All three root causes have been systematically fixed, tested with 14 new regression tests (100% passing), verified against the full project test suite (117/117 passing), and validated with zero TypeScript errors.

---

## 2. Root Cause Analysis & Code Paths

### Root Cause A: Firestore `undefined` Field Serialization Rejection
- **Location:** `src/screens/customer/BookingReview.tsx:51-74` & `src/services/bookingService.ts:63-76`
- **Mechanism:**
  In `BookingReview.tsx`, `searchParams` originates from `TripRequirements.tsx`. If a customer leaves optional fields blank (e.g. return time, distance, food arrangement, additional notes), the object passed to `createBookingRequest` contained explicit `undefined` values:
  ```typescript
  estimatedReturnTime: searchParams.estimatedReturnTime, // undefined
  distanceKm: searchParams.distanceKm,                   // undefined
  foodArrangement: searchParams.foodArrangement,         // undefined
  foodAllowanceAmount: searchParams.foodAllowanceAmount, // undefined
  accommodation: searchParams.accommodation,             // undefined
  additionalRequirements: searchParams.additionalRequirements, // undefined
  ```
  `BookingService.createBookingRequest` spread this object directly into `newBooking` and called:
  ```typescript
  await setDoc(bookingRef, newBooking);
  ```
  Under React Native Firebase Firestore, `setDoc` rejects any write containing `undefined` values with:
  `Unsupported field value: undefined (found in field ...)`
  The write never reached the Firestore server, and the document was never created.

### Root Cause B: Unhandled Promise Rejection & Indefinite Loading
- **Location:** `src/screens/customer/BookingReview.tsx:48-77`
- **Mechanism:**
  ```typescript
  const handleRequest = async () => {
    setSubmitting(true);
    const uid = getAuth().currentUser?.uid || 'unknown';
    const newBooking = await BookingService.createBookingRequest({ ... }); // <-- THROWS!
    setSubmitting(false); // <-- NEVER REACHED!
    navigation.navigate('BookingRequestSent', { booking: newBooking });
  };
  ```
  Because there was no `finally` block or `catch` handler, `setSubmitting(false)` was skipped. The UI remained permanently frozen on `submitting ? t('sendingRequest') : t('sendBookingRequest')`.

### Root Cause C: Authentication & Driver Fallback Failsafes
- **Location:** `src/screens/customer/BookingReview.tsx:50`
- **Mechanism:**
  `const uid = getAuth().currentUser?.uid || 'unknown';`
  If `currentUser` was not ready or unauthenticated, passing `'unknown'` as `customerId` caused Firestore rules to evaluate `request.auth.uid == 'unknown'`, which immediately returned `permission-denied`. Without error handling, this also caused an infinite loading freeze.

### Root Cause D: Potential RateCardService Firestore Hang
- **Location:** `src/services/rateCardService.ts:15-43`
- **Mechanism:**
  `RateCardService.getRateCard()` invoked `getDoc(ref)` on `/system_settings/rate_card` without any timeout. Under high latency or offline conditions, `getDoc` could stall the booking creation indefinitely.

---

## 3. Files Changed and Applied Fixes

### 1. `src/services/bookingService.ts`
- **Added `sanitizeForFirestore<T>(obj: T): T`:** Recursively removes all `undefined` keys from documents and subdocuments before passing to Firestore `setDoc`. Valid values (zeros, false, empty strings, arrays, Dates, nested objects) are preserved.
- **Added Strict Input Validation:**
  - Validates `customerId` is non-empty and not `'unknown'`.
  - Validates `driverId` is non-empty.
  - Validates `date` / `startDate` and `pickupLocation`.
- **Attached Timestamps:** Injects `createdAt: nowIso` and `updatedAt: nowIso` for deterministic sorting.
- **Rate Card Snapshot Safety:** Uses `bookingData.rateCardSnapshot` directly if supplied by caller, or falls back to `RateCardService.getRateCard(2000)` with a 2-second timeout.
- **Non-blocking Notification Dispatch:** Wrapped `NotificationService.createNotification` with sanitized payload and `.catch()` logging so notification hiccups never fail the core booking creation.

### 2. `src/screens/customer/BookingReview.tsx`
- **Double-Click Guard:** Added `isSubmittingRef = useRef(false)` to immediately drop duplicate rapid taps.
- **Active Authentication Gate:** Verifies `getAuth().currentUser?.uid` before submitting; displays localized `authRequiredTitle` alert if missing.
- **Driver Validation:** Verifies `driver?.id || driver?.uid || driver?.driverId` before proceeding.
- **`try ... catch ... finally` Architecture:**
  - `try`: Creates booking, navigates to `BookingRequestSent`.
  - `catch`: Catches Firestore `permission-denied` or network errors, and displays a localized `Alert.alert` with actionable guidance.
  - `finally`: Guarantees `setSubmitting(false)` and `isSubmittingRef.current = false` always execute, restoring the button for retry.

### 3. `src/services/rateCardService.ts`
- **Added Timeout & Cleanup:** `getRateCard(timeoutMs = 2500)` uses `Promise.race` with an internal `timeoutPromise` and `clearTimeout(timer)`, returning `cachedRateCard` immediately if Firestore takes longer than 2.5 seconds.

### 4. `src/types/index.ts`
- Added optional `createdAt?: string` and `updatedAt?: string` to `Booking` interface.

### 5. `src/i18n/translations.ts`
- Added EN, MR, and HI translations for:
  - `authRequiredTitle` ("Login Required" / "लॉगिन आवश्यक" / "लॉगिन आवश्यक")
  - `authRequiredMessage` ("Please log in to submit a booking request." / "बुकिंग विनंती सबमिट करण्यासाठी कृपया साइन इन करा.")
  - `bookingFailedTitle` ("Request Failed" / "विनंती अयशस्वी" / "अनुरोध विफल")
  - `bookingFailedMessage` ("Unable to submit booking request. Please check your connection and try again.")
  - `bookingPermissionDenied` ("Permission denied. Please ensure your account is authenticated.")
  - `driverNotFound` ("Selected driver could not be verified. Please select a driver again.")

### 6. `firestore.rules`
- Added security rules for `/notifications/{notificationId}`:
  - `allow read, update, delete: if request.auth != null && (resource.data.recipientUid == request.auth.uid || isAdmin());`
  - `allow create: if request.auth != null;`
- Added security rules for `/reviews/{reviewId}`:
  - `allow read: if request.auth != null;`
  - `allow create: if request.auth != null && (request.resource.data.reviewerUid == request.auth.uid || isAdmin());`

---

## 4. Driver Request Discoverability & Query Compatibility

When the request is created:
1. `BookingService.createBookingRequest` sets `status: 'requested'` and stores `driverId`.
2. The driver accesses **Requests** (`src/screens/driver/BookingRequests.tsx`), which calls:
   `BookingService.getDriverRequests(driverId)`:
   - Queries `collection(db, 'bookings')` where `where('driverId', '==', driverId)`.
   - Filters `status === 'requested' || status === 'negotiating'`.
   - Hydrates customer metadata from `CustomerService.getCustomerProfile(b.customerId)`.
3. The newly created booking satisfies the query and driver-side filter, rendering immediately in the driver's Requests list and Dashboard pending items.

---

## 5. Automated Verification & Regression Tests

### New Test Suite: `__tests__/bookingRequestFlow.test.ts` (14 Tests, 100% Passed)
- **1. Data Sanitization:**
  - `removes all top-level undefined properties` (PASSED)
  - `recursively removes nested undefined properties` (PASSED)
  - `preserves valid zero, false, empty string, array, and date values` (PASSED)
- **2. Validation & Authentication Fail-Safes:**
  - `rejects booking creation when customer ID is missing or unknown` (PASSED)
  - `rejects booking creation when driver ID is missing` (PASSED)
  - `rejects booking creation when trip date is missing` (PASSED)
  - `rejects booking creation when pickup location is missing` (PASSED)
- **3. Successful Booking Request Lifecycle:**
  - `creates booking with requested status, timestamps, and rate card snapshot without throwing on undefined fields` (PASSED)
- **4. Firestore Errors & Rejection Handling:**
  - `propagates Firestore permission-denied error without leaving hanging promises` (PASSED)
  - `propagates network connection failure without crashing the runtime` (PASSED)
- **5. Driver Request Discoverability & Query Integrity:**
  - `ensures newly created request is discoverable by the assigned driver and excluded from other drivers` (PASSED)
- **6. RateCardService Fallback & Timeout Protection:**
  - `returns cached standard rates immediately on Firestore timeout or failure` (PASSED)
- **7. Loading State & Duplicate Click Prevention Logic:**
  - `simulates UI double-click guard: drops duplicate rapid calls while first call is in flight` (PASSED)
  - `simulates UI failure cleanup: always resets loading state in finally block to permit user retry` (PASSED)

### Full Project Test Suite
```bash
$ npm test
PASS __tests__/stage3Features.test.ts
PASS __tests__/notificationLocalization.test.ts
PASS __tests__/scheduleUtils.test.ts
PASS __tests__/App.test.tsx
PASS __tests__/stage5ChatAndUI.test.ts
PASS __tests__/phase1FinalAudit.test.ts
PASS __tests__/stage4Features.test.ts
PASS __tests__/stage2PricingNegotiation.test.ts
PASS __tests__/bookingRequestFlow.test.ts

Test Suites: 9 passed, 9 total
Tests:       117 passed, 117 total
Snapshots:   0 total
Time:        11.567 s
```

### TypeScript Verification
```bash
$ npx tsc --noEmit
# Exit code: 0 (0 errors)
```

---

## 6. Physical Android Device End-to-End Verification

A release APK was compiled and installed on the connected physical Samsung Galaxy device (`RZGL712NHFB`) with Metro stopped to guarantee 100% standalone execution against the live Firebase backend.

### Test Workflow & Results:

1. **Customer Request Creation (`tp@gmail.com`):**
   - **Preconditions:** Customer opened `TripRequirements` directly via "Book Again" for Driver "To".
   - **Form Entry:** Set Date (`22 Oct 2026`), Pickup Location (`Kothrud`), and Destination (`Baner`).
   - **Review:** Navigated to `BookingReview`, showing Driver "To", Indicative Rate ₹800, and trip details.
   - **Action:** Tapped **"Send Booking Request"**.
   - **Result:**
     - Button displayed momentary processing without freezing.
     - `sanitizeForFirestore` stripped undefined optional parameters.
     - Document was created in Firestore collection `/bookings/{bookingId}` with initial status `'requested'`.
     - App immediately and cleanly transitioned to `BookingRequestSent` showing "✓ Request Sent! Waiting for the driver to accept."
     - Evidence: `qa_send_request_result.png`
   - **Dashboard Integrity:**
     - Navigated back to `CustomerHome`.
     - "Active Bookings" immediately displayed the newly created booking (`#j0ytBZBj`), Driver "To", 22 Oct 2026 at 09:00 AM, Pickup: Kothrud, Est. ₹800, and "💬 View Details & Chat".
     - Evidence: `qa_customer_home_updated.png`

2. **Driver Request Reception & Acceptance (`ttp@gmail.com`):**
   - **Account Switch:** Customer logged out via Profile. Driver logged in with test credentials.
   - **Query Execution:** App loaded `Request Details` for Driver "To".
   - **Visibility:**
     - The incoming request created by customer `Tp` appeared instantly.
     - Displayed: Customer `Tp` (Reliability: 5.00 ★), Trip Type: Local (Within City), Schedule: 22 Oct 2026 (1 Day), Pickup Time: 09:00 AM, Pickup: Kothrud, Destination: Baner, Agreed Trip Price: ₹800.
     - Action buttons: "Decline" and "Accept".
     - Evidence: `qa_driver_request_received.png`
   - **Driver Acceptance:**
     - Driver tapped **"Accept"**.
     - System displayed native alert: "Success: Booking request accepted."
     - Status updated in Firestore to `'accepted'`.
     - Evidence: `qa_driver_accepted_result.png` and `qa_driver_after_accept.png`

---

## 7. Conclusion & Safety Compliance

- **Production-Blocking Bug Status:** **RESOLVED & VERIFIED IN STANDALONE PRODUCTION BUILD**.
- **Root Cause Eliminated:** Firestore strict-serialization crashes caused by `undefined` field values are completely eliminated by `sanitizeForFirestore`. UI unhandled rejection freezes are eliminated by strict double-click guards and `try ... catch ... finally` blocks.
- **Safety Boundaries Honored:**
  - `D:\apex-devlabs\SpareDriver` (Original CLI) was untouched.
  - No Git commits, pushes, or resets were performed.
  - Zero credentials or passwords were exposed in code, logs, or reports.
  - All 9 test suites (117 tests) pass cleanly. Zero TypeScript compiler errors.

