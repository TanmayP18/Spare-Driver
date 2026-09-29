# Spare Driver — Additional Requirements Integration Plan

> **Base Document:** [spare-driver-implementation-plan.md](file:///C:/Users/TANMAY/.gemini/antigravity/brain/1d35d0b2-d77e-493f-9295-aa357809f2a9/spare-driver-implementation-plan.md)
> **Purpose:** Integrate real-world requirements from an experienced freelance driver into the existing approved architecture
> **Date:** September 2026
> **Rule:** NO payment logic in V1. Base plan is source of truth. This document amends it.

---

## 1. Requirements Extracted from New Input

### 1A. Payment Decision (Confirmed)

| ID | Requirement | Classification |
|---|---|---|
| NR-01 | No payment gateway in V1 | **CONFIRMED** |
| NR-02 | No advance payment, refunds, commissions in V1 | **CONFIRMED** |
| NR-03 | Booking flow must NOT depend on payment | **CONFIRMED** |
| NR-04 | Review eligibility must NOT depend on payment | **CONFIRMED** |
| NR-05 | Payment architecture kept as future-scope extensibility only | **FUTURE** |

> [!IMPORTANT]
> The existing base plan (Section G) already defines the booking flow without payment dependency. The state machine (`requested → accepted → in_progress → completed`) has **no payment states**. This is already correct. No changes needed to the base booking flow for payment removal — because payment was never added.

### 1B. Review & Rating Requirements

| ID | Requirement | V1/Future |
|---|---|---|
| NR-06 | Two-sided reviews: Customer → Driver AND Driver → Customer | **V1** |
| NR-07 | Reviews only after booking status = `completed` | **V1** |
| NR-08 | Cancelled bookings must NOT be review-eligible | **V1** |
| NR-09 | Backend must enforce review eligibility (not just frontend) | **V1** |
| NR-10 | Prevent: reviews on cancelled bookings, duplicates, self-reviews, non-participant reviews, pre-completion reviews | **V1** |
| NR-11 | Separate reporting mechanism (report user / booking / review) distinct from review system | **V1** |

### 1C. Cancellation Requirements

| ID | Requirement | V1/Future |
|---|---|---|
| NR-12 | Customer cancellation: count increases, rate recalculated, no review for that booking | **V1** |
| NR-13 | Driver cancellation: count increases, rate recalculated, reputation impact, customer notified | **V1** |
| NR-14 | Customer reliability info visible to driver before accepting | **V1** |
| NR-15 | Privacy: distinguish public/booking-specific/private customer info | **V1** |
| NR-16 | Customer cancellation offers two options: "Find another driver" or "Cancel entirely" | **V1** |
| NR-17 | Cancellation statistics for both parties (derived, not editable) | **V1** |
| NR-18 | Clear, non-misleading cancellation metrics — no ambiguous "X out of Y rejected" | **V1** |

### 1D. Replacement Driver Flow

| ID | Requirement | V1/Future |
|---|---|---|
| NR-19 | Full replacement-driver workflow on driver cancellation | **V1** |
| NR-20 | Preserve audit trail: original driver, cancellation, replacement booking | **V1** |
| NR-21 | Do NOT silently overwrite original driver assignment | **V1** |

### 1E. Identity Verification

| ID | Requirement | V1/Future |
|---|---|---|
| NR-22 | Aadhaar-based verification mentioned, but raw Aadhaar must NOT be stored | **V1 (architecture)** |
| NR-23 | Verification-ready architecture with provider abstraction | **V1** |
| NR-24 | Actual KYC provider integration deferred | **FUTURE** |

### 1F. Driver + Rental Vehicle

| ID | Requirement | V1/Future |
|---|---|---|
| NR-25 | Two service types: DRIVER_ONLY, DRIVER_WITH_RENTAL_VEHICLE | **FUTURE** |
| NR-26 | Rental vehicle data model and compliance | **FUTURE** |

### 1G. Business Model

| ID | Requirement | V1/Future |
|---|---|---|
| NR-27 | No platform fees, commissions, or premium charges in V1 | **CONFIRMED** |

---

## 2. Mapping Against Existing Architecture

### Module Impact Matrix

| Existing Module | Impact Level | Changes Required |
|---|---|---|
| **M1: Authentication** | ⬜ None | No changes |
| **M2: Profile Management** | 🟧 Moderate | Add customer reliability stats; add booking statistics to both profiles; refine privacy model |
| **M3: Role-Based Access** | ⬜ None | No changes |
| **M4: Driver Discovery** | 🟨 Minor | Display driver cancellation rate + completion rate on cards |
| **M5: Availability Management** | ⬜ None | No changes |
| **M6: Rate Management** | ⬜ None | No changes |
| **M7: Booking System** | 🟥 Major | Add replacement-driver workflow; customer cancellation sub-types; audit trail fields |
| **M8: Ratings & Reviews** | 🟥 Major | Backend enforcement of eligibility; bi-directional reviews elevated to P0; reporting mechanism |
| **M9: Reputation/XP Engine** | 🟧 Moderate | Integrate completion rate + cancellation metrics for both drivers AND customers; recent activity factor |
| **M10: Driver Verification** | 🟧 Moderate | KYC-ready architecture; provider abstraction; Aadhaar-safe design |
| **M11: AI Recommendation** | 🟨 Minor | Add completion rate + cancellation rate as scoring factors |
| **M12: Review Summarization** | ⬜ None | No changes |
| **M13: Notifications** | 🟨 Minor | Add replacement-driver notification type |
| **M14: Maps & Location** | ⬜ None | No changes |
| **M15: Admin Panel** | 🟨 Minor | Add report review queue alongside existing reported content |

### Summary

- **No changes:** 6 modules (Authentication, RBAC, Availability, Rates, Review Summarization, Maps)
- **Minor:** 4 modules (Discovery, Recommendation, Notifications, Admin)
- **Moderate:** 3 modules (Profiles, Reputation, Verification)
- **Major:** 2 modules (Booking System, Ratings & Reviews)

---

## 3. New Functional Requirements

| FR ID | Requirement | Module | Priority |
|---|---|---|---|
| FR-NEW-01 | System must enforce review eligibility on the backend: booking must be `completed`, reviewer must be a participant, no duplicate per booking per party | Reviews | P0 |
| FR-NEW-02 | Driver-to-customer reviews are a V1 feature (promoted from P2 to P0) | Reviews | P0 |
| FR-NEW-03 | Customer cancellation of accepted booking increments cancellation count and recalculates cancellation rate on customer document | Bookings + Profiles | P0 |
| FR-NEW-04 | Driver cancellation of accepted booking increments cancellation count, recalculates cancellation rate, triggers reputation recalculation | Bookings + Reputation | P0 |
| FR-NEW-05 | When a customer cancels, system offers two paths: "Find replacement driver" or "Cancel entirely" | Bookings | P0 |
| FR-NEW-06 | When a driver cancels accepted booking, system notifies customer and offers replacement driver discovery with pre-filled booking details | Bookings + Notifications | P0 |
| FR-NEW-07 | Replacement booking links to original booking via `originalBookingId` field; original booking links back via `replacementBookingId` | Bookings | P0 |
| FR-NEW-08 | Booking statistics (total, completed, cancelled, rates) are derived from booking records and stored as denormalized counters on driver/customer docs — not manually editable | Profiles + Reputation | P0 |
| FR-NEW-09 | Driver's booking request detail screen shows customer reliability summary (total bookings, completion rate, cancellation rate, avg rating from drivers) without exposing private info | Bookings | P0 |
| FR-NEW-10 | Users can report another user, a booking, or a review through a dedicated report mechanism separate from the review system | Admin + Trust | P1 |
| FR-NEW-11 | Verification architecture supports future KYC provider integration with `verificationProvider`, `verificationReference`, `verificationMethod` fields | Verification | P0 |
| FR-NEW-12 | Booking `tripType` field supports `'driver_only'` as explicit service type, with `'driver_with_vehicle'` reserved for future use | Bookings | P0 |

---

## 4. Updated Business Rules

The base plan has 17 business rules (Section 5). The following rules are **added or modified**:

### New Rules

| # | Rule |
|---|---|
| **BR-18** | A review can only be created if the associated booking has status = `completed`. This must be enforced by a Cloud Function, not solely by UI visibility. |
| **BR-19** | Each booking allows at most 1 review from the customer and 1 review from the driver. Duplicates must be rejected at the backend. |
| **BR-20** | Customer cancellation of a booking in `accepted` or `in_progress` state increments the customer's `cancelledBookings` counter and recalculates `cancellationRate`. The customer cannot review the driver for this booking. |
| **BR-21** | When a driver cancels an accepted booking, the original booking is preserved in the audit trail. If the customer chooses to find a replacement driver, a new booking document is created with `originalBookingId` pointing to the cancelled booking. The cancelled booking's `replacementBookingId` points to the new booking. |

### Modified Rules

| Original # | Change |
|---|---|
| **BR-14** (Reputation ≠ just bookings) | **Extended:** Reputation also considers `completionRate` and `recentActivity` as named factors. Customer reliability is also tracked (not just driver reputation). |
| **BR-15** (New driver fairness) | **Unchanged.** Confirmed compatible with new requirements. |

---

## 5. Updated Booking Lifecycle

### Updated State Machine

```mermaid
stateDiagram-v2
    [*] --> requested: Customer sends request

    requested --> accepted: Driver accepts
    requested --> rejected: Driver rejects
    requested --> cancelled_by_customer: Customer cancels request
    requested --> expired: No response (24h timeout)

    accepted --> in_progress: Booking day begins
    accepted --> cancelled_by_customer: Customer cancels (choose: replace or full cancel)
    accepted --> cancelled_by_driver: Driver cancels

    in_progress --> completed: Trip ends successfully

    completed --> [*]: Review-eligible

    rejected --> [*]
    expired --> [*]

    cancelled_by_customer --> [*]: NOT review-eligible
    cancelled_by_driver --> [*]: NOT review-eligible (replacement flow triggers)
```

### Key Changes from Base Plan

| Aspect | Base Plan | Updated |
|---|---|---|
| Review eligibility | Implied by completed status | **Explicitly enforced:** ONLY `completed` → review-eligible. All cancel/reject/expire states → NOT review-eligible. |
| Customer cancellation | Single terminal state | Now includes **cancellation sub-type** stored in booking: `cancel_type: 'full_cancel' \| 'replace_driver'` |
| Driver cancellation | Terminal state + notification | Terminal state + notification + **replacement driver flow trigger** |
| Audit trail | Not explicit | **Explicit:** `originalBookingId` and `replacementBookingId` fields link related bookings |

### Updated Valid Transitions

| From | To | Triggered By | Side Effects |
|---|---|---|---|
| `requested` | `accepted` | Driver | Slot → `booked`, conflict check via transaction |
| `requested` | `rejected` | Driver | Slot stays `available`, driver's `rejectedRequests` increments |
| `requested` | `cancelled_by_customer` | Customer | No reputation impact (request-stage cancel) |
| `requested` | `expired` | Cloud Function | Both parties notified |
| `accepted` | `in_progress` | Either party | — |
| `accepted` | `cancelled_by_customer` | Customer | Customer `cancelledBookings` ++, customer `cancellationRate` recalculated, slot reverts to `available` |
| `accepted` | `cancelled_by_driver` | Driver | Driver `cancelledBookings` ++, driver `cancellationRate` recalculated, reputation recalculated, XP penalty, slot reverts to `available`, replacement flow offered to customer |
| `in_progress` | `completed` | Either party | Both parties become review-eligible for this booking |

### Review Eligibility Gate (Cloud Function)

```typescript
async function validateReviewEligibility(
  bookingId: string,
  reviewerUid: string,
  reviewerRole: 'customer' | 'driver'
): Promise<{ eligible: boolean; reason?: string }> {
  const booking = await getBooking(bookingId);

  // 1. Booking must exist
  if (!booking) return { eligible: false, reason: 'Booking not found' };

  // 2. Booking must be completed
  if (booking.status !== 'completed')
    return { eligible: false, reason: 'Booking is not completed' };

  // 3. Reviewer must be a participant
  if (reviewerRole === 'customer' && booking.customerUid !== reviewerUid)
    return { eligible: false, reason: 'Not your booking' };
  if (reviewerRole === 'driver' && booking.driverUid !== reviewerUid)
    return { eligible: false, reason: 'Not your booking' };

  // 4. No duplicate review
  const existingReview = await getReviewByBookingAndReviewer(bookingId, reviewerUid);
  if (existingReview)
    return { eligible: false, reason: 'Review already submitted' };

  // 5. Reviewer cannot review themselves
  const revieweeUid = reviewerRole === 'customer' ? booking.driverUid : booking.customerUid;
  if (reviewerUid === revieweeUid)
    return { eligible: false, reason: 'Cannot review yourself' };

  return { eligible: true };
}
```

---

## 6. Updated Cancellation Workflow

### Customer Cancellation

```mermaid
flowchart TD
    A["Customer opens Booking Detail"] --> B["Taps 'Cancel Booking'"]
    B --> C{"Booking Status?"}
    
    C -->|requested| D["Cancel request (no penalty)"]
    D --> E["Booking → cancelled_by_customer"]
    
    C -->|accepted or in_progress| F{"Choose cancellation type"}
    F -->|"I want another driver"| G["Booking → cancelled_by_customer"]
    G --> H["cancel_type = 'replace_driver'"]
    H --> I["Customer cancellation stats updated"]
    I --> J["Discovery screen opens with pre-filled requirements"]
    J --> K["Customer selects new driver → new booking created"]
    K --> L["New booking.originalBookingId = cancelled booking ID"]
    L --> M["Cancelled booking.replacementBookingId = new booking ID"]
    
    F -->|"Cancel entire booking"| N["Booking → cancelled_by_customer"]
    N --> O["cancel_type = 'full_cancel'"]
    O --> P["Customer cancellation stats updated"]
    P --> Q["Booking ends"]
```

### Driver Cancellation

```mermaid
flowchart TD
    A["Driver opens Booking Detail"] --> B["Taps 'Cancel Booking'"]
    B --> C["Must provide cancellation reason"]
    C --> D["Booking → cancelled_by_driver"]
    D --> E["Driver cancellation stats updated"]
    E --> F["Reputation recalculated"]
    F --> G["XP penalty applied"]
    G --> H["Availability slot reverted to 'available'"]
    H --> I["Customer receives push notification"]
    I --> J["Notification includes 'Find Replacement Driver' action"]
    J --> K{"Customer choice"}
    K -->|Find replacement| L["Discovery screen with pre-filled requirements"]
    L --> M["New booking request → normal flow"]
    M --> N["Booking links established"]
    K -->|Dismiss| O["No replacement"]
```

### Cancellation Statistics Recalculation (Cloud Function)

```typescript
async function recalculateUserCancellationStats(
  uid: string, 
  role: 'customer' | 'driver'
): Promise<void> {
  const collection = role === 'driver' ? 'drivers' : 'customers';
  
  // Query all bookings where this user participated
  const bookings = await getBookingsForUser(uid, role);
  
  const totalBookings = bookings.length;
  const completedBookings = bookings.filter(b => b.status === 'completed').length;
  const cancelledBookings = bookings.filter(b => 
    (role === 'customer' && b.status === 'cancelled_by_customer' && 
     b.cancelledBy === 'customer' && 
     ['accepted', 'in_progress'].includes(b.statusHistory.find(
       h => h.status === 'cancelled_by_customer'
     )?.previousStatus)) ||
    (role === 'driver' && b.status === 'cancelled_by_driver')
  ).length;
  
  // Only count cancellations of ACCEPTED/IN_PROGRESS bookings
  // Cancelling a mere REQUEST is not penalized
  const confirmedBookings = completedBookings + cancelledBookings;
  const cancellationRate = confirmedBookings > 0 
    ? cancelledBookings / confirmedBookings 
    : 0;
  const completionRate = confirmedBookings > 0 
    ? completedBookings / confirmedBookings 
    : 1; // new user = 100% (benefit of doubt)

  await updateDocument(collection, uid, {
    totalBookings,
    completedBookings,
    cancelledBookings,
    cancellationRate: Math.round(cancellationRate * 100) / 100,
    completionRate: Math.round(completionRate * 100) / 100,
  });
}
```

---

## 7. Replacement Driver Workflow

### Data Model

```typescript
// New fields on BookingDocument (additions to base plan)
interface BookingDocument {
  // ... all existing fields from base plan ...

  // Cancellation detail (NEW)
  cancelType: 'full_cancel' | 'replace_driver' | null;

  // Replacement chain (NEW)
  originalBookingId: string | null;  // if this booking replaces a cancelled one
  replacementBookingId: string | null; // if this booking was replaced

  // Service type (NEW — for future extensibility)
  serviceType: 'driver_only' | 'driver_with_vehicle';
}
```

### Replacement Rules

1. A replacement booking is a **new, independent booking document**
2. It follows the normal booking lifecycle (`requested → accepted → ...`)
3. The original booking retains its `cancelled_by_*` status permanently
4. Links are **bidirectional**: original ↔ replacement via IDs
5. A replacement booking can itself be cancelled and replaced (chain)
6. Booking history UI shows the full chain for audit
7. Statistics count each booking independently — a replacement booking that completes counts as a completed booking; the cancelled original counts as a cancellation

### Audit Trail Example

```
Booking #A001:
  Customer: Tanmay
  Driver: Rajesh (original)
  Status: cancelled_by_driver
  CancelledAt: 2026-10-15 08:00
  CancellationReason: "Personal emergency"
  replacementBookingId: #A002

Booking #A002:
  Customer: Tanmay
  Driver: Suresh (replacement)
  Status: completed
  originalBookingId: #A001
  CompletedAt: 2026-10-15 18:00
```

---

## 8. Updated Review/Rating Rules

### Base Plan Status

The base plan (Module 8) already has:
- Customer → Driver reviews ✅
- Driver → Customer reviews (listed as P2) ⚠️ **Must upgrade to P0**
- Review moderation flags ✅
- One review per booking (implied) ⚠️ **Must explicitly enforce**

### Updated Review Rules (V1)

| Rule | Enforcement | Location |
|---|---|---|
| Review ONLY if `booking.status === 'completed'` | Cloud Function validates on review creation | Backend |
| Reviewer MUST be a participant (`customerUid` or `driverUid`) | Cloud Function validates | Backend |
| NO self-reviews | Cloud Function validates `reviewerUid !== revieweeUid` | Backend |
| NO duplicate reviews per booking per party | Cloud Function checks existing reviews | Backend |
| Reviews CANNOT be created for cancelled/rejected/expired bookings | Cloud Function validates booking status | Backend |
| Reviews CANNOT be edited after submission | Firestore rules: no user update on reviews | Security rules |
| Frontend ALSO hides review button for ineligible bookings | UI logic checks status + existing review | Frontend (defense-in-depth) |

### Reporting Mechanism (Separate from Reviews)

> [!IMPORTANT]
> The review system is for **service feedback**. The reporting system is for **trust/safety**. They must not be conflated.

#### New Collection: `reports`

```typescript
interface ReportDocument {
  reportId: string;
  reporterUid: string;
  reportType: 'user' | 'booking' | 'review';
  targetId: string;        // uid, bookingId, or reviewId
  targetType: 'customer' | 'driver' | 'booking' | 'review';
  reason: 'fraud' | 'harassment' | 'inappropriate_content' | 'fake_profile' 
        | 'dangerous_behaviour' | 'other';
  description: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  reviewedBy: string | null;
  reviewedAt: Timestamp | null;
  adminNotes: string | null;
  createdAt: Timestamp;
}
```

This enables:
- Customer reports a driver for dangerous behaviour → admin reviews
- Driver reports a customer for fraud → admin reviews
- Either party reports a review as fake → admin reviews
- Decouples safety reporting from service feedback

---

## 9. Customer Reliability Model

### Base Plan Status

The base plan's `CustomerDocument` has:
- `totalBookings` ✅
- `avgDriverRating` ✅ (rating BY drivers)
- Missing: `completedBookings`, `cancelledBookings`, `cancellationRate`, `completionRate`

### Updated Customer Document

```typescript
interface CustomerDocument {
  uid: string;
  displayName: string;
  profilePhotoUrl: string | null;
  phone: string;
  city: string;

  // Booking statistics (NEW — computed by Cloud Function)
  totalBookings: number;
  completedBookings: number;      // NEW
  cancelledBookings: number;      // NEW — only accepted/in_progress cancellations
  cancellationRate: number;       // NEW — 0.0 to 1.0
  completionRate: number;         // NEW — 0.0 to 1.0

  // Rating (computed by Cloud Function)
  avgDriverRating: number | null; // rating given BY drivers
  totalDriverRatings: number;     // NEW — count of ratings from drivers

  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Customer Information Visibility Model

| Information | Visible to Customer (self) | Visible to Driver (pre-accept) | Visible to Driver (post-accept) | Visible to Admin |
|---|---|---|---|---|
| Display name | ✅ | ✅ | ✅ | ✅ |
| Profile photo | ✅ | ✅ | ✅ | ✅ |
| City | ✅ | ✅ | ✅ | ✅ |
| Total bookings | ✅ | ✅ | ✅ | ✅ |
| Completed bookings | ✅ | ✅ | ✅ | ✅ |
| Completion rate | ✅ | ✅ | ✅ | ✅ |
| Cancellation rate | ✅ | ✅ | ✅ | ✅ |
| Avg rating from drivers | ✅ | ✅ | ✅ | ✅ |
| Phone number | ✅ | ❌ | ✅ | ✅ |
| Email | ✅ | ❌ | ❌ | ✅ |
| Exact pickup address | ✅ | ❌ (area only) | ✅ | ✅ |
| Booking history details | ✅ | ❌ | ❌ | ✅ |

> [!NOTE]
> The driver sees **summarized reliability statistics** before accepting, not individual booking details. Phone number is shared only after the booking is accepted, protecting customer privacy.

### What Driver Sees Before Accepting (Booking Request Card)

```
┌─────────────────────────────────────────┐
│  👤 Tanmay S.                           │
│  📍 Pune                                │
│  ⭐ 4.7 (12 ratings from drivers)       │
│  ✅ 45 bookings completed               │
│  📊 96% completion rate                  │
│                                          │
│  ── Trip Details ──                      │
│  📅 15 Oct 2026, 9:00 AM                │
│  ⏱️ ~6 hours                            │
│  🚗 Local trip                          │
│  📍 Kothrud area, Pune                  │
│  💬 "Need driver for family event"       │
│                                          │
│  [Accept]            [Reject]            │
└─────────────────────────────────────────┘
```

---

## 10. Updated Driver Reputation Model

### Base Plan Status

The base plan's reputation score function (Section J) already considers:
- `avgRating` (30%) ✅
- `completionRate` (25%) ✅
- `cancellationPenalty` (15%) ✅
- `experience` (10%) ✅
- `verification` (10%) ✅
- `totalBookings` (10%) ✅

This is **largely compatible** with the new requirements. Changes needed:

### Modifications

1. **Add `recentActivity` as a factor.** A driver who was active last week should score slightly higher than one inactive for 6 months.
2. **Add `rejectedRequests` tracking** — the count of booking requests a driver has rejected. Not a direct reputation penalty, but a data point.
3. **Ensure `completionRate` calculation counts only confirmed bookings** (not request-stage cancellations).

### Updated Driver Document Fields (Additions Only)

```typescript
interface DriverDocument {
  // ... all existing fields from base plan ...

  // New statistics (computed by Cloud Function)
  totalBookingsReceived: number;  // NEW — total requests received
  rejectedRequests: number;       // NEW — requests the driver rejected
  cancelledBookings: number;      // NEW — explicit field (was implied)
  completionRate: number;         // NEW — explicit field
  lastActiveAt: Timestamp;        // NEW — last booking interaction

  // Total ratings count (renamed for clarity)
  totalRatings: number;           // existing — reviews FROM customers
  totalCustomerRatings: number;   // NEW — reviews given TO customers
}
```

### Updated Reputation Score Function

```typescript
function calculateReputationScore(driver: DriverDocument): number {
  const weights = {
    avgRating: 0.25,            // 25% (was 30%, reduced to make room)
    completionRate: 0.25,        // 25% (unchanged)
    cancellationPenalty: 0.15,   // 15% (unchanged)
    experience: 0.10,            // 10% (unchanged)
    verification: 0.10,          // 10% (unchanged)
    totalBookings: 0.10,         // 10% (unchanged)
    recentActivity: 0.05,        // 5% (NEW)
  };

  // ... existing calculations unchanged ...

  // NEW: Recent activity score
  const daysSinceActive = daysBetween(driver.lastActiveAt, now());
  const activityScore = daysSinceActive <= 7 ? 100
    : daysSinceActive <= 30 ? 70
    : daysSinceActive <= 90 ? 40
    : 10;

  return Math.round(
    ratingScore * weights.avgRating +
    completionRate * weights.completionRate +
    cancellationPenalty * weights.cancellationPenalty +
    experienceScore * weights.experience +
    verificationScore * weights.verification +
    bookingScore * weights.totalBookings +
    activityScore * weights.recentActivity    // NEW
  );
}
```

### Cancellation Metric Clarification

The raw requirement mentioned: *"Out of 10 people, 5 rejected/cancelled this driver."*

**Analysis of the ambiguity:**

| Possible Interpretation | Technically Accurate Metric | Recommended Display |
|---|---|---|
| Customers cancelled bookings with this driver | Not meaningful — customer cancellations are the customer's action, not the driver's fault | Do NOT show this as a driver metric |
| This driver rejected customer requests | `rejectedRequests / totalBookingsReceived` | "Response rate: 85%" (positive framing) |
| This driver cancelled confirmed bookings | `cancelledBookings / (completedBookings + cancelledBookings)` | "Cancellation rate: 8%" or "Completion rate: 92%" |

**Recommended driver profile metrics (shown to customers):**

| Metric | Formula | Display Example |
|---|---|---|
| **Completion rate** | `completedBookings / (completedBookings + cancelledBookings)` | ✅ 92% completion rate |
| **Cancellation rate** | `cancelledBookings / (completedBookings + cancelledBookings)` | 📊 8% cancellation rate |
| **Total completed** | Direct count | 46 bookings completed |
| **Average rating** | Mean of all ratings | ⭐ 4.7 (52 reviews) |

> [!WARNING]
> **Do NOT display:** "X people rejected/cancelled this driver." This is misleading because it conflates driver rejections (driver's choice not to accept) with driver cancellations (driver backing out of a commitment). Only `cancellation rate` on confirmed bookings is a fair reliability metric.

---

## 11. Updated Firestore Schema

### Schema Delta (Changes Only)

#### `customers` collection — MODIFIED

| Field | Change | Type |
|---|---|---|
| `completedBookings` | **ADD** | `number` |
| `cancelledBookings` | **ADD** | `number` |
| `cancellationRate` | **ADD** | `number` (0.0–1.0) |
| `completionRate` | **ADD** | `number` (0.0–1.0) |
| `totalDriverRatings` | **ADD** | `number` |

#### `drivers` collection — MODIFIED

| Field | Change | Type |
|---|---|---|
| `totalBookingsReceived` | **ADD** | `number` |
| `rejectedRequests` | **ADD** | `number` |
| `cancelledBookings` | **ADD** | `number` |
| `completionRate` | **ADD** | `number` (0.0–1.0) |
| `lastActiveAt` | **ADD** | `Timestamp` |
| `totalCustomerRatings` | **ADD** | `number` |

#### `bookings` collection — MODIFIED

| Field | Change | Type |
|---|---|---|
| `cancelType` | **ADD** | `'full_cancel' \| 'replace_driver' \| null` |
| `originalBookingId` | **ADD** | `string \| null` |
| `replacementBookingId` | **ADD** | `string \| null` |
| `serviceType` | **ADD** | `'driver_only' \| 'driver_with_vehicle'` (default: `'driver_only'`) |

#### `verifications` collection — MODIFIED

| Field | Change | Type |
|---|---|---|
| `documents[].type` | **EXTEND** enum | Add `'aadhaar_reference'` to existing types |
| `verificationProvider` | **ADD** | `'manual' \| 'digilocker' \| 'kyc_provider' \| null` |
| `verificationReference` | **ADD** | `string \| null` (external provider reference, NOT raw Aadhaar) |
| `verificationMethod` | **ADD** | `'document_upload' \| 'kyc_api' \| null` |

#### `reports` collection — **NEW**

```typescript
interface ReportDocument {
  reportId: string;
  reporterUid: string;
  reportType: 'user' | 'booking' | 'review';
  targetId: string;
  targetType: 'customer' | 'driver' | 'booking' | 'review';
  reason: 'fraud' | 'harassment' | 'inappropriate_content' | 'fake_profile'
        | 'dangerous_behaviour' | 'other';
  description: string;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  reviewedBy: string | null;
  reviewedAt: Timestamp | null;
  adminNotes: string | null;
  createdAt: Timestamp;
}
```

#### New Firestore Indexes

| Collection | Fields | Purpose |
|---|---|---|
| `reports` | `status`, `createdAt` (desc) | Admin report queue |
| `reports` | `targetId`, `reportType` | Reports for specific entity |
| `reviews` | `bookingId`, `reviewerUid` | Duplicate review check |

### Collections Unchanged

- `users` — no changes needed
- `availabilitySlots` — no changes needed
- `notifications` — no structural changes (new notification types are just new `type` enum values)

---

## 12. Updated Security Requirements

### New Security Rules

#### Reviews — Strengthened

```javascript
match /reviews/{reviewId} {
  allow read: if isAuthenticated();
  
  // CREATE: Cloud Function handles validation (see Section 5)
  // Client-side create is blocked; reviews are created through
  // a callable Cloud Function that enforces all eligibility rules
  allow create: if false; // Enforced via Cloud Function (Admin SDK)
  
  allow update: if isAdmin(); // moderation only
  allow delete: if isAdmin(); // moderation only
}
```

> [!IMPORTANT]
> **Change from base plan:** The base plan allowed client-side review creation with `request.resource.data.reviewerUid == request.auth.uid`. This is insufficient because it doesn't validate booking status or prevent duplicates. Reviews must now be created through a **callable Cloud Function** that performs all 5 eligibility checks. The Cloud Function uses the Admin SDK (bypasses rules).

#### Reports — New

```javascript
match /reports/{reportId} {
  allow read: if isAdmin() || resource.data.reporterUid == request.auth.uid;
  allow create: if isAuthenticated() && request.resource.data.reporterUid == request.auth.uid;
  allow update: if isAdmin();
  allow delete: if isAdmin();
}
```

#### Customers — Updated

```javascript
match /customers/{customerId} {
  allow read: if isAuthenticated();
  // Customer can update their own profile, BUT computed fields
  // (totalBookings, completedBookings, cancelledBookings, cancellationRate,
  //  completionRate, avgDriverRating, totalDriverRatings) 
  // can ONLY be updated by Cloud Functions (Admin SDK).
  allow create: if isOwner(customerId) && isCustomer();
  allow update: if isOwner(customerId) && isCustomer()
    // Block writes to computed fields
    && !request.resource.data.diff(resource.data).affectedKeys()
        .hasAny(['totalBookings', 'completedBookings', 'cancelledBookings', 
                 'cancellationRate', 'completionRate', 'avgDriverRating', 
                 'totalDriverRatings']);
}
```

#### Drivers — Updated

```javascript
match /drivers/{driverId} {
  allow read: if isAuthenticated();
  allow create: if isOwner(driverId) && isDriver();
  allow update: if isOwner(driverId) && isDriver()
    // Block writes to computed/reputation fields
    && !request.resource.data.diff(resource.data).affectedKeys()
        .hasAny(['avgRating', 'totalRatings', 'completedBookings', 
                 'cancelledBookings', 'cancellationRate', 'completionRate',
                 'reputationScore', 'xpLevel', 'xpPoints', 
                 'totalBookingsReceived', 'rejectedRequests',
                 'reviewSummary', 'reviewSummaryUpdatedAt',
                 'totalCustomerRatings', 'lastActiveAt']);
}
```

### Computed Field Protection Summary

| Field Category | Who Can Write | Enforcement |
|---|---|---|
| Profile info (name, bio, photo, rates) | Owner | Firestore rules |
| Booking statistics (counts, rates) | Cloud Functions only | Firestore rules block client writes |
| Reputation score, XP | Cloud Functions only | Firestore rules block client writes |
| Avg rating, total ratings | Cloud Functions only | Firestore rules block client writes |
| Review summary | Cloud Functions only | Firestore rules block client writes |
| Verification status | Admin / Cloud Functions only | Firestore rules block client writes |

---

## 13. Updated UI/Screen Requirements

### Modified Screens

| # | Screen | Changes |
|---|---|---|
| **7** | Driver Detail | Add: completion rate, cancellation rate, total completed bookings as statistics section. Show these metrics clearly alongside existing rating/experience. |
| **11** | Booking Detail (Customer) | Add: cancellation options modal ("Find another driver" / "Cancel entirely"). Show replacement booking link if this booking was cancelled and replaced. Show "Write Review" button ONLY if status = `completed` AND no existing review. |
| **17** | Booking Request Detail (Driver) | Add: customer reliability summary card (name, photo, completed bookings, completion rate, cancellation rate, avg rating from drivers). Show booking-area only (not exact address). |
| **23** | Reputation & XP (Driver) | Add: completion rate, cancellation rate to score breakdown. Add recentActivity factor. |
| **26** | Rate Customer (Driver) | **Promoted from P2 to P0.** Driver writes review + star rating for customer after completed booking. |
| **31** | Reported Content (Admin) | Expand to handle `reports` collection (user reports, booking reports, review reports) alongside flagged reviews. |

### New Screens

| # | Screen | Purpose | Module |
|---|---|---|---|
| **32** | Report User/Booking/Review | Form: select report type, reason, description. Accessible from driver detail, booking detail, review card. | Trust & Safety |
| **33** | Customer Profile (Driver View) | Read-only view of customer reliability summary. Accessible from booking request detail. | Profiles |
| **34** | Replacement Driver Discovery | Pre-filtered discovery view with original booking requirements pre-filled. Shows "Finding a replacement for your cancelled booking" banner. | Bookings + Discovery |

### New Components

| Component | Purpose | Used In |
|---|---|---|
| `CustomerReliabilityCard` | Compact display of customer stats (bookings, completion rate, cancellation rate, rating) | Booking Request Detail (Driver), Customer Profile (Driver View) |
| `CancellationOptionsModal` | Bottom sheet with "Find another driver" and "Cancel entirely" options | Booking Detail (Customer) |
| `ReportButton` + `ReportModal` | Report action with reason selection | Driver Detail, Booking Detail, Review Card |

### Updated Screen Count

Base plan: 31 screens → Updated: **34 screens** (+3)

### Folder Structure Additions

```
src/features/
  ...existing...
  reporting/                        # NEW feature module
    screens/
      ReportScreen.tsx
    components/
      ReportModal.tsx
      ReportButton.tsx
    hooks/
      useReports.ts

functions/src/
  ...existing...
  reviews/                          # NEW Cloud Functions directory
    validateAndCreateReview.ts      # Callable function with eligibility checks
  stats/                            # NEW
    recalculateUserStats.ts         # Triggered on booking status change
```

---

## 14. Updated AI Recommendation Factors

### Base Plan Scoring (Section H)

| Factor | Base Weight |
|---|---|
| Availability match | 25% |
| Proximity | 20% |
| Rating | 20% |
| Experience | 10% |
| Reputation | 10% |
| Verification | 10% |
| Rate fit | 5% |

### Updated Scoring

| Factor | New Weight | Change | Reason |
|---|---|---|---|
| Availability match | 25% | Unchanged | Still the primary filter |
| Proximity | 15% | -5% | Freed weight for reliability |
| Rating | 15% | -5% | Freed weight for reliability |
| **Completion rate** | **8%** | **NEW** | Drivers who complete bookings are more reliable |
| Experience | 10% | Unchanged | — |
| Reputation | 10% | Unchanged | Already includes completion rate in its composite |
| Verification | 10% | Unchanged | — |
| Rate fit | 5% | Unchanged | — |
| **Recent activity** | **2%** | **NEW** | Prefer recently active drivers |

**Total: 100%**

### Explainable Recommendation Output (Updated)

```
Recommended because:
✓ Verified driver
✓ 4.8 average rating
✓ 94% completion rate
✓ Available at requested time
✓ 5 years experience
✓ Active in last 7 days
```

---

## 15. Identity Verification Approach

### Analysis

The requirement mentions Aadhaar-based verification. Key constraints:

1. **Aadhaar Act, 2016 (India):** Only authorized entities can use Aadhaar for authentication. Direct Aadhaar API access requires UIDAI authorization.
2. **Data privacy:** Storing raw Aadhaar numbers is a security/compliance risk.
3. **Capstone scope:** Integrating a production KYC provider (DigiLocker, NSDL, etc.) requires commercial API access and legal agreements.

### Recommendation: **Option B** (Verification-Ready Architecture)

For V1, implement a **KYC-ready architecture** without actual Aadhaar API integration:

```typescript
interface VerificationDocument {
  driverUid: string;
  
  // Document uploads (existing from base plan)
  documents: {
    type: 'driving_license' | 'id_proof' | 'address_proof';
    storageUrl: string;
    uploadedAt: Timestamp;
  }[];
  
  // KYC provider abstraction (NEW)
  verificationProvider: 'manual' | 'digilocker' | 'kyc_provider' | null;
  verificationReference: string | null;  // external reference ID, NOT raw Aadhaar
  verificationMethod: 'document_upload' | 'kyc_api' | null;
  
  // Existing fields
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null;
  reviewedAt: Timestamp | null;
  rejectionReason: string | null;
  submittedAt: Timestamp;
  updatedAt: Timestamp;
}
```

### V1 Workflow

1. Driver uploads driving license + government ID photo → `verificationMethod = 'document_upload'`
2. `verificationProvider = 'manual'`
3. Admin reviews documents manually and approves/rejects
4. Verified badge shown on profile

### Future KYC Integration Path

1. Integrate with DigiLocker API or authorized KYC provider
2. `verificationMethod = 'kyc_api'`
3. `verificationProvider = 'digilocker'`
4. `verificationReference = '<provider_reference_id>'` (not raw Aadhaar)
5. Admin review may be automated or semi-automated
6. Architecture supports this without schema changes

> [!CAUTION]
> Do NOT store raw Aadhaar numbers anywhere in the system — not in Firestore, not in Firebase Storage metadata, not in logs. If a future KYC provider returns a reference token, store only the token.

---

## 16. Driver + Rental Vehicle Architecture Recommendation

### Analysis

Adding a full rental vehicle marketplace to V1 would require:
- Vehicle entity/collection
- Vehicle availability management
- Vehicle verification (registration, insurance, commercial permits)
- Vehicle-specific pricing
- Legal compliance for commercial rental
- Significantly different booking flow

This is **too much for V1** and would nearly double the project scope.

### Recommendation: Extensibility Stub Only

#### V1 Implementation (Minimal)

Add a `serviceType` field to bookings:

```typescript
type ServiceType = 'driver_only' | 'driver_with_vehicle';

// In BookingDocument:
serviceType: ServiceType; // default: 'driver_only'
```

For V1, `serviceType` is always `'driver_only'`. The UI does not expose the option. But the field exists in the data model.

#### Future Module Architecture

When ready to implement:

```
src/features/
  vehicles/                         # FUTURE module
    screens/
      VehicleListingScreen.tsx
      VehicleDetailScreen.tsx
      AddVehicleScreen.tsx
    types/
      vehicle.ts
    hooks/
      useVehicles.ts
```

```typescript
// FUTURE: vehicles collection
interface VehicleDocument {
  vehicleId: string;
  ownerUid: string;          // driver who owns/manages the vehicle
  make: string;              // e.g., "Maruti"
  model: string;             // e.g., "Swift Dzire"
  year: number;
  vehicleType: 'sedan' | 'suv' | 'hatchback' | 'muv' | 'luxury';
  seatingCapacity: number;
  registrationNumber: string; // partially masked in UI
  isCommercial: boolean;      // yellow plate
  rentalRate: {
    hourly: number;
    daily: number;
  };
  availability: 'available' | 'booked' | 'maintenance';
  verificationStatus: 'unverified' | 'pending' | 'verified';
  photos: string[];
  insuranceVerified: boolean;
  createdAt: Timestamp;
}
```

> [!NOTE]
> Commercial vehicle rental in India requires vehicles with commercial (yellow-plate) registration, commercial insurance, and applicable permits. These legal requirements must be validated with legal counsel before implementing the vehicle rental feature. For now, we classify this as **FUTURE SCOPE**.

---

## 17. V1 vs Future Scope Classification

### MUST HAVE V1

| Requirement | Source | Module Impact |
|---|---|---|
| Two-sided reviews (Customer ↔ Driver) | NR-06 | Reviews (M8) — promote driver→customer from P2 to P0 |
| Backend-enforced review eligibility | NR-09 | Reviews (M8) — Cloud Function validation |
| Review only after `completed` status | NR-07, NR-08 | Reviews (M8) + Booking (M7) |
| Prevent duplicate/self/non-participant reviews | NR-10 | Reviews (M8) — Cloud Function |
| Customer cancellation tracking + statistics | NR-12, NR-17 | Profiles (M2) + Booking (M7) |
| Driver cancellation tracking + statistics | NR-13, NR-17 | Profiles (M2) + Reputation (M9) |
| Customer reliability visible to driver pre-accept | NR-14 | Booking (M7) UI |
| Privacy model (public/booking/private info) | NR-15 | Profiles (M2) + Security (F) |
| Customer cancellation: two options (replace/cancel) | NR-16 | Booking (M7) UI |
| Replacement driver workflow with audit trail | NR-19, NR-20, NR-21 | Booking (M7) |
| Derived booking statistics (not editable) | NR-17 | All computed fields — Security (F) |
| Non-misleading cancellation metrics | NR-18 | Profiles (M2) UI |
| Verification-ready architecture (KYC fields) | NR-22, NR-23 | Verification (M10) |
| No payment in V1 | NR-01–NR-05 | Confirmed — no changes to base |
| Reporting mechanism (user/booking/review) | NR-11 | New module + Admin (M15) |
| `serviceType` field on bookings (stub) | NR-25 | Booking (M7) — data model only |

### SHOULD HAVE (Stretch Goals)

| Requirement | Reason |
|---|---|
| Advanced cancellation analytics (trends over time) | Nice-to-have, not core for MVP |
| Report status tracking (customer sees report progress) | P2 — admin sees it, customer gets notification |
| `recentActivity` factor in reputation | Minor improvement, implement if time permits |

### FUTURE SCOPE

| Requirement | Reason |
|---|---|
| Online payments, advance payments, refunds | NR-01–NR-05 explicitly deferred |
| Platform fees, commissions, premium bookings | NR-27 explicitly deferred |
| Driver + Rental Vehicle marketplace | NR-25, NR-26 — too large for V1 |
| Rental vehicle compliance/legal | NR-26 — requires legal validation |
| Actual Aadhaar/KYC provider integration | NR-24 — requires authorized provider |
| ML-based recommendation | Already future in base plan |
| Live tracking | Already future in base plan |

---

## 18. Conflicts with Original Plan

### Conflict 1: Driver → Customer Review Priority

| Base Plan | New Requirement | Resolution |
|---|---|---|
| "Driver rates customer" listed as **P2** (Phase 4) | Two-sided reviews are a **core V1 requirement** | **Promote to P0.** Implement in Phase 4 alongside customer→driver reviews. Both use the same `reviews` collection and `WriteReviewScreen` (with role-aware logic). Minimal additional effort. |

### Conflict 2: Review Creation via Client vs Cloud Function

| Base Plan | New Requirement | Resolution |
|---|---|---|
| Firestore rules allow client-side review creation (`reviewerUid == auth.uid`) | Backend MUST enforce eligibility (status check, duplicate check, participant check) | **Change to Cloud Function.** Reviews are created via a callable Cloud Function (`validateAndCreateReview`). Firestore rules block direct client writes to `reviews`. The Cloud Function uses Admin SDK. |

### Conflict 3: Customer Document Missing Statistics

| Base Plan | New Requirement | Resolution |
|---|---|---|
| `CustomerDocument` has only `totalBookings` and `avgDriverRating` | Customer needs `completedBookings`, `cancelledBookings`, `cancellationRate`, `completionRate`, `totalDriverRatings` | **Add fields.** All are computed by Cloud Functions. No client-side writes. Security rules protect them. |

### Non-Conflicts (Compatible)

- **Booking state machine:** Base plan states are fully compatible. We add `cancelType` and replacement fields but don't change the states themselves.
- **Reputation formula:** Base plan already includes `completionRate` and `cancellationPenalty`. We adjust weights slightly and add `recentActivity`.
- **Verification architecture:** Base plan has `verificationStatus` and document uploads. We add provider abstraction fields without breaking existing structure.
- **No payment dependency:** The base plan never added payment to the booking flow. The new requirements confirm this. No conflict.

---

## 19. Decisions Requiring Clarification

> [!CAUTION]
> These are NEW ambiguities introduced by the additional requirements. They should be resolved before implementing the affected features.

| # | Decision | Context | Options | Recommendation |
|---|---|---|---|---|
| D-17 | **Does cancelling a `requested` booking count as a cancellation for statistics?** | A customer might send a request and cancel before the driver even responds. | A) Yes, all cancellations count. B) Only cancellations of `accepted`/`in_progress` bookings count. | **Option B.** Cancelling a request is like withdrawing an application — no commitment was made. Only post-acceptance cancellations indicate unreliability. |
| D-18 | **Can a customer cancel an `in_progress` booking?** | The base plan allows `accepted → cancelled_by_customer` but doesn't show `in_progress → cancelled_by_customer`. | A) Allow (trip cancelled mid-way). B) Disallow (once started, must complete). | **Option A** but with a warning dialog: "Your booking is already in progress. Are you sure?" Counts as a cancellation. |
| D-19 | **How many replacement attempts are allowed?** | If a customer's replacement driver also cancels, can they replace again? | A) Unlimited replacement chain. B) Max 2 replacements per original booking. C) Max 1 replacement. | **Option A** with audit trail. Each replacement is a new booking document. Practically, chains longer than 2 are extremely rare. |
| D-20 | **Should a "replacement driver" booking be visually distinguished in UI?** | When a customer books a replacement, should it look different from a fresh booking? | A) Show "Replacement for cancelled booking" banner. B) Treat as normal booking. | **Option A.** Show the context, link to original booking. Helps both parties understand the history. |
| D-21 | **Is customer verification required for V1?** | The Aadhaar requirement mentions customer and driver profile activation via verification. | A) Both customer and driver require verification. B) Only drivers require verification. | **Option B for V1.** Driver verification is critical (safety). Customer verification adds friction for a two-sided marketplace that needs customer adoption. Add customer verification later. |
| D-22 | **Can a driver see the exact reason a customer's previous bookings were cancelled?** | Customer reliability stats include cancellation rate, but should drivers see WHY? | A) Show reasons. B) Show only statistics (no individual booking details). | **Option B.** Only summarized statistics. Individual booking details are private. |
| D-23 | **Should the report system notify the reported user?** | When someone is reported, should they know? | A) Yes, notify them. B) No, silent report to admin. | **Option B.** Reports are for admin review. Notifying the reported user could cause retaliation or evidence destruction. |
| D-24 | **What constitutes "recent activity" for reputation scoring?** | The new `recentActivity` factor needs a definition. | A) Last booking interaction (accept/complete/reject). B) Last login. C) Last availability update. | **Option A.** Last booking-related action is the most meaningful signal. Logins alone don't indicate market activity. |

### Previously Open Decisions — Now Resolved

| Original # | Decision | Resolution from New Requirements |
|---|---|---|
| **D-10** | What info does driver see about customer before accepting? | **Resolved.** Display name, photo, city, total bookings, completion rate, cancellation rate, avg rating from drivers, trip area (not exact address). Phone shared only after acceptance. See Section 9. |

---

## 20. Final Recommended Changes to Existing Plan

### Change Summary

| Section | Change Type | Description |
|---|---|---|
| **Section C, Module 8** | Modify | Promote driver→customer reviews from P2 to P0. Add backend enforcement. |
| **Section C** | Add | New sub-module: Reporting (report user/booking/review) |
| **Section E, `customers`** | Modify | Add 5 new fields for booking statistics and reliability |
| **Section E, `drivers`** | Modify | Add 6 new fields for detailed statistics and activity tracking |
| **Section E, `bookings`** | Modify | Add 4 new fields (`cancelType`, `originalBookingId`, `replacementBookingId`, `serviceType`) |
| **Section E, `verifications`** | Modify | Add 3 new fields for KYC-ready architecture |
| **Section E** | Add | New collection: `reports` |
| **Section E, Indexes** | Add | 3 new composite indexes |
| **Section F** | Modify | Reviews: block client writes, require Cloud Function. Customers/Drivers: block writes to computed fields. Add `reports` rules. |
| **Section G** | Modify | Add `cancelType` to cancellation flow. Add replacement booking workflow. Clarify review eligibility gate. |
| **Section H** | Modify | Adjust scoring weights: proximity 20→15%, rating 20→15%. Add completion rate (8%) and recent activity (2%). |
| **Section J** | Modify | Reduce avgRating weight 30→25%. Add recentActivity (5%). Add customer reliability model. |
| **Section K** | Modify | Update screens 7, 11, 17, 23, 26, 31. Add 3 new screens (32, 33, 34). Total: 34. |
| **Section L** | Add | `src/features/reporting/` directory. `functions/src/reviews/` and `functions/src/stats/` directories. |
| **Section M, Phase 3** | Modify | Add cancellation options (replace/cancel) and replacement workflow tasks. |
| **Section M, Phase 4** | Modify | Driver→customer reviews promoted to P0. Add report mechanism. Backend review validation. |
| **Section N** | Add | New test cases for review eligibility, cancellation stats, replacement flow, report creation, computed field protection. |
| **Section O** | Update | Cancellation edge cases now have detailed handling. Replacement flow edge cases added. |
| **Section P** | Add | 8 new decisions (D-17 through D-24). D-10 resolved. |

### New Test Cases to Add

| ID | Scenario | Expected Result |
|---|---|---|
| TC-19 | Customer tries to review driver for a cancelled booking | Cloud Function rejects: "Booking is not completed" |
| TC-20 | Customer tries to submit duplicate review for same booking | Cloud Function rejects: "Review already submitted" |
| TC-21 | Driver reviews customer after completed booking | Review created, customer `avgDriverRating` updated |
| TC-22 | Customer cancels accepted booking → customer cancellation rate increases | `cancelledBookings++`, `cancellationRate` recalculated |
| TC-23 | Driver cancels accepted booking → reputation recalculated | `cancelledBookings++`, `cancellationRate` recalculated, `reputationScore` decreases, XP penalty applied |
| TC-24 | Customer chooses "Find another driver" after driver cancellation | New booking created with `originalBookingId` linking to cancelled booking |
| TC-25 | Original cancelled booking shows link to replacement booking | `replacementBookingId` is set correctly |
| TC-26 | Customer tries to modify their own cancellationRate directly | Firestore rules deny the write |
| TC-27 | Driver tries to modify their own reputationScore directly | Firestore rules deny the write |
| TC-28 | User submits a report (type: user, reason: fraud) | Report document created in `reports` collection with status `pending` |
| TC-29 | Non-participant tries to create review for a booking | Cloud Function rejects: "Not your booking" |
| TC-30 | Driver sees customer reliability stats in booking request | Name, photo, completion rate, cancellation rate, avg rating displayed; phone NOT displayed |

### Updated Phase Deliverables

| Phase | Original Deliverable | Updated Deliverable |
|---|---|---|
| **Phase 3** (Booking) | Complete booking lifecycle, conflict prevention | + Cancellation options (replace/cancel), replacement workflow, audit trail, `cancelType` field |
| **Phase 4** (Reviews) | Customers can rate/review drivers, reputation updates | + Drivers can rate/review customers (P0), Cloud Function review validation, reporting mechanism, cancellation stats recalculation |
| **Phase 5** (Verification) | Driver verification with admin review | + KYC-ready architecture fields (`verificationProvider`, `verificationReference`, `verificationMethod`) |

---

### Cloud Functions — Updated List

| Function | Trigger | Purpose | Change |
|---|---|---|---|
| `onBookingCreated` | Firestore `bookings` onCreate | Send notification to driver | Unchanged |
| `onBookingUpdated` | Firestore `bookings` onUpdate | Handle state transitions, slot management | **Modified:** handle `cancelType`, link replacement bookings, recalculate stats |
| `expireStaleBookings` | Scheduled (every hour) | Auto-expire `requested` bookings > 24h | Unchanged |
| `recalculateReputation` | Firestore trigger | Update driver reputation on relevant events | **Modified:** include `recentActivity`, `completionRate` |
| `recalculateUserStats` | Firestore trigger | **NEW:** Update customer/driver booking stats on status change | **NEW** |
| `validateAndCreateReview` | Callable | **NEW:** Validate review eligibility, create review, update aggregates | **NEW** |
| `recommendDrivers` | Callable | Return ranked drivers for customer | **Modified:** updated weights |
| `summarizeReviews` | Firestore trigger | Generate AI review summary | Unchanged |
| `sendNotification` | Called by other functions | Send FCM push notification | **Modified:** new notification types for replacement flow |
| `setCustomClaims` | Callable (admin) | Set admin role claims | Unchanged |

---

*This integration plan amends the base architecture. No code will be written until reviewed and approved.*
