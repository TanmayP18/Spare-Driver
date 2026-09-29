# Spare Driver — Complete Implementation Plan

> **Project:** Spare Driver – Freelance Driver Hiring and Booking Application
> **Type:** Final-Year Diploma Computer Engineering Capstone
> **Stack:** React Native (TypeScript) · Firebase · Cloud Firestore · React Navigation v7 · React Native Maps
> **Platform:** Android (primary), iOS (compatible)
> **Date:** September 2026

---

## A. Product Understanding

### What Spare Driver Is

Spare Driver is a **freelance marketplace for temporary/independent drivers** — analogous to "Upwork/Fiverr for drivers." A customer who already owns or has access to a vehicle needs someone to drive it. They open Spare Driver, discover available freelance drivers, compare profiles/experience/ratings/rates, optionally use AI recommendations, and send a booking request. The driver — an independent service provider — reviews and accepts or rejects the request.

### What Spare Driver Is NOT

This is **not** a ride-hailing app (Uber/Ola/Rapido). In ride-hailing, the platform provides transportation. In Spare Driver, the **customer provides the vehicle**; the platform provides the **driver**.

### Competitive Landscape (Factual)

| Platform | Model | Key Trait |
|---|---|---|
| **DriveU** | On-demand driver platform (India). Asset-light. Provides verified, uniformed drivers for customer vehicles. Has evolved into a "SuperApp" with car wash/servicing. | Platform-controlled pricing and driver assignment |
| **DriverHire / Driver On Hire** | On-demand verified drivers for local, outstation, permanent/temporary needs. App with real-time tracking. | Traditional service-provider model |
| **Otoddy** | Driver booking platform where **drivers set their own hourly fares**. Customers browse and choose drivers. Background checks. | Closest to marketplace model |
| **Drivers4Me** | On-demand and dedicated drivers across major cities. | Similar to DriveU |
| **Dryber** | Hourly, daily, outstation driver bookings in Delhi/NCR region. | Regional focus |

### Spare Driver's Differentiation

Spare Driver's explicit differentiator is the **structured freelance-marketplace model** with:

1. **Driver-managed profiles** — drivers present themselves like freelancers on Upwork
2. **Driver-set rates** — drivers control their own pricing
3. **Customer choice** — customers browse, compare, and select (not auto-assigned)
4. **Reputation/XP system** — multi-factor reputation, not just booking count
5. **AI-assisted recommendations** — intelligent matching, not just proximity
6. **Review summarization** — AI-generated summaries of review sentiment

> [!NOTE]
> We do not claim competitors lack these features. We position Spare Driver as having all these elements in a cohesive freelance-marketplace architecture. The project stands on its own merit.

---

## B. Architecture Proposal

### High-Level Architecture

```mermaid
flowchart TD
    subgraph Client["React Native App"]
        UI["UI Layer (Screens + Components)"]
        Nav["React Navigation v7"]
        State["State Management (Context + Hooks)"]
        Services["Service Layer"]
    end

    subgraph Firebase["Firebase Platform"]
        Auth["Firebase Auth"]
        FS["Cloud Firestore"]
        Storage["Firebase Storage"]
        FCM["Firebase Cloud Messaging"]
        Functions["Cloud Functions (v2)"]
    end

    subgraph External["External APIs"]
        GMaps["Google Maps APIs"]
        AI["AI/LLM API (review summarization)"]
    end

    UI --> Nav
    UI --> State
    State --> Services
    Services --> Auth
    Services --> FS
    Services --> Storage
    Services --> FCM
    Services --> GMaps
    Functions --> FS
    Functions --> AI
    Functions --> FCM
```

### Architecture Decisions

| Decision | Rationale |
|---|---|
| **No separate Node.js/Express backend** | Firebase provides Auth, database, storage, serverless functions, and push notifications. A separate backend adds unnecessary infrastructure for a capstone project. |
| **Cloud Functions for server-side logic** | Used only where client-side execution is inappropriate: reputation recalculation, AI review summarization, booking conflict validation, push notifications. |
| **React Navigation v7 with Static API** | Latest stable version (released Nov 2024). Static API simplifies TypeScript inference and deep linking. Role-based navigation uses conditional root navigators. |
| **Context + custom hooks for state** | Avoids Redux/MobX complexity. Auth state, user profile, and booking state managed via React Context. Feature-specific state managed via custom hooks. |
| **Feature-oriented project structure** | Each feature (auth, bookings, driver, customer, etc.) is self-contained with its own screens, components, hooks, and services. Enables traceability and maintainability. |

### Why NOT These

| Rejected | Why |
|---|---|
| Redux / Zustand | Over-engineered for this scope. Context + hooks sufficient for role-based state. |
| Expo | While Expo has improved, React Native CLI gives us full native module control for Maps, FCM, and Firebase native SDKs without ejecting. Better for learning the full Android build pipeline. |
| Separate SQL DB | Firestore handles our document-oriented data model naturally. No relational joins needed at MVP scale. |
| Docker / K8s | Cloud Functions are serverless. No container orchestration needed. |
| Microservices | Single Firebase project with organized Cloud Functions is sufficient. |

---

## C. Complete Feature/Module Breakdown

### Module Map

```mermaid
flowchart LR
    subgraph Core["Core Modules"]
        AUTH["Authentication"]
        PROFILE["Profile Management"]
        ROLES["Role-Based Access"]
    end

    subgraph Marketplace["Marketplace Modules"]
        DISCOVERY["Driver Discovery"]
        AVAILABILITY["Availability Management"]
        RATES["Rate Management"]
        BOOKING["Booking System"]
    end

    subgraph Trust["Trust & Reputation"]
        RATING["Ratings & Reviews"]
        REPUTATION["Reputation/XP Engine"]
        VERIFICATION["Driver Verification"]
    end

    subgraph Intelligence["AI Modules"]
        RECOMMEND["Driver Recommendation"]
        SUMMARIZE["Review Summarization"]
    end

    subgraph Platform["Platform Modules"]
        NOTIFICATION["Notifications"]
        MAPS["Maps & Location"]
        ADMIN["Admin Panel"]
    end

    AUTH --> PROFILE
    PROFILE --> ROLES
    ROLES --> DISCOVERY
    ROLES --> AVAILABILITY
    AVAILABILITY --> BOOKING
    RATES --> BOOKING
    BOOKING --> RATING
    RATING --> REPUTATION
    DISCOVERY --> RECOMMEND
    RATING --> SUMMARIZE
    BOOKING --> NOTIFICATION
```

### Detailed Module Breakdown

#### Module 1: Authentication
- Email/password registration and login
- Google Sign-In (OAuth)
- Role selection at registration (Customer or Driver)
- Persistent auth state with Firebase Auth
- Password reset flow
- Session management

#### Module 2: Profile Management
- **Customer Profile:** Name, phone, profile photo, city, joined date
- **Driver Profile:** Name, phone, profile photo, city, experience (years), vehicle types driven, languages, about/bio, license info, verification status, rating summary, total completed bookings, reputation/XP level
- Profile editing
- Profile photo upload (Firebase Storage)

#### Module 3: Role-Based Access Control
- Three roles: `customer`, `driver`, `admin`
- Role stored in user document
- Navigation tree changes based on role
- Firestore security rules enforce role-based access
- Custom claims via Cloud Functions for admin role

#### Module 4: Driver Discovery
- List of available drivers with cards showing key info
- Search by name/location
- Filter by: availability, experience, rating, rate range, verification status, vehicle types
- Sort by: rating, experience, rate, distance
- Pagination (Firestore cursor-based)

#### Module 5: Availability Management
- Drivers set availability as date/time slots
- Calendar-based UI for managing slots
- Slot states: `available`, `booked`, `unavailable`
- Automatic slot blocking when booking is confirmed
- Conflict detection against confirmed bookings

#### Module 6: Rate Management
- Drivers set a base hourly rate
- Drivers can set different rates for: local, outstation, night
- Rates displayed on profile and discovery cards
- Rates are indicative (final price agreed between parties)

#### Module 7: Booking System
- Customer sends booking request with: date, time, duration, pickup location, trip type, notes
- Driver receives notification
- Driver accepts or rejects
- Booking state machine (detailed in Section G)
- Booking history for both parties
- Conflict prevention on accept

#### Module 8: Ratings & Reviews
- Customer rates driver after booking completion (1–5 stars)
- Customer writes text review
- Driver can rate customer (for mutual trust)
- Reviews visible on driver profile
- Review moderation flags

#### Module 9: Reputation/XP Engine
- Multi-factor reputation score (not just rating average)
- Factors: avg rating, completed bookings, cancellation rate, reliability, verification, experience
- XP as gamification layer (levels: Beginner → Verified → Experienced → Expert → Elite)
- New driver fairness: XP starts > 0, shown as "New Driver" badge
- Recalculated via Cloud Function on relevant events

#### Module 10: Driver Verification
- Driver submits verification documents (license, ID)
- Documents stored in Firebase Storage (private bucket)
- Admin reviews and approves/rejects
- Verification status shown on profile: `unverified`, `pending`, `verified`, `rejected`, `suspended`
- Architecture supports future document types

#### Module 11: AI Driver Recommendation
- Weighted scoring algorithm in Cloud Functions
- Inputs: customer requirements (date, location, duration) → matched against driver availability, proximity, rating, experience, completed bookings, verification, rate
- Returns ranked list of recommended drivers
- Customer sees "Recommended for you" section
- Phase 1: Rule-based weighted scoring
- Phase 2 (future): ML model trained on booking history

#### Module 12: AI Review Summarization
- Cloud Function triggered when driver accumulates 5+ reviews
- Calls LLM API (Gemini API) with review texts
- Generates concise summary: "Customers frequently mention this driver is punctual, experienced, and polite"
- Summary cached in driver document
- Refreshed periodically or on new review

#### Module 13: Notifications
- Firebase Cloud Messaging for push notifications
- In-app notification feed
- Notification types: booking request, booking accepted/rejected, booking reminder, review received, verification status update
- Sent via Cloud Functions on relevant Firestore triggers

#### Module 14: Maps & Location
- Google Maps display on driver profiles and booking details
- Customer sets pickup location via map picker
- Distance calculation between customer and driver
- Location-based driver discovery (drivers near customer)
- **NOT in MVP:** Live tracking

#### Module 15: Admin Panel
- Web dashboard (or dedicated app screens for admin role)
- User management (view, suspend, deactivate)
- Verification review queue
- Reported content/review moderation
- Platform statistics
- **MVP:** Basic admin screens within the app for admin role users

---

## D. User Journeys

### Customer Journey

```mermaid
flowchart TD
    A["Open App"] --> B{"Logged In?"}
    B -->|No| C["Register/Login"]
    C --> D["Select Role: Customer"]
    D --> E["Complete Profile"]
    B -->|Yes| F["Home / Driver Discovery"]
    E --> F
    F --> G["Browse Drivers"]
    G --> H["Apply Filters / Search"]
    H --> I["View AI Recommendations"]
    I --> J["View Driver Profile"]
    J --> K["Read Reviews + AI Summary"]
    K --> L["Compare Drivers"]
    L --> M["Send Booking Request"]
    M --> N["Wait for Driver Response"]
    N --> O{"Driver Response"}
    O -->|Accepted| P["Booking Confirmed"]
    O -->|Rejected| Q["Search Again"]
    P --> R["Booking Day"]
    R --> S["Mark Complete"]
    S --> T["Rate & Review Driver"]
    T --> F
```

### Driver Journey

```mermaid
flowchart TD
    A["Open App"] --> B{"Logged In?"}
    B -->|No| C["Register/Login"]
    C --> D["Select Role: Driver"]
    D --> E["Complete Profile"]
    E --> F["Set Availability"]
    F --> G["Set Rates"]
    B -->|Yes| H["Dashboard"]
    G --> H
    H --> I["Receive Booking Request (Push Notification)"]
    I --> J["Review Request Details"]
    J --> K{"Accept or Reject?"}
    K -->|Accept| L["Booking Confirmed"]
    K -->|Reject| M["Request Rejected"]
    L --> N["Booking Day"]
    N --> O["Complete Booking"]
    O --> P["Receive Rating/Review"]
    P --> Q["Reputation Updated"]
    Q --> H
    M --> H
```

### Admin Journey

```mermaid
flowchart TD
    A["Login as Admin"] --> B["Admin Dashboard"]
    B --> C["View Pending Verifications"]
    C --> D["Review Driver Documents"]
    D --> E{"Approve or Reject"}
    E -->|Approve| F["Driver Verified"]
    E -->|Reject| G["Driver Notified with Reason"]
    B --> H["View Reported Content"]
    H --> I["Moderate / Remove"]
    B --> J["View Platform Stats"]
    B --> K["Manage Users"]
    K --> L["Suspend / Deactivate Accounts"]
```

---

## E. Database Design

### Firestore Collection Structure

```mermaid
erDiagram
    USERS ||--o| DRIVERS : "extends (if role=driver)"
    USERS ||--o| CUSTOMERS : "extends (if role=customer)"
    DRIVERS ||--o{ AVAILABILITY_SLOTS : "has"
    DRIVERS ||--o{ BOOKINGS : "receives"
    CUSTOMERS ||--o{ BOOKINGS : "creates"
    BOOKINGS ||--o| REVIEWS : "generates"
    DRIVERS ||--o{ REVIEWS : "receives"
    DRIVERS ||--o| VERIFICATION : "submits"
    USERS ||--o{ NOTIFICATIONS : "receives"
```

### Collection: `users`

```typescript
// Document ID: Firebase Auth UID
interface UserDocument {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  profilePhotoUrl: string | null;
  role: 'customer' | 'driver' | 'admin';
  city: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isActive: boolean;
  isSuspended: boolean;
  fcmToken: string | null; // for push notifications
}
```

### Collection: `drivers`

```typescript
// Document ID: same as user UID
interface DriverDocument {
  uid: string;
  displayName: string;
  profilePhotoUrl: string | null;
  phone: string;
  city: string;
  bio: string;
  experienceYears: number;
  vehicleTypes: string[]; // e.g., ['sedan', 'suv', 'hatchback']
  languages: string[];
  
  // Rates
  baseHourlyRate: number;
  outstationDailyRate: number | null;
  nightRateMultiplier: number; // e.g., 1.5x

  // Location (for proximity-based discovery)
  location: GeoPoint | null;
  locationUpdatedAt: Timestamp | null;

  // Reputation (computed by Cloud Function)
  avgRating: number;       // 0.0 to 5.0
  totalRatings: number;
  completedBookings: number;
  cancellationRate: number; // 0.0 to 1.0
  reputationScore: number;  // composite 0–100
  xpLevel: 'new' | 'beginner' | 'verified' | 'experienced' | 'expert' | 'elite';
  xpPoints: number;

  // Verification
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected' | 'suspended';
  
  // AI-generated
  reviewSummary: string | null;
  reviewSummaryUpdatedAt: Timestamp | null;

  // Metadata
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isActive: boolean;
}
```

### Collection: `customers`

```typescript
// Document ID: same as user UID
interface CustomerDocument {
  uid: string;
  displayName: string;
  profilePhotoUrl: string | null;
  phone: string;
  city: string;
  totalBookings: number;
  avgDriverRating: number | null; // rating given BY drivers
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Collection: `availabilitySlots`

```typescript
// Document ID: auto-generated
interface AvailabilitySlotDocument {
  driverUid: string;
  date: string;           // 'YYYY-MM-DD'
  startTime: string;      // 'HH:mm' (24h)
  endTime: string;        // 'HH:mm' (24h)
  status: 'available' | 'booked' | 'unavailable';
  bookingId: string | null; // linked booking if status = 'booked'
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

> [!IMPORTANT]
> **Why time slots instead of `isAvailable: boolean`?** A boolean only captures "available right now." Slots capture when a driver is available on specific dates/times, enabling conflict detection and future booking. This is essential for a marketplace where customers book in advance.

### Collection: `bookings`

```typescript
// Document ID: auto-generated
interface BookingDocument {
  bookingId: string;
  customerUid: string;
  driverUid: string;

  // Request details
  date: string;            // 'YYYY-MM-DD'
  startTime: string;       // 'HH:mm'
  estimatedDuration: number; // hours
  tripType: 'local' | 'outstation' | 'airport' | 'event' | 'other';
  pickupLocation: {
    address: string;
    latitude: number;
    longitude: number;
  };
  dropoffLocation: {
    address: string;
    latitude: number;
    longitude: number;
  } | null;
  notes: string;

  // Pricing
  estimatedRate: number;    // driver's rate at time of request
  agreedRate: number | null; // final agreed rate (if different)

  // State
  status: BookingStatus;
  statusHistory: {
    status: BookingStatus;
    timestamp: Timestamp;
    reason?: string;
  }[];

  // Timestamps
  requestedAt: Timestamp;
  respondedAt: Timestamp | null;
  startedAt: Timestamp | null;
  completedAt: Timestamp | null;
  cancelledAt: Timestamp | null;
  cancellationReason: string | null;
  cancelledBy: 'customer' | 'driver' | null;

  // Review tracking
  customerReviewId: string | null;
  driverReviewId: string | null;

  createdAt: Timestamp;
  updatedAt: Timestamp;
}

type BookingStatus = 
  | 'requested'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'completed'
  | 'cancelled_by_customer'
  | 'cancelled_by_driver'
  | 'expired';
```

### Collection: `reviews`

```typescript
// Document ID: auto-generated
interface ReviewDocument {
  reviewId: string;
  bookingId: string;
  reviewerUid: string;     // who wrote the review
  reviewerRole: 'customer' | 'driver';
  revieweeUid: string;     // who is being reviewed
  rating: number;          // 1 to 5
  comment: string;
  createdAt: Timestamp;
  isModerated: boolean;
  isFlagged: boolean;
  flagReason: string | null;
}
```

### Collection: `verifications`

```typescript
// Document ID: driver UID
interface VerificationDocument {
  driverUid: string;
  documents: {
    type: 'driving_license' | 'id_proof' | 'address_proof';
    storageUrl: string;     // Firebase Storage path (private)
    uploadedAt: Timestamp;
  }[];
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null; // admin UID
  reviewedAt: Timestamp | null;
  rejectionReason: string | null;
  submittedAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Collection: `notifications`

```typescript
// Document ID: auto-generated
interface NotificationDocument {
  recipientUid: string;
  type: 'booking_request' | 'booking_accepted' | 'booking_rejected' 
      | 'booking_cancelled' | 'booking_reminder' | 'review_received'
      | 'verification_update' | 'system';
  title: string;
  body: string;
  data: Record<string, string>; // navigation data
  isRead: boolean;
  createdAt: Timestamp;
}
```

### Firestore Indexes Required

| Collection | Fields | Purpose |
|---|---|---|
| `drivers` | `city`, `verificationStatus`, `avgRating` | Discovery filtering |
| `drivers` | `isActive`, `reputationScore` (desc) | Sorted driver listing |
| `availabilitySlots` | `driverUid`, `date`, `status` | Availability lookup |
| `bookings` | `customerUid`, `status`, `requestedAt` (desc) | Customer booking history |
| `bookings` | `driverUid`, `status`, `requestedAt` (desc) | Driver booking history |
| `reviews` | `revieweeUid`, `createdAt` (desc) | Driver reviews listing |
| `notifications` | `recipientUid`, `isRead`, `createdAt` (desc) | Notification feed |

### Read/Write Pattern Optimization

| Pattern | Design Choice |
|---|---|
| Driver discovery list | Read `drivers` collection with filters. Denormalized fields (avgRating, completedBookings, verificationStatus) avoid sub-collection joins. |
| Driver profile detail | Single document read from `drivers`. Reviews as separate paginated query. |
| Booking creation | Write to `bookings`, then Cloud Function sends notification. |
| Availability check | Query `availabilitySlots` by `driverUid` + `date` + `status`. |
| Review aggregation | Cloud Function updates `drivers.avgRating` and `drivers.totalRatings` on new review (denormalization). |
| Reputation recalc | Cloud Function triggered by booking completion or review. Updates `drivers.reputationScore` and `drivers.xpLevel`. |

---

## F. Firestore Security Strategy

### Principles

1. **Default deny** — no access unless explicitly granted
2. **Role-based** — rules check `request.auth.token.role` or user document role
3. **Ownership-based** — users can only modify their own data
4. **Validation** — rules validate data types and required fields on write

### Security Rules Outline

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // ── Helper Functions ──
    function isAuthenticated() {
      return request.auth != null;
    }
    function isOwner(uid) {
      return request.auth.uid == uid;
    }
    function getUserRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    function isAdmin() {
      return getUserRole() == 'admin';
    }
    function isDriver() {
      return getUserRole() == 'driver';
    }
    function isCustomer() {
      return getUserRole() == 'customer';
    }

    // ── Users ──
    match /users/{userId} {
      allow read: if isAuthenticated();
      allow create: if isOwner(userId);
      allow update: if isOwner(userId) || isAdmin();
      allow delete: if isAdmin();
    }

    // ── Drivers ──
    match /drivers/{driverId} {
      allow read: if isAuthenticated();
      allow create: if isOwner(driverId) && isDriver();
      allow update: if isOwner(driverId) && isDriver();
      // Reputation fields updated only by Cloud Functions (admin SDK bypasses rules)
    }

    // ── Customers ──
    match /customers/{customerId} {
      allow read: if isAuthenticated();
      allow create: if isOwner(customerId) && isCustomer();
      allow update: if isOwner(customerId) && isCustomer();
    }

    // ── Availability Slots ──
    match /availabilitySlots/{slotId} {
      allow read: if isAuthenticated();
      allow create: if isDriver() && request.resource.data.driverUid == request.auth.uid;
      allow update: if isDriver() && resource.data.driverUid == request.auth.uid;
      allow delete: if isDriver() && resource.data.driverUid == request.auth.uid;
    }

    // ── Bookings ──
    match /bookings/{bookingId} {
      allow read: if isAuthenticated() && (
        resource.data.customerUid == request.auth.uid ||
        resource.data.driverUid == request.auth.uid ||
        isAdmin()
      );
      allow create: if isCustomer() && request.resource.data.customerUid == request.auth.uid;
      allow update: if (
        // Customer can cancel their own booking
        (resource.data.customerUid == request.auth.uid && isCustomer()) ||
        // Driver can accept/reject/update their assigned booking
        (resource.data.driverUid == request.auth.uid && isDriver()) ||
        isAdmin()
      );
    }

    // ── Reviews ──
    match /reviews/{reviewId} {
      allow read: if isAuthenticated();
      allow create: if isAuthenticated() && request.resource.data.reviewerUid == request.auth.uid;
      allow update: if isAdmin(); // moderation only
      // Users cannot edit their own reviews after submission (integrity)
    }

    // ── Verifications ──
    match /verifications/{driverId} {
      allow read: if isOwner(driverId) || isAdmin();
      allow create: if isOwner(driverId) && isDriver();
      allow update: if isOwner(driverId) || isAdmin();
    }

    // ── Notifications ──
    match /notifications/{notifId} {
      allow read: if resource.data.recipientUid == request.auth.uid;
      allow update: if resource.data.recipientUid == request.auth.uid;
      // Only Cloud Functions create notifications
    }
  }
}
```

> [!WARNING]
> The `getUserRole()` helper reads a Firestore document on every rule evaluation. For production, consider using Firebase Auth **custom claims** set via Cloud Functions to avoid extra reads. This is a Phase 2 optimization.

---

## G. Booking & Availability Architecture

### Booking State Machine

```mermaid
stateDiagram-v2
    [*] --> requested: Customer sends request

    requested --> accepted: Driver accepts
    requested --> rejected: Driver rejects
    requested --> cancelled_by_customer: Customer cancels
    requested --> expired: No response (timeout)

    accepted --> in_progress: Booking day starts
    accepted --> cancelled_by_customer: Customer cancels
    accepted --> cancelled_by_driver: Driver cancels

    in_progress --> completed: Trip ends

    rejected --> [*]
    cancelled_by_customer --> [*]
    cancelled_by_driver --> [*]
    expired --> [*]
    completed --> [*]
```

### Valid State Transitions

| From | To | Triggered By |
|---|---|---|
| `requested` | `accepted` | Driver |
| `requested` | `rejected` | Driver |
| `requested` | `cancelled_by_customer` | Customer |
| `requested` | `expired` | Cloud Function (timeout) |
| `accepted` | `in_progress` | Customer or Driver (manual) |
| `accepted` | `cancelled_by_customer` | Customer |
| `accepted` | `cancelled_by_driver` | Driver |
| `in_progress` | `completed` | Customer or Driver |

### Invalid Transitions (Must Be Blocked)

- `rejected` → any state
- `completed` → any state
- `expired` → any state
- `cancelled_*` → any state
- `in_progress` → `requested`
- Any backward transition

### Transition Enforcement

```typescript
const VALID_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['accepted', 'rejected', 'cancelled_by_customer', 'expired'],
  accepted: ['in_progress', 'cancelled_by_customer', 'cancelled_by_driver'],
  in_progress: ['completed'],
  completed: [],
  rejected: [],
  cancelled_by_customer: [],
  cancelled_by_driver: [],
  expired: [],
};

function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
```

### Availability & Conflict Prevention

**On booking request creation:**
1. Query `availabilitySlots` for the driver on the requested date/time
2. If no matching `available` slot → request fails (driver not available)
3. Slot remains `available` (not yet booked — just requested)

**On booking acceptance:**
1. Cloud Function checks for conflicting confirmed bookings for same driver + time
2. If conflict exists → acceptance fails
3. If no conflict → booking status = `accepted`, matching availability slot status = `booked`

**On booking cancellation (after acceptance):**
1. Linked availability slot status reverts to `available`
2. Cancellation recorded in booking history

**Double-booking prevention:**
- Cloud Function uses a Firestore **transaction** when accepting bookings
- Transaction reads existing bookings for same driver + overlapping time
- If conflict found → transaction aborts

### Request Expiry

- Cloud Function runs on a schedule (or on request creation with a delayed trigger)
- If booking remains in `requested` state for > 24 hours (configurable) → auto-expire
- Driver notified of expiry
- Customer notified and prompted to find another driver

---

## H. AI Recommendation Architecture

### Phase 1: Weighted Scoring (MVP)

A Cloud Function computes a recommendation score for each eligible driver based on the customer's booking requirements.

```typescript
interface RecommendationInput {
  customerCity: string;
  customerLocation: GeoPoint;
  requestedDate: string;
  requestedStartTime: string;
  estimatedDuration: number;
  tripType: string;
  maxRate: number | null;
}

interface DriverScore {
  driverUid: string;
  score: number;       // 0–100
  reasons: string[];   // explainability
}
```

### Scoring Algorithm

| Factor | Weight | Calculation |
|---|---|---|
| **Availability match** | 25% | Binary: 100 if available for requested slot, 0 otherwise (eliminates unavailable drivers) |
| **Proximity** | 20% | Inverse distance from customer location (closer = higher score) |
| **Rating** | 20% | Normalized avgRating (0–5 → 0–100) |
| **Experience** | 10% | Normalized experience years (capped at 10 years) |
| **Reputation** | 10% | Direct reputationScore (already 0–100) |
| **Verification** | 10% | 100 if verified, 50 if pending, 0 if unverified |
| **Rate fit** | 5% | Inverse distance from customer's max budget (if specified) |

### New Driver Fairness

- New drivers (< 3 completed bookings) get a **boost factor** of +15 points
- Shown with a "New Driver" badge in results
- Prevents zero-booking drivers from being perpetually invisible
- Boost decreases as bookings increase (3 bookings = no boost)

### Recommendation Flow

```mermaid
sequenceDiagram
    actor Customer
    participant App as React Native App
    participant CF as Cloud Function
    participant FS as Firestore

    Customer->>App: Open Discovery / Request AI Match
    App->>CF: POST /recommend {requirements}
    CF->>FS: Query available drivers (city, date, status)
    FS-->>CF: Driver list
    CF->>CF: Score each driver (weighted algorithm)
    CF->>CF: Sort by score descending
    CF-->>App: Top N recommended drivers + reasons
    App-->>Customer: Display recommendations with explanations
```

### Phase 2 (Future): ML-Based Matching

- Once sufficient booking history exists (1000+ completed bookings)
- Train a simple recommendation model on: booking features → customer satisfaction (rating)
- Deploy via Cloud Functions or Vertex AI Prediction
- Architecture supports swapping scoring engine without changing API contract

---

## I. Review Summarization Architecture

### Approach

Use **Gemini API** (Google's LLM) called from a Cloud Function. Gemini provides a generous free tier and integrates naturally with the Google Cloud / Firebase ecosystem.

### Trigger

Cloud Function triggered when:
1. A new review is written for a driver, AND
2. The driver has ≥ 5 total reviews, AND
3. It has been > 7 days since the last summary generation (to avoid excessive API calls)

### Implementation

```typescript
// Cloud Function: generateReviewSummary
async function generateReviewSummary(driverUid: string) {
  // 1. Fetch last 20 reviews for driver
  const reviews = await getReviews(driverUid, limit: 20);
  
  // 2. Build prompt
  const reviewTexts = reviews.map(r => `Rating: ${r.rating}/5 - "${r.comment}"`).join('\n');
  const prompt = `
    Below are customer reviews for a freelance driver. 
    Summarize the common themes in 2-3 sentences. 
    Focus on frequently mentioned positives and any recurring concerns.
    Be factual and neutral.
    
    Reviews:
    ${reviewTexts}
  `;
  
  // 3. Call Gemini API
  const summary = await callGeminiAPI(prompt);
  
  // 4. Update driver document
  await updateDriverDoc(driverUid, {
    reviewSummary: summary,
    reviewSummaryUpdatedAt: Timestamp.now(),
  });
}
```

### Output Example

> "Customers frequently mention this driver is punctual, polite, and drives carefully. Several reviewers appreciate the driver's knowledge of city routes. A few reviews note the driver could improve on communication about delays."

### Cost Control

- Gemini API free tier: 15 requests/minute, sufficient for this use case
- Summary cached in driver document (no repeated API calls for reads)
- Maximum 1 summary generation per driver per 7 days
- Only drivers with 5+ reviews get summaries

---

## J. Reputation/XP Architecture

### Reputation Score (0–100)

Computed by a Cloud Function whenever a relevant event occurs.

```typescript
function calculateReputationScore(driver: DriverDocument): number {
  const weights = {
    avgRating: 0.30,          // 30%
    completionRate: 0.25,      // 25%
    cancellationPenalty: 0.15, // 15%
    experience: 0.10,          // 10%
    verification: 0.10,        // 10%
    totalBookings: 0.10,       // 10%
  };

  const ratingScore = (driver.avgRating / 5) * 100;
  
  const completedTotal = driver.completedBookings + driver.cancelledBookings;
  const completionRate = completedTotal > 0 
    ? (driver.completedBookings / completedTotal) * 100 
    : 50; // neutral for new drivers
  
  const cancellationPenalty = 100 - (driver.cancellationRate * 100);
  
  const experienceScore = Math.min(driver.experienceYears / 10, 1) * 100;
  
  const verificationScore = driver.verificationStatus === 'verified' ? 100 
    : driver.verificationStatus === 'pending' ? 50 : 0;
  
  const bookingScore = Math.min(driver.completedBookings / 50, 1) * 100;

  return Math.round(
    ratingScore * weights.avgRating +
    completionRate * weights.completionRate +
    cancellationPenalty * weights.cancellationPenalty +
    experienceScore * weights.experience +
    verificationScore * weights.verification +
    bookingScore * weights.totalBookings
  );
}
```

### XP System (Gamification Layer)

| Level | XP Range | Label | Badge |
|---|---|---|---|
| 0 | 0 – 49 | New Driver | 🆕 |
| 1 | 50 – 199 | Beginner | 🟢 |
| 2 | 200 – 499 | Verified Pro | ✅ |
| 3 | 500 – 999 | Experienced | ⭐ |
| 4 | 1000 – 2499 | Expert | 🌟 |
| 5 | 2500+ | Elite | 👑 |

### XP Earning Events

| Event | XP Earned |
|---|---|
| Complete first profile | +20 |
| Upload profile photo | +10 |
| Get verified | +50 |
| Complete booking | +15 |
| Receive 5-star rating | +10 |
| Receive 4-star rating | +5 |
| 10 consecutive bookings without cancellation | +30 (bonus) |
| Cancel accepted booking | -20 |

### New Driver Protection

- New drivers start with XP = 20 (after profile creation)
- Discovery algorithm includes a "New Driver" boost (Section H)
- UI shows "New Driver" badge — customers understand context
- Reputation score starts at 50 (neutral) not 0

---

## K. Screen/Navigation Map

### Navigation Structure

```mermaid
flowchart TD
    Root["Root Navigator"]
    Root --> AuthNav["Auth Stack Navigator"]
    Root --> CustomerNav["Customer Tab Navigator"]
    Root --> DriverNav["Driver Tab Navigator"]
    Root --> AdminNav["Admin Tab Navigator"]

    subgraph Auth["Auth Stack"]
        Welcome["Welcome Screen"]
        Login["Login Screen"]
        Register["Register Screen"]
        RoleSelect["Role Selection"]
        ForgotPW["Forgot Password"]
    end
    AuthNav --> Auth

    subgraph CustomerTabs["Customer Tabs"]
        CHome["Home / Discovery"]
        CBookings["My Bookings"]
        CNotif["Notifications"]
        CProfile["Profile"]
    end
    CustomerNav --> CustomerTabs

    subgraph CustomerStacks["Customer Stack Screens"]
        DriverDetail["Driver Detail"]
        DriverReviews["Driver Reviews"]
        CreateBooking["Create Booking"]
        BookingDetail["Booking Detail"]
        WriteReview["Write Review"]
        EditProfile["Edit Profile"]
        MapPicker["Map Location Picker"]
    end
    CHome --> DriverDetail
    DriverDetail --> DriverReviews
    DriverDetail --> CreateBooking
    CreateBooking --> MapPicker
    CBookings --> BookingDetail
    BookingDetail --> WriteReview
    CProfile --> EditProfile

    subgraph DriverTabs["Driver Tabs"]
        DDashboard["Dashboard"]
        DAvailability["Availability"]
        DBookings["Bookings"]
        DProfile["Driver Profile"]
    end
    DriverNav --> DriverTabs

    subgraph DriverStacks["Driver Stack Screens"]
        DBookingDetail["Booking Request Detail"]
        DEditProfile["Edit Driver Profile"]
        DSetRates["Set Rates"]
        DNotif["Notifications"]
        DVerification["Verification"]
        DReputation["Reputation / XP"]
    end
    DDashboard --> DBookingDetail
    DDashboard --> DNotif
    DProfile --> DEditProfile
    DProfile --> DSetRates
    DProfile --> DVerification
    DProfile --> DReputation
```

### Complete Screen List

#### Auth (5 screens)
| # | Screen | Purpose |
|---|---|---|
| 1 | Welcome | App intro, login/register CTAs |
| 2 | Login | Email/password + Google sign-in |
| 3 | Register | Name, email, password, phone |
| 4 | Role Selection | Choose Customer or Driver role |
| 5 | Forgot Password | Password reset via email |

#### Customer (10 screens)
| # | Screen | Purpose |
|---|---|---|
| 6 | Home / Discovery | Driver cards, search bar, filters, AI recommendations |
| 7 | Driver Detail | Full driver profile, ratings, availability, AI review summary |
| 8 | Driver Reviews | Paginated review list |
| 9 | Create Booking | Date, time, duration, location picker, trip type, notes |
| 10 | Map Location Picker | Google Maps with pin for pickup/dropoff |
| 11 | Booking Detail | Status, timeline, driver info, cancel option, review option |
| 12 | My Bookings | Tabs: Active / Past / Cancelled |
| 13 | Write Review | Star rating + text comment |
| 14 | Notifications | Notification feed |
| 15 | Customer Profile | View/edit personal info |

#### Driver (11 screens)
| # | Screen | Purpose |
|---|---|---|
| 16 | Dashboard | Active bookings, incoming requests, stats summary |
| 17 | Booking Request Detail | View request, customer info, accept/reject buttons |
| 18 | My Bookings (Driver) | Tabs: Active / Upcoming / Past |
| 19 | Availability Manager | Calendar view, add/edit/remove slots |
| 20 | Edit Driver Profile | Bio, experience, vehicle types, languages, photo |
| 21 | Set Rates | Hourly rate, outstation rate, night multiplier |
| 22 | Verification | Upload documents, view status |
| 23 | Reputation & XP | Score breakdown, XP progress, level badge |
| 24 | Notifications | Notification feed |
| 25 | Driver Profile (View) | How the driver's profile appears to customers |
| 26 | Rate Customer | Optional: rate the customer after booking |

#### Admin (5 screens — MVP)
| # | Screen | Purpose |
|---|---|---|
| 27 | Admin Dashboard | Stats, quick actions |
| 28 | Verification Queue | Pending driver verifications |
| 29 | Verification Review | View documents, approve/reject |
| 30 | User Management | Search users, view details, suspend |
| 31 | Reported Content | Flagged reviews, reported users |

**Total: 31 screens**

---

## L. Project Folder Structure

```
spare-driver/
├── .github/                        # GitHub configuration
│   └── workflows/                  # CI/CD (future)
├── android/                        # Android native project
├── ios/                            # iOS native project (generated, not primary)
├── src/
│   ├── app/                        # App entry, providers, root navigator
│   │   ├── App.tsx
│   │   ├── RootNavigator.tsx
│   │   └── providers/
│   │       ├── AuthProvider.tsx
│   │       └── NotificationProvider.tsx
│   ├── components/                 # Shared/reusable UI components
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── StarRating.tsx
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── ErrorBoundary.tsx
│   │   └── layout/
│   │       ├── ScreenWrapper.tsx
│   │       └── Header.tsx
│   ├── features/                   # Feature modules
│   │   ├── auth/
│   │   │   ├── screens/
│   │   │   │   ├── WelcomeScreen.tsx
│   │   │   │   ├── LoginScreen.tsx
│   │   │   │   ├── RegisterScreen.tsx
│   │   │   │   ├── RoleSelectionScreen.tsx
│   │   │   │   └── ForgotPasswordScreen.tsx
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   │   └── useAuth.ts
│   │   │   └── navigation/
│   │   │       └── AuthNavigator.tsx
│   │   ├── customer/
│   │   │   ├── screens/
│   │   │   │   ├── HomeScreen.tsx
│   │   │   │   ├── DriverDetailScreen.tsx
│   │   │   │   ├── DriverReviewsScreen.tsx
│   │   │   │   ├── CustomerProfileScreen.tsx
│   │   │   │   └── EditProfileScreen.tsx
│   │   │   ├── components/
│   │   │   │   ├── DriverCard.tsx
│   │   │   │   ├── FilterBar.tsx
│   │   │   │   ├── RecommendationBanner.tsx
│   │   │   │   └── ReviewSummaryCard.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useDriverDiscovery.ts
│   │   │   │   └── useRecommendations.ts
│   │   │   └── navigation/
│   │   │       └── CustomerNavigator.tsx
│   │   ├── driver/
│   │   │   ├── screens/
│   │   │   │   ├── DashboardScreen.tsx
│   │   │   │   ├── AvailabilityScreen.tsx
│   │   │   │   ├── DriverProfileScreen.tsx
│   │   │   │   ├── EditDriverProfileScreen.tsx
│   │   │   │   ├── SetRatesScreen.tsx
│   │   │   │   ├── VerificationScreen.tsx
│   │   │   │   └── ReputationScreen.tsx
│   │   │   ├── components/
│   │   │   │   ├── AvailabilityCalendar.tsx
│   │   │   │   ├── BookingRequestCard.tsx
│   │   │   │   ├── XPProgressBar.tsx
│   │   │   │   └── StatsCard.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAvailability.ts
│   │   │   │   └── useDriverProfile.ts
│   │   │   └── navigation/
│   │   │       └── DriverNavigator.tsx
│   │   ├── bookings/
│   │   │   ├── screens/
│   │   │   │   ├── CreateBookingScreen.tsx
│   │   │   │   ├── BookingDetailScreen.tsx
│   │   │   │   ├── BookingListScreen.tsx
│   │   │   │   └── BookingRequestDetailScreen.tsx
│   │   │   ├── components/
│   │   │   │   ├── BookingCard.tsx
│   │   │   │   ├── BookingStatusBadge.tsx
│   │   │   │   ├── BookingTimeline.tsx
│   │   │   │   └── MapLocationPicker.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useBookings.ts
│   │   │   │   └── useBookingActions.ts
│   │   │   └── navigation/
│   │   │       └── BookingsNavigator.tsx
│   │   ├── reviews/
│   │   │   ├── screens/
│   │   │   │   └── WriteReviewScreen.tsx
│   │   │   ├── components/
│   │   │   │   ├── ReviewCard.tsx
│   │   │   │   └── ReviewList.tsx
│   │   │   └── hooks/
│   │   │       └── useReviews.ts
│   │   ├── notifications/
│   │   │   ├── screens/
│   │   │   │   └── NotificationsScreen.tsx
│   │   │   ├── components/
│   │   │   │   └── NotificationItem.tsx
│   │   │   └── hooks/
│   │   │       └── useNotifications.ts
│   │   └── admin/
│   │       ├── screens/
│   │       │   ├── AdminDashboardScreen.tsx
│   │       │   ├── VerificationQueueScreen.tsx
│   │       │   ├── VerificationReviewScreen.tsx
│   │       │   ├── UserManagementScreen.tsx
│   │       │   └── ReportedContentScreen.tsx
│   │       └── navigation/
│   │           └── AdminNavigator.tsx
│   ├── services/                   # External service integrations
│   │   ├── firebase/
│   │   │   ├── config.ts           # Firebase initialization
│   │   │   ├── auth.ts             # Auth functions
│   │   │   ├── firestore.ts        # Firestore helpers
│   │   │   ├── storage.ts          # Storage upload/download
│   │   │   └── messaging.ts        # FCM setup
│   │   ├── maps/
│   │   │   ├── geocoding.ts
│   │   │   └── distance.ts
│   │   └── ai/
│   │       └── recommendations.ts  # API call to Cloud Function
│   ├── hooks/                      # Shared custom hooks
│   │   ├── useCurrentUser.ts
│   │   └── useNetworkStatus.ts
│   ├── utils/                      # Pure utility functions
│   │   ├── validation.ts
│   │   ├── formatting.ts
│   │   ├── dateUtils.ts
│   │   └── bookingStateMachine.ts
│   ├── types/                      # TypeScript type definitions
│   │   ├── user.ts
│   │   ├── driver.ts
│   │   ├── customer.ts
│   │   ├── booking.ts
│   │   ├── review.ts
│   │   ├── availability.ts
│   │   ├── notification.ts
│   │   └── navigation.ts
│   ├── constants/                  # App constants
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   ├── spacing.ts
│   │   ├── bookingStatuses.ts
│   │   └── xpLevels.ts
│   ├── config/                     # Configuration
│   │   ├── firebase.config.ts
│   │   └── maps.config.ts
│   └── theme/                      # Theming
│       └── index.ts
├── functions/                      # Firebase Cloud Functions
│   ├── src/
│   │   ├── index.ts                # Function exports
│   │   ├── booking/
│   │   │   ├── onBookingCreated.ts
│   │   │   ├── onBookingUpdated.ts
│   │   │   └── expireStaleBookings.ts
│   │   ├── reputation/
│   │   │   └── recalculateReputation.ts
│   │   ├── ai/
│   │   │   ├── recommendDrivers.ts
│   │   │   └── summarizeReviews.ts
│   │   ├── notifications/
│   │   │   └── sendNotification.ts
│   │   └── admin/
│   │       └── setCustomClaims.ts
│   ├── package.json
│   └── tsconfig.json
├── __tests__/                      # Test files
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/                           # Documentation
│   ├── srs/
│   ├── diagrams/
│   ├── database/
│   └── api/
├── .eslintrc.js
├── .prettierrc
├── tsconfig.json
├── package.json
├── app.json
├── babel.config.js
├── metro.config.js
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
└── README.md
```

---

## M. Development Roadmap

### Sprint Structure

Each phase is approximately **2 weeks (1 sprint)**. Total estimated timeline: **14–16 weeks**.

### Phase 1: Foundation (Weeks 1–2)

| Task | Priority | Description |
|---|---|---|
| Project initialization | P0 | React Native CLI + TypeScript setup |
| Firebase project setup | P0 | Create Firebase project, configure Android app |
| Project structure | P0 | Create folder structure per Section L |
| Firebase Auth integration | P0 | Email/password + Google Sign-In |
| User registration flow | P0 | Register → role selection → profile creation |
| Login flow | P0 | Login → route to correct role navigator |
| Auth state persistence | P0 | Auto-login, loading states |
| Base UI components | P1 | Button, Input, Card, Avatar, ScreenWrapper |
| Theme/constants setup | P1 | Colors, typography, spacing |
| Navigation skeleton | P0 | Auth, Customer, Driver navigators (placeholder screens) |

**Deliverable:** User can register, select role, login, and see their role-specific home screen.

### Phase 2: Profiles & Discovery (Weeks 3–4)

| Task | Priority | Description |
|---|---|---|
| Customer profile CRUD | P0 | Create/read/update customer document |
| Driver profile CRUD | P0 | Create/read/update driver document |
| Profile photo upload | P1 | Firebase Storage integration |
| Driver listing screen | P0 | Paginated list of drivers with cards |
| Driver detail screen | P0 | Full driver profile view |
| Basic search | P1 | Search drivers by name |
| Availability management | P0 | Driver sets date/time availability slots |
| Rate management | P0 | Driver sets hourly/outstation/night rates |
| Firestore security rules v1 | P0 | Role + ownership based rules |

**Deliverable:** Drivers can create profiles and set availability/rates. Customers can browse and view driver profiles.

### Phase 3: Booking System (Weeks 5–7)

| Task | Priority | Description |
|---|---|---|
| Booking request creation | P0 | Customer sends request with details |
| Map location picker | P0 | Google Maps picker for pickup location |
| Booking state machine | P0 | Implement valid transitions |
| Driver accept/reject | P0 | Driver responds to requests |
| Conflict prevention | P0 | Transaction-based availability check on accept |
| Booking detail screen | P0 | Status timeline, info, actions |
| Booking list (customer) | P0 | Active / Past / Cancelled tabs |
| Booking list (driver) | P0 | Active / Upcoming / Past tabs |
| Booking cancellation | P1 | Customer/driver cancel with reason |
| Booking expiry | P1 | Cloud Function to expire stale requests |
| Firestore security rules v2 | P0 | Booking-specific access rules |

**Deliverable:** Complete booking lifecycle from request to completion. Conflict prevention works.

### Phase 4: Ratings, Reviews & Reputation (Weeks 8–9)

| Task | Priority | Description |
|---|---|---|
| Write review screen | P0 | Star rating + text comment |
| Review list on driver profile | P0 | Paginated reviews |
| Rating aggregation | P0 | Cloud Function updates avgRating on driver doc |
| Reputation score calculation | P0 | Cloud Function with weighted formula |
| XP system | P1 | XP points, levels, badges |
| Reputation/XP screen | P1 | Score breakdown for driver |
| Review moderation flags | P2 | Flag inappropriate reviews |
| Driver rates customer | P2 | Optional mutual rating |

**Deliverable:** Customers can rate/review drivers. Reputation scores and XP update automatically.

### Phase 5: Verification & Admin (Weeks 10–11)

| Task | Priority | Description |
|---|---|---|
| Verification document upload | P0 | Driver uploads license/ID to Storage |
| Verification status display | P0 | Badge on driver profile |
| Admin verification queue | P0 | List pending verifications |
| Admin verification review | P0 | View documents, approve/reject |
| Admin user management | P1 | View/suspend users |
| Admin dashboard | P2 | Basic platform stats |
| Storage security rules | P0 | Private verification documents |

**Deliverable:** Drivers can submit verification. Admins can review and approve/reject. Verified badge shows on profiles.

### Phase 6: AI Features (Weeks 12–13)

| Task | Priority | Description |
|---|---|---|
| Recommendation Cloud Function | P0 | Weighted scoring algorithm |
| Recommendation API endpoint | P0 | Callable function from app |
| Recommendation UI | P0 | "Recommended for you" section on discovery |
| Recommendation explainability | P1 | Show why a driver is recommended |
| Review summarization Cloud Function | P1 | Gemini API integration |
| Review summary display | P1 | Summary card on driver detail |
| Filters & sorting | P1 | Filter by experience, rating, rate, verification |

**Deliverable:** AI recommendations show on discovery screen. Drivers with 5+ reviews get AI-generated summaries.

### Phase 7: Polish & Notifications (Weeks 14–16)

| Task | Priority | Description |
|---|---|---|
| FCM setup | P0 | Firebase Cloud Messaging for Android |
| Push notifications | P0 | Booking request, acceptance, rejection, reminders |
| In-app notification feed | P1 | Notification list screen |
| Maps improvements | P1 | Distance display, driver location context |
| Error handling | P0 | Network failure handling, retry logic |
| Loading states | P1 | Skeleton loaders, pull-to-refresh |
| Edge case handling | P0 | All edge cases from Section O |
| Performance optimization | P1 | Query optimization, image caching |
| UI polish | P1 | Consistent styling, animations |
| Final testing | P0 | Full test pass |
| Documentation | P0 | SRS, diagrams, user manual |

**Deliverable:** Complete, polished MVP with notifications, error handling, and documentation.

---

## N. Testing Strategy

### Testing Pyramid

| Level | What | How | Priority |
|---|---|---|---|
| **Unit** | Utility functions, state machine, scoring algorithm, validation | Jest | P0 |
| **Component** | UI components render correctly with props | React Native Testing Library | P1 |
| **Integration** | Firebase service functions, hooks with mocked Firestore | Jest + Firebase emulators | P1 |
| **E2E** | Critical user flows (register, book, review) | Detox or manual testing | P2 |
| **Security** | Firestore rules allow/deny correctly | Firebase Emulator + rules testing | P0 |
| **Manual** | Full app walkthrough on device | Android device/emulator | P0 |

### Critical Test Cases

| ID | Scenario | Expected Result |
|---|---|---|
| TC-01 | Customer registers with valid email/password | Account created, redirected to role selection |
| TC-02 | Customer registers with existing email | Error message shown |
| TC-03 | Driver creates profile with all required fields | Profile document created in Firestore |
| TC-04 | Driver sets availability for a date | Availability slot document created |
| TC-05 | Customer sends booking request to available driver | Booking created with status `requested` |
| TC-06 | Customer requests booking for unavailable time | Error: driver not available |
| TC-07 | Driver accepts booking request | Status → `accepted`, slot → `booked` |
| TC-08 | Two customers request same driver/time, first accepted | Second request detected as conflict |
| TC-09 | Driver rejects request | Status → `rejected`, slot remains available |
| TC-10 | Customer cancels requested booking | Status → `cancelled_by_customer` |
| TC-11 | Driver cancels accepted booking | Status → `cancelled_by_driver`, slot → `available`, reputation impact |
| TC-12 | Customer reviews driver after completion | Review created, avgRating updated |
| TC-13 | Customer tries to review before completion | Action blocked |
| TC-14 | Customer tries to modify another user's profile | Firestore rules deny write |
| TC-15 | Booking expires after 24h without response | Status → `expired` |
| TC-16 | AI recommendation returns ranked drivers | Available drivers sorted by score |
| TC-17 | Review summary generated for 5+ reviews | Summary text appears on profile |
| TC-18 | New driver appears in discovery results | Shown with "New Driver" badge and boost |

### Firebase Security Rules Testing

```typescript
// Example using @firebase/rules-unit-testing
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

// Customer cannot update driver's profile
await assertFails(
  customerDb.collection('drivers').doc('driver123').update({ avgRating: 5 })
);

// Driver can update own availability
await assertSucceeds(
  driverDb.collection('availabilitySlots').add({
    driverUid: 'driver123', date: '2026-10-15', ...
  })
);

// Customer can only read their own bookings
await assertFails(
  customerDb.collection('bookings').doc('other-booking').get()
);
```

---

## O. Risks & Edge Cases

### Technical Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Firestore cost from unoptimized queries | High | Pagination, denormalization, composite indexes |
| Google Maps API billing | Medium | API key restrictions, usage quotas, cache geocoding results |
| Gemini API rate limits | Low | Cache summaries, limit generation frequency |
| Cloud Functions cold start latency | Medium | Use v2 functions (faster cold starts), keep functions warm with scheduled pings |
| FCM notification delivery on Android (battery optimization) | Medium | Instruct users to disable battery optimization for the app |

### Edge Cases (All 20 Addressed)

| Edge Case | Handling |
|---|---|
| **Driver rejects request** | Booking → `rejected`. Customer notified. Slot stays `available`. |
| **Driver cancels after accepting** | Booking → `cancelled_by_driver`. Slot reverts to `available`. Cancellation rate increases. XP penalty. Customer notified. |
| **Customer cancels** | If `requested` → `cancelled_by_customer` (no penalty). If `accepted` → `cancelled_by_customer` (recorded in history). Slot reverts. |
| **Driver unavailable after request** | Driver can reject. If slot is deleted while request pending, system auto-handles via expiry. |
| **Two customers request same driver/time** | Both can create `requested` bookings. On accept, Firestore transaction checks conflicts. Second accept fails. Alternatively, first accept triggers notification to second customer. |
| **Overlapping bookings** | Transaction-based acceptance prevents overlaps. Slot locked atomically. |
| **Customer sends multiple requests** | Allowed (same as applying to multiple freelancers). Cannot send duplicate to same driver for same slot. |
| **No drivers available** | Empty state UI: "No drivers available for your requirements." Suggest broadening filters. |
| **Driver has no reviews** | Show "No reviews yet" with "New Driver" badge. Review summary not generated. |
| **New driver zero bookings** | Discovery boost (+15 points). "New Driver" badge. Reputation starts at 50 (neutral). |
| **Fake account** | Phone verification (future). Admin suspension capability. Report user feature. |
| **Failed verification** | Status → `rejected` with reason. Driver can resubmit. Shown as "Unverified" in profile. |
| **Availability changed while booking exists** | If booking is `accepted`, linked slots cannot be deleted (Firestore rules check). If `requested`, driver should reject first. |
| **Network failure during booking** | Optimistic UI with retry. Firestore offline persistence. Idempotent booking creation (check for existing request before creating). |
| **Duplicate booking request** | Check: does a `requested` or `accepted` booking already exist for this customer + driver + date/time? If yes, block. |
| **Review abuse** | One review per booking per party. Flag mechanism. Admin moderation queue. Rate limiting in rules. |
| **Fake rating** | Only booking participants can review. Only after `completed` status. One review per booking enforced in Cloud Function. |
| **Customer/driver blocks user** | Phase 2 feature. Architecture supports a `blockedUsers` subcollection. Blocked users filtered from discovery. |
| **Driver account suspended** | `isSuspended = true` on user doc. Filtered from discovery. Active bookings auto-cancelled with notification. |
| **Booking expires without response** | Scheduled Cloud Function checks for bookings in `requested` state > 24h old. Auto-transitions to `expired`. Both parties notified. |

### Synopsis Note Edge Case

From your [synopsis.txt](file:///d:/apex-devlabs/synopsis.txt):
> "If driver cancels at the end moment what help or how will we provide the driver to the customer at the end?"

**Proposed handling:**
1. Last-minute cancellation by driver → heavy XP penalty and reputation impact
2. Customer receives immediate push notification with: "Your driver cancelled. Here are other available drivers for your time slot."
3. System auto-runs AI recommendation for the same requirements
4. Customer shown a "Quick Rebook" flow with pre-filled details
5. Future scope: Emergency driver pool or priority matching for last-minute needs

---

## P. Decisions Required Before Implementation

> [!CAUTION]
> The following items are **ambiguous or policy-dependent**. They must be decided before or during development. Do NOT silently invent business rules for these.

### Business Decisions

| # | Decision | Options | My Recommendation |
|---|---|---|---|
| 1 | **What documents are required for driver verification?** | Driving license only? + ID proof? + Address proof? + Photo with license? | Start with: Driving license (mandatory) + one government ID (mandatory). Keep architecture flexible for more. |
| 2 | **Booking request expiry timeout** | 12h? 24h? 48h? Configurable by driver? | 24 hours (default). Store as a config constant, easy to change. |
| 3 | **Can a customer request a driver who is not explicitly "available" for that slot?** | Strict (only available slots) vs. flexible (driver gets request, decides) | Strict for MVP. Only show available drivers. |
| 4 | **Is the base rate binding or indicative?** | Binding (what you see is what you pay) vs. indicative (starting point, negotiate) | Indicative. Display as "Starting from ₹X/hr." Final price agreed in-chat or in-person. |
| 5 | **Can drivers set a minimum booking duration?** | e.g., minimum 2 hours | Not in MVP. Add later if needed. |
| 6 | **How is outstation pricing handled?** | Per-day rate? Per-km? Combination? | Per-day rate set by driver. Details agreed between parties. |
| 7 | **Is in-app chat needed between customer and driver?** | Real-time chat vs. phone call only | Phone call for MVP. Chat is future scope. Reduces complexity significantly. |
| 8 | **Can a customer book the same driver for multiple consecutive days?** | Single booking vs. separate bookings per day | Single booking with multi-day date range for MVP. |
| 9 | **Who marks the booking as "completed"?** | Customer? Driver? Both confirm? Auto after end time? | Either party can mark complete. If neither does within 24h of end time, auto-complete. |
| 10 | **What information does a driver see about the customer before accepting?** | Name + photo + rating only? Or also phone + full address? | Name, profile photo, customer rating, trip details (type, date, location area — not exact address). Phone shared only after acceptance. |

### Technical Decisions

| # | Decision | Options | My Recommendation |
|---|---|---|---|
| 11 | **React Native CLI or Expo?** | CLI (full native control) vs. Expo (easier setup) | React Native CLI. Needed for full control over native modules (Maps, FCM). Better learning experience for capstone. |
| 12 | **Firebase project: Blaze (pay-as-you-go) or Spark (free)?** | Spark has no Cloud Functions. Blaze needed for Functions + external API calls. | Blaze plan (required for Cloud Functions and Gemini API calls). Free tier is generous — costs will be negligible for a capstone. |
| 13 | **Gemini API model for review summarization** | Gemini 1.5 Flash (fast, cheap) vs. Gemini 1.5 Pro (better quality) | Gemini 1.5 Flash. Sufficient for summarization. Much lower latency and cost. |
| 14 | **How to handle driver location?** | Manual city selection vs. GPS-based location | Manual city selection for profile. GPS used only when customer opens discovery (for proximity calculation). Driver not tracked live. |
| 15 | **State management library** | Context API vs. Zustand vs. Redux | Context API + custom hooks. Simplest option that works for this scale. |
| 16 | **App Store deployment strategy** | Google Play Store internal testing → closed testing → production | Internal testing track first. Closed testing for feedback. Open production only after capstone submission if desired. Requires Google Play Developer account (one-time \$25 fee). |

---

## Q. Recommended First Implementation Milestone

### Milestone 0: "Hello, Spare Driver" (Week 1, Days 1–3)

**Goal:** Prove the toolchain works end-to-end.

1. Initialize React Native project with TypeScript via CLI
2. Create Firebase project and configure Android app
3. Install and configure: `@react-native-firebase/app`, `@react-native-firebase/auth`, `@react-native-firebase/firestore`
4. Create a single screen that:
   - Shows a "Spare Driver" title
   - Has a "Sign In with Google" button
   - On successful auth, writes a user document to Firestore
   - Displays the user's name from Firestore
5. Verify on Android emulator/device

**Why this first:** It validates the entire build pipeline (React Native → Android → Firebase Auth → Firestore) before writing any business logic. If this fails, nothing else matters.

### Milestone 1: "Two Users, Two Worlds" (Week 1, Days 4–7 + Week 2)

**Goal:** Role-based authentication and navigation.

1. Complete registration flow (email + Google)
2. Role selection screen
3. Separate navigation trees for Customer and Driver
4. Customer home screen (placeholder)
5. Driver dashboard (placeholder)
6. Profile creation for both roles
7. Firestore security rules for user documents

**Success criteria:** Two users can register — one as Customer, one as Driver — and see completely different app experiences.

---

## Appendix: Requirement Traceability Matrix (Template)

This template enables the traceability you specified in Section 25 of your requirements.

| Req ID | User Requirement | Functional Requirement | SRS Section | Use Case | Module | Screen(s) | Test Case(s) |
|---|---|---|---|---|---|---|---|
| UR-01 | Customer can find drivers | FR-01: System displays list of available drivers filtered by criteria | SRS §4.1 | UC-04: Discover Drivers | Driver Discovery | HomeScreen, DriverDetailScreen | TC-06, TC-08 |
| UR-02 | Customer can book a driver | FR-05: Customer creates booking request with date/time/location | SRS §4.2 | UC-07: Create Booking | Booking System | CreateBookingScreen | TC-05, TC-06 |
| UR-03 | Driver controls availability | FR-03: Driver creates/updates/deletes availability slots | SRS §4.3 | UC-03: Manage Availability | Availability | AvailabilityScreen | TC-04 |
| ... | ... | ... | ... | ... | ... | ... | ... |

> [!TIP]
> Maintain this matrix as a living document in `docs/traceability.md`. Update it as you implement each feature. This is exactly what your capstone evaluators will want to see.

---

*This plan is ready for review. No code changes will be made until you approve the direction.*
