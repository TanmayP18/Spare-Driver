# Spare Driver V1 - QA Handoff

This document provides a complete physical testing checklist for the Spare Driver V1 application. It covers all Firebase-integrated flows required for tomorrow's QA.

## QA Testing Checklist

### 1. Authentication & Registration
- **QA-01**: Customer Registration. **Expected**: User successfully registers, gets routed to Customer Home. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-02**: Driver Registration. **Expected**: Driver successfully registers, gets routed to Driver Home. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-03**: Login Persistence. **Expected**: After closing and reopening the app, the user remains logged in. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-04**: Logout. **Expected**: Logs out successfully and returns to the login screen. [ ] PASS / [ ] FAIL / Bug notes: _______

### 2. Profiles
- **QA-05**: Customer Profile. **Expected**: Displays correct name, reliability score (default 100), and history. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-06**: Driver Profile (Edit). **Expected**: Changing experience or rate persists in Firestore and updates locally. Negative rates should be blocked by validation. [ ] PASS / [ ] FAIL / Bug notes: _______

### 3. Customer Booking Flow
- **QA-07**: Date/Time Validation. **Expected**: Selecting a past date/time shows an error and prevents booking request. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-08**: Driver Discovery. **Expected**: Drivers are queried from Firestore. Offline/mock drivers should not appear. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-09**: Booking Request. **Expected**: Sending a request creates a `requested` booking in Firestore and navigates to the Request Sent screen. [ ] PASS / [ ] FAIL / Bug notes: _______

### 4. Driver Acceptance & Real-Time Sync
- **QA-10**: Driver Receives Request. **Expected**: Driver sees the booking request on their Dashboard. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-11**: Accept Booking. **Expected**: Driver accepts -> status becomes `accepted`. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-12**: Customer ↔ Driver Sync (Accept). **Expected**: The customer viewing `BookingDetails` sees the status change to `accepted` instantly without refreshing. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-13**: BOOKED Schedule Creation. **Expected**: A `BOOKED` schedule block is automatically generated for the driver's schedule. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-14**: Reject Request. **Expected**: Driver rejects -> status becomes `rejected`. No schedule block is created. Customer sees rejection in real-time. [ ] PASS / [ ] FAIL / Bug notes: _______

### 5. Schedule & Conflicts
- **QA-15**: Driver Unavailable Block. **Expected**: Driver can manually add an `UNAVAILABLE` block. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-16**: Conflict Detection (Overlap). **Expected**: Another customer tries booking an overlapping time -> backend correctly rejects it with a conflict error message. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-17**: Conflict Detection (No Overlap). **Expected**: Back-to-back bookings (e.g., 10-12, 12-14) are successfully accepted. [ ] PASS / [ ] FAIL / Bug notes: _______

### 6. Cancellation & Replacement
- **QA-18**: Customer Cancellation. **Expected**: Customer can cancel a requested/accepted booking. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-19**: Replacement Flow. **Expected**: If a driver cancels, the customer is prompted to "Find Replacement". [ ] PASS / [ ] FAIL / Bug notes: _______

### 7. Reviews & Ratings
- **QA-20**: Write Review. **Expected**: Customer can review a `completed` booking. Rating is saved to Firestore. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-21**: Duplicate Review Block. **Expected**: Customer cannot review the same booking twice. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-22**: Driver Aggregate Rating. **Expected**: The driver's profile correctly reflects the mathematical average rating and incremented review count. [ ] PASS / [ ] FAIL / Bug notes: _______

### 8. Notifications
- **QA-23**: Booking Lifecycle Notifications. **Expected**: Notifications are created in Firestore for New Request, Accepted, Rejected. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-24**: Read Status. **Expected**: Tapping "Mark All as Read" correctly updates Firestore state and UI. [ ] PASS / [ ] FAIL / Bug notes: _______

### 9. Admin Integration
- **QA-25**: Verifications List. **Expected**: Admin can see pending driver verifications. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-26**: Approve Verification. **Expected**: Approving changes the driver's `verificationStatus` to `verified`. [ ] PASS / [ ] FAIL / Bug notes: _______
- **QA-27**: Admin Stats. **Expected**: Statistics (Total Users, Active Bookings) dynamically reflect the Firestore collections. [ ] PASS / [ ] FAIL / Bug notes: _______

### 10. System Stability
- **QA-28**: Crash Testing. **Expected**: General navigation back-and-forth does not cause the app to crash. Loading/Empty states render properly. [ ] PASS / [ ] FAIL / Bug notes: _______

---

## Bug Report Format

When logging bugs found during physical testing, please use the format below:

**Bug ID:** (e.g., BUG-01)
**Screen:** 
**Role:** (Customer / Driver / Admin)
**Steps to reproduce:** 
1. 
2. 
**Expected:** 
**Actual:** 
**Severity:** (P0, P1, P2, P3)
**Screenshot:** (Link or attach)
**Firestore evidence:** 
**Notes:** 

**Severity Guide:**
- P0: Crash / Data corruption / Security blocker
- P1: Core feature broken (Booking, Sync, Auth)
- P2: Significant UI or functionality issue
- P3: Cosmetic or minor text alignment
