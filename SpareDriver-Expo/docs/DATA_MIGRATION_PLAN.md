# SPARE DRIVER — DATA SCHEMA & BACKWARD COMPATIBILITY MIGRATION PLAN
**Target Project:** `D:\apex-devlabs\SpareDriver-Expo`  
**Firestore Version:** Cloud Firestore Rules v2  
**Database ID:** `(default)`  

---

## 1. Schema Delta & Evolution Overview

To support multi-day bookings, advanced pricing, food arrangements, chat negotiation, and private verification documents without breaking previously created bookings and driver profiles, the Firestore schema undergoes a structured, non-destructive migration.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "participates in"
    USERS ||--o{ BLOCKS : "schedules"
    BOOKINGS ||--o{ MESSAGES : "contains"
    USERS ||--o{ VERIFICATION_DOCS : "submits"
    
    USERS {
        string id PK
        string role "customer | driver | admin"
        string name
        string email
        string phone
        string photoURL "NEW"
        string preferredLanguage "NEW (en | mr | hi)"
        map pricing "NEW (hourlyRate, dailyRateLocal, dailyRateOutstation, extraHourRate)"
        number indicativeRate "LEGACY FALLBACK"
        string verificationStatus "verified | pending | rejected | unverified"
    }

    BOOKINGS {
        string id PK
        string customerId FK
        string driverId FK
        string tripType "NEW (local_hourly | local_daily | outstation_daily)"
        string startDate "NEW (YYYY-MM-DD)"
        string endDate "NEW (YYYY-MM-DD)"
        string date "LEGACY FALLBACK"
        string startTime
        number durationHours
        number estimatedRate
        number agreedRate "NEW (Binding Contract Price)"
        map priceBreakdown "NEW (base, extra, night, food, total)"
        map arrangements "NEW (food, accommodation, toll)"
        string status
    }

    BLOCKS {
        string id PK
        string driverId FK
        string type "BOOKED | UNAVAILABLE"
        string startDate "NEW (YYYY-MM-DD)"
        string endDate "NEW (YYYY-MM-DD)"
        string date "LEGACY FALLBACK"
        string startTime
        string endTime
        string bookingId FK
    }

    MESSAGES {
        string id PK
        string bookingId FK
        string senderId FK
        string text
        string type "text | price_offer | system"
        number offerPrice "NEW"
        string offerStatus "NEW (pending | accepted | declined)"
        string createdAt
    }
```

---

## 2. Backward Compatibility Strategy

### 2.1 Lazy Client-Side Hydration (Zero Downtime)
Rather than requiring a disruptive database wipe, all services will implement **Dual-Read Logic**:

1. **Driver Rates (`DriverSummary`):**
   ```typescript
   export const parseDriverPricing = (driverData: any) => {
     if (driverData.pricing && typeof driverData.pricing.hourlyRate === 'number') {
       return driverData.pricing;
     }
     // Fallback to legacy indicativeRate
     const baseRate = Number(driverData.indicativeRate) || 150;
     return {
       hourlyRate: baseRate,
       dailyRateLocal: baseRate * 8,       // 8 hr package
       dailyRateOutstation: baseRate * 10, // 10-12 hr package
       extraHourRate: baseRate,
       nightAllowance: 300
     };
   };
   ```

2. **Booking Dates (`Booking`):**
   ```typescript
   export const parseBookingDates = (bookingData: any) => {
     const startDate = bookingData.startDate || bookingData.date;
     const endDate = bookingData.endDate || bookingData.date;
     return {
       startDate,
       endDate,
       isMultiDay: startDate !== endDate
     };
   };
   ```

3. **Agreed Rates (`Booking`):**
   ```typescript
   export const parseBookingRate = (bookingData: any) => {
     return {
       estimatedRate: Number(bookingData.estimatedRate) || 0,
       agreedRate: Number(bookingData.agreedRate || bookingData.estimatedRate) || 0
     };
   };
   ```

---

## 3. Security Rules Migration

Update [`firestore.rules`](file:///D:/apex-devlabs/SpareDriver-Expo/firestore.rules) to:
1. Allow authenticated customers to query `blocks` for availability checking without getting permission denied.
2. Restrict `users/{uid}/verification/*` to the document owner and Admin only.
3. Allow `bookings/{bookingId}/messages/*` only to the booking's Customer, Driver, and Admin.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    function isBookingParticipant(bookingId) {
      let booking = get(/databases/$(database)/documents/bookings/$(bookingId)).data;
      return request.auth.uid == booking.customerId || request.auth.uid == booking.driverId || isAdmin();
    }

    // Users
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId || isAdmin();

      // Private verification documents (Compliance & Privacy)
      match /verification/{docId} {
        allow read, write: if request.auth.uid == userId || isAdmin();
      }
    }

    // Bookings
    match /bookings/{bookingId} {
      allow read, write: if request.auth.uid == resource.data.customerId 
                          || request.auth.uid == resource.data.driverId 
                          || isAdmin();
      allow create: if request.auth != null;

      // Booking-specific chat messages
      match /messages/{messageId} {
        allow read, create: if isBookingParticipant(bookingId);
        allow update, delete: if isAdmin();
      }
    }

    // Availability Blocks
    match /blocks/{blockId} {
      // Fix: Authenticated customers can read blocks to check driver availability
      allow read: if request.auth != null;
      allow write: if request.auth.uid == resource.data.driverId || isAdmin();
      allow create: if request.auth != null;
    }

    // Reviews & Reports
    match /reviews/{reviewId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if isAdmin();
    }

    match /reports/{reportId} {
      allow read, write: if isAdmin();
      allow create: if request.auth != null;
    }
    
    match /notifications/{notifId} {
      allow read, update: if request.auth.uid == resource.data.recipientUid;
      allow create: if request.auth != null;
    }
  }
}
```

---

## 4. Optional One-Time Firestore Migration Script
If desired, a safe, non-destructive Node.js batch script can be executed using Firebase Admin SDK to populate `pricing` and `agreedRate` for existing documents without altering any other data.
- **Location:** `scripts/migrate_v2_schema.js` (to be created during Phase 2).
- **Execution:** Dry-run mode first, followed by live batch write.
