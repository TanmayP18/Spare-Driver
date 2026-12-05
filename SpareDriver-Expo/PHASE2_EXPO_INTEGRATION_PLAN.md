# Phase 2: Location, Driver Verification & Reconciliation — Expo Integration Plan

**Project:** `SpareDriver-Expo` (`D:\apex-devlabs\SpareDriver-Expo`)  
**Status:** Completed & Reconciled  

---

## 1. Feature Reconciliation Matrix

| Feature | Expo Status | Claude Reference Status | Reconciliation Outcome |
|---|---|---|---|
| **Booking State Machine** | Verified (18 rules) | Verified (18 rules) | Adopted canonical matrix in `bookingStateMachine.ts`. |
| **Trip Editing & Pending Offers** | Verified (5 tests) | Missing offer supersede | If customer edits trip details before acceptance, active pending offer is marked `superseded` and driver is alerted. |
| **Aadhaar Collection** | Removed cleanly | Not implemented | Excluded from V1 to prevent statutory regulatory risk under the Aadhaar Act. |
| **Driver Verification** | Implemented (DL + PAN/Voter/Passport) | Partial foundation | Front portrait photo + DL + 1 alternative govt photo ID. Not an official identity claim. |
| **Suspended Drivers** | Multi-layer protection | Client filter | Hidden from discovery, rejected pre-submission, and enforced in `firestore.rules`. |
| **Admin Authorization** | Custom claims preferred | Script provided | Rules prefer `request.auth.token.admin == true`; documented migration path. |
| **Maps & Places** | Zero-dependency model | Zero-dependency model | Manual entry primary; optional Places search; Google Maps universal deep linking. |
| **Test Baseline** | 209 passing tests | 233 passing, 4 failing | Expo is 100% green; root causes of Claude's 4 failures diagnosed and resolved. |

---

## 2. Backward Compatibility & System Integrity

1. **Database Schema:**
   - Legacy bookings with flat string addresses continue to render seamlessly.
   - Legacy driver records without verification fields default safely to `verificationStatus: 'unverified'`.
   - Existing active drivers remain discoverable unless explicitly suspended.
2. **Network Resilience:**
   - Single-flight button guards prevent accidental double taps on physical devices.
   - Idempotent `requestId` prevents duplicate booking creation even under spotty network conditions.
   - Uncertain write outcomes query server state before notifying the user.

---

## 3. Pre-Release Device Checklist

Before packaging the final APK for physical device validation:
1. Verify `npx tsc --noEmit` produces 0 errors (Confirmed: 0 errors).
2. Verify `npm test` runs 12 suites and 209 tests with 0 failures (Confirmed: 209 passed).
3. Ensure no hardcoded test credentials or production secret tokens exist in source files.
4. Verify trilingual completeness across all newly introduced alert dialogs and forms.
