# SPARE DRIVER — REGRESSION TEST PLAN & VERIFICATION MATRIX
**Project Target:** `D:\apex-devlabs\SpareDriver-Expo`  
**Execution Environment:** Physical Android Device (`RZGL712NHFB`) & Expo Runtime  
**Guiding Principle:** Every implementation phase MUST execute and pass this regression matrix before proceeding to the next phase.  

---

## 1. Master Test Matrix

| ID | Test Category | Test Case Description | Preconditions | Expected Result | Regression Risk |
|---|---|---|---|---|---|
| **AUTH-01** | Authentication | Login as Customer (`customer@gmail.com`) | Customer account exists in Auth & Firestore `users` | Navigates immediately to `CustomerNavigator` with Home tab active | High |
| **AUTH-02** | Authentication | Login as Driver (`driver@gmail.com`) | Driver account exists with `role: "driver"` | Navigates immediately to `DriverNavigator` with Dashboard tab active | High |
| **AUTH-03** | Authentication | Login as Admin (`admin@gmail.com`) | Admin account exists with `role: "admin"` | Navigates immediately to `AdminNavigator` with Admin Dashboard active | High |
| **AUTH-04** | Authentication | Registration with +91 Mobile Validation | New user | Exactly 10 digits accepted after +91; rejects alpha, special chars, or incorrect digit count | Medium |
| **AUTH-05** | Authentication | Logout with Confirmation Dialog | User logged in | Shows professional prompt; clicking "Logout" clears session and returns to `AuthNavigator` | Low |
| **DISC-01** | Discovery | Customer searches drivers with Date/Time/Duration | Authenticated as Customer | `AvailableDrivers` lists only drivers who have NO overlapping `blocks` for the requested interval | High |
| **DISC-02** | Discovery | Driver Profile View | Customer selects a driver | Displays name, avatar/initials, rating (2 decimals), experience, base rate, about text | Medium |
| **BOOK-01** | Booking Request | Customer submits booking request | Selected driver, trip details | Booking document created in `bookings` collection with `status: 'requested'`; Driver receives in-app notification | High |
| **BOOK-02** | Booking Acceptance | Driver accepts pending request | Driver views request in `BookingRequests` | Booking status changes to `'accepted'`; block created in `blocks` collection; Customer notified | Critical |
| **BOOK-03** | Booking Lifecycle | Trip Execution (`in_progress` → `completed`) | Booking in `'accepted'` state | Driver starts trip (`in_progress`), then completes trip (`completed`); updates status in real-time on customer device | Critical |
| **BOOK-04** | Cancellation | Customer cancels pending/accepted booking | Booking in `'requested'` or `'accepted'` | Status updates to `'cancelled_by_customer'`; driver schedule block removed; driver notified | High |
| **BOOK-05** | Cancellation | Driver cancels accepted booking | Booking in `'accepted'` | Status updates to `'cancelled_by_driver'`; schedule block removed; customer sees "Find Replacement Driver" button | High |
| **SCHED-01**| Overlap Prevention | Driver attempts to accept overlapping booking | Request A accepted for 2:00 PM - 6:00 PM; Request B received for 4:00 PM - 8:00 PM | Request B acceptance is BLOCKED; error *"Driver no longer available for this time"* raised | Critical |
| **SCHED-02**| Multi-Day Booking | Customer books Outstation Trip across 3 days | Trip from 25 Oct to 27 Oct | Blocks driver for the entire 3-day duration; driver unavailable for other bookings during these dates | Critical |
| **PRICE-01**| Pricing Engine | Local Hourly Calculation | 5 hours @ ₹150/hr | Estimated cost = ₹750; breakdown displays 5 hrs x ₹150 | Medium |
| **PRICE-02**| Pricing Engine | Outstation Daily Calculation | 2 days @ ₹1500/day + 1 night allowance ₹300 | Estimated cost = ₹3300; full itemized breakdown rendered in Booking Review | High |
| **CHAT-01** | Direct Negotiation | Customer sends price offer in Chat | Booking in `'requested'` or `'accepted'` | Offer card rendered in chat with ₹ amount; driver can tap "Accept Offer" or "Decline Offer" | High |
| **CHAT-02** | Agreed Rate Lock | Driver accepts customer's price offer | Offer pending in chat | `booking.agreedRate` locked to offer amount; system confirmation message posted; both parties see updated rate | Critical |
| **DOCS-01** | Verification Upload | Driver uploads Driving License & Masked ID | Driver in `VerificationUI` | Image compressed, uploaded to private storage; document record created with `status: 'pending'` | High |
| **DOCS-02** | Admin Verification | Admin inspects documents and approves driver | Admin in `VerificationDetails` | Document images rendered cleanly; clicking "Approve" sets `verificationStatus: 'verified'` and awards badge | High |
| **REV-01**  | Reviews & Ratings | Customer submits 5-star review after trip completion | Booking `status: 'completed'` | Review written to `reviews`; driver average rating updated via transaction; duplicate review blocked | Medium |
| **HIST-01** | Earnings & PDF | Driver views monthly earnings and exports PDF | Driver with completed bookings | Displays monthly totals; clicking "Export PDF" compiles HTML statement and opens native share dialog | Medium |
| **I18N-01** | Localization | Switch language to Marathi (मराठी) | User in Profile settings | UI text across all screens re-renders in Marathi without crashing or missing keys | High |
| **I18N-02** | Localization | Switch language to Hindi (हिंदी) | User in Profile settings | UI text across all screens re-renders in Hindi without crashing or missing keys | High |
| **SEC-01**  | Security Rules | Customer queries available driver schedule blocks | Customer searching trips | Security rules allow reading availability blocks without permission errors | Critical |
| **SEC-02**  | Security Rules | Unauthorized user attempts to read private driver documents | Attacker with different UID | Firestore Security Rules REJECT read access; only driver and admin can access | Critical |

---

## 2. Automated Static Verification Commands
Before any code check-in or device test, execute:
```powershell
# 1. Type safety check
cd D:\apex-devlabs\SpareDriver-Expo
npx tsc --noEmit

# 2. Expo public configuration check
npx expo config --type public

# 3. Unit & Component test suite
npm test -- --watchAll=false
```

---

## 3. Physical Device Testing Protocol (`RZGL712NHFB`)
1. Ensure Metro is started or test with standalone APK:
   ```powershell
   adb -s RZGL712NHFB reverse tcp:8081 tcp:8081
   ```
2. Clear Logcat buffer:
   ```powershell
   adb -s RZGL712NHFB logcat -c
   ```
3. Monitor runtime errors during test execution:
   ```powershell
   adb -s RZGL712NHFB logcat -s ReactNative:V ReactNativeJS:V AndroidRuntime:E
   ```
4. Capture screenshot upon completion of each flow to maintain visual proof.
