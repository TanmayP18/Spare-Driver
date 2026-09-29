# Spare Driver — Final Requirements Integration Plan (Decisions Resolved)

> **Base Document:** [spare-driver-implementation-plan.md](file:///C:/Users/TANMAY/.gemini/antigravity/brain/1d35d0b2-d77e-493f-9295-aa357809f2a9/spare-driver-implementation-plan.md)
> **Previous Version:** [spare-driver-requirements-integration-plan.md](file:///C:/Users/TANMAY/.gemini/antigravity/brain/1d35d0b2-d77e-493f-9295-aa357809f2a9/spare-driver-requirements-integration-plan.md)
> **Status:** ✅ ALL DECISIONS RESOLVED — Ready for implementation
> **Date:** 28 September 2026
> **Rule:** NO payment logic in V1. Base plan is source of truth. This document amends it.

---

## Decision Register — All Resolved

| # | Decision | Chosen Option | Rationale |
|---|---|---|---|
| D-17 | Request-stage cancellation count | **Option B:** Does NOT affect stats | Withdrawing a request before acceptance is not a reliability failure |
| D-18 | In-progress customer cancellation | **Option A:** Allowed with warning | Customer may need to cancel mid-trip; strong confirmation required |
| D-19 | Replacement attempt limit | **Max 2 replacements** per original booking | Prevents infinite chains; if 2 replacements fail, manual resolution needed |
| D-20 | Replacement booking UI | **Option A:** Visually distinguished | "Replacement for cancelled booking" banner + link to original |
| D-21 | Customer verification in V1 | **Option B:** Driver-only verification | Customer KYC adds friction; architecture remains KYC-ready for future |
| D-22 | Customer cancellation reasons to driver | **Option B:** Summarized stats only | Privacy protected; drivers see rates/counts, not individual booking details |
| D-23 | Report notification | **Option B:** Silent to reported user | Prevents retaliation; admin investigates first |
| D-24 | Recent activity definition | **Option A:** Last booking-related action | Accept, reject, complete, cancel — not login activity |
| D-10 *(base plan)* | Customer info visible to driver pre-accept | **Resolved:** Name, photo, city, total bookings, completion rate, cancellation rate, avg rating. Phone shared only after acceptance. | Balances trust and privacy |

---

## Updated Sections (Final)

The sections below supersede the corresponding sections in the [previous integration plan](file:///C:/Users/TANMAY/.gemini/antigravity/brain/1d35d0b2-d77e-493f-9295-aa357809f2a9/spare-driver-requirements-integration-plan.md). Sections not listed here remain unchanged from that document.

---

### Section 5 — Final Booking State Machine

```mermaid
stateDiagram-v2
    [*] --> requested: Customer sends request

    requested --> accepted: Driver accepts
    requested --> rejected: Driver rejects
    requested --> cancelled_by_customer: Customer withdraws request
    requested --> expired: No response (24h timeout)

    accepted --> in_progress: Booking day begins
    accepted --> cancelled_by_customer: Customer cancels (replace or full)
    accepted --> cancelled_by_driver: Driver cancels

    in_progress --> completed: Trip ends successfully
    in_progress --> cancelled_by_customer: Customer cancels mid-trip (with warning)
    in_progress --> cancelled_by_driver: Driver cancels mid-trip

    completed --> [*]: ✅ Review-eligible

    rejected --> [*]
    expired --> [*]
    cancelled_by_customer --> [*]: ❌ NOT review-eligible
    cancelled_by_driver --> [*]: ❌ NOT review-eligible
```

#### Changes from Base Plan

| Transition | Base Plan | Updated | Reason |
|---|---|---|---|
| `in_progress → cancelled_by_customer` | Not present | **Added** | D-18: Customer may cancel mid-trip with confirmation warning |
| `in_progress → cancelled_by_driver` | Not present | **Added** | Symmetry: driver may also need to cancel mid-trip (emergency). Same reputation penalty as accepted-stage cancellation. |

#### Complete Valid Transitions Table

| From | To | Triggered By | Affects Cancellation Stats? | Review Eligible? | Side Effects |
|---|---|---|---|---|---|
| `requested` | `accepted` | Driver | No | — | Slot → `booked`, conflict check transaction |
| `requested` | `rejected` | Driver | No | No | Slot stays `available`, driver `rejectedRequests++` |
| `requested` | `cancelled_by_customer` | Customer | **No** (D-17) | No | No penalty — request withdrawn before commitment |
| `requested` | `expired` | Cloud Function | No | No | Both parties notified |
| `accepted` | `in_progress` | Either party | No | — | — |
| `accepted` | `cancelled_by_customer` | Customer | **Yes** | No | Customer `cancelledBookings++`, `cancellationRate` recalculated, slot → `available` |
| `accepted` | `cancelled_by_driver` | Driver | **Yes** | No | Driver `cancelledBookings++`, `cancellationRate` recalculated, reputation recalculated, XP penalty, slot → `available`, replacement flow offered |
| `in_progress` | `completed` | Either party | No | **Yes** ✅ | Both parties can now review each other |
| `in_progress` | `cancelled_by_customer` | Customer | **Yes** | No | Strong warning shown first. Customer `cancelledBookings++`, `cancellationRate` recalculated |
| `in_progress` | `cancelled_by_driver` | Driver | **Yes** | No | Driver `cancelledBookings++`, `cancellationRate` recalculated, reputation recalculated, XP penalty, replacement flow offered |

#### Updated Transition Enforcement

```typescript
const VALID_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  requested: ['accepted', 'rejected', 'cancelled_by_customer', 'expired'],
  accepted: ['in_progress', 'cancelled_by_customer', 'cancelled_by_driver'],
  in_progress: ['completed', 'cancelled_by_customer', 'cancelled_by_driver'],
  completed: [],
  rejected: [],
  cancelled_by_customer: [],
  cancelled_by_driver: [],
  expired: [],
};
```

#### Cancellation Statistics Scope (D-17 Applied)

```typescript
function shouldAffectCancellationStats(booking: BookingDocument): boolean {
  // Only cancellations of ACCEPTED or IN_PROGRESS bookings count
  // Request-stage cancellations are free — no commitment was made
  const previousStatus = getPreviousStatus(booking.statusHistory);
  return previousStatus === 'accepted' || previousStatus === 'in_progress';
}
```

#### In-Progress Cancellation Warning (D-18 Applied)

When a customer taps "Cancel" on an `in_progress` booking, the UI shows:

```
┌─────────────────────────────────────────┐
│  ⚠️  Booking In Progress                │
│                                          │
│  This booking is already in progress.    │
│  Cancelling now will interrupt the       │
│  ongoing service.                        │
│                                          │
│  This will be recorded as a              │
│  cancellation on your profile.           │
│                                          │
│  Are you sure you want to cancel?        │
│                                          │
│  [Go Back]         [Yes, Cancel]         │
└─────────────────────────────────────────┘
```

After confirmation, the same two-option flow applies:
- "I want another driver" → `cancelType = 'replace_driver'`
- "Cancel entirely" → `cancelType = 'full_cancel'`

---

### Section 6 — Final Cancellation Workflow

#### Cancellation Statistics Recalculation (Updated for D-17)

```typescript
async function recalculateUserCancellationStats(
  uid: string,
  role: 'customer' | 'driver'
): Promise<void> {
  const collection = role === 'driver' ? 'drivers' : 'customers';
  const bookings = await getBookingsForUser(uid, role);

  const totalBookings = bookings.length;
  const completedBookings = bookings.filter(b => b.status === 'completed').length;

  // D-17: Only count cancellations where the PREVIOUS state was
  // 'accepted' or 'in_progress' (post-commitment cancellations)
  const cancelledBookings = bookings.filter(b => {
    const isCancelled = (role === 'customer' && b.status === 'cancelled_by_customer') ||
                        (role === 'driver' && b.status === 'cancelled_by_driver');
    if (!isCancelled) return false;

    // Check what state the booking was in BEFORE cancellation
    const history = b.statusHistory;
    const cancelEntry = history.find(h =>
      h.status === 'cancelled_by_customer' || h.status === 'cancelled_by_driver'
    );
    return cancelEntry?.previousStatus === 'accepted' ||
           cancelEntry?.previousStatus === 'in_progress';
  }).length;

  // Denominator = only post-commitment bookings (completed + cancelled-after-acceptance)
  const confirmedBookings = completedBookings + cancelledBookings;
  const cancellationRate = confirmedBookings > 0
    ? cancelledBookings / confirmedBookings
    : 0;
  const completionRate = confirmedBookings > 0
    ? completedBookings / confirmedBookings
    : 1; // new user = 100% completion (benefit of doubt)

  await updateDocument(collection, uid, {
    totalBookings,
    completedBookings,
    cancelledBookings,
    cancellationRate: Math.round(cancellationRate * 100) / 100,
    completionRate: Math.round(completionRate * 100) / 100,
  });
}
```

#### `statusHistory` Entry Updated

To support D-17's determination of "was this a post-commitment cancellation?", each `statusHistory` entry now includes the previous status:

```typescript
interface StatusHistoryEntry {
  status: BookingStatus;
  previousStatus: BookingStatus | null; // NEW: what state did it transition FROM
  timestamp: Timestamp;
  reason?: string;
  triggeredBy: 'customer' | 'driver' | 'system';
}
```

This is a minor addition to the base plan's `statusHistory` shape.

---

### Section 7 — Final Replacement Driver Workflow (D-19, D-20 Applied)

#### Replacement Limit: Maximum 2

```typescript
const MAX_REPLACEMENT_DEPTH = 2;

function canCreateReplacement(booking: BookingDocument): boolean {
  // Walk the replacement chain to find depth
  let depth = 0;
  let currentBookingId = booking.originalBookingId;

  while (currentBookingId) {
    depth++;
    const parent = await getBooking(currentBookingId);
    currentBookingId = parent?.originalBookingId ?? null;
  }

  return depth < MAX_REPLACEMENT_DEPTH;
}
```

#### Replacement Chain Example

```
Booking #A001 (Original)
  Customer: Tanmay
  Driver: Rajesh
  Status: cancelled_by_driver
  replacementBookingId: #A002
  replacementDepth: 0

Booking #A002 (Replacement 1)
  Customer: Tanmay
  Driver: Suresh
  Status: cancelled_by_driver
  originalBookingId: #A001
  replacementBookingId: #A003
  replacementDepth: 1

Booking #A003 (Replacement 2 — FINAL)
  Customer: Tanmay
  Driver: Amit
  Status: completed ✅
  originalBookingId: #A002
  replacementBookingId: null
  replacementDepth: 2
```

#### When Max Replacements Reached

If the 2nd replacement also fails:

```
┌─────────────────────────────────────────┐
│  ❌ Replacement Unavailable              │
│                                          │
│  We were unable to automatically find    │
│  a replacement driver for your booking.  │
│                                          │
│  You can manually browse available       │
│  drivers and create a new booking.       │
│                                          │
│  [Browse Drivers]       [Close]          │
└─────────────────────────────────────────┘
```

In this case, the customer creates a completely new booking (not linked to the replacement chain). The audit trail of the failed chain is preserved.

#### Replacement Booking Data Model (Updated)

```typescript
// Additions to BookingDocument for replacement tracking
interface BookingDocument {
  // ... all existing fields ...

  cancelType: 'full_cancel' | 'replace_driver' | null;
  originalBookingId: string | null;      // parent in chain
  replacementBookingId: string | null;   // child in chain
  replacementDepth: number;              // 0 = original, 1 = first replacement, 2 = second
  serviceType: 'driver_only' | 'driver_with_vehicle'; // default: 'driver_only'
}
```

#### Replacement Booking UI (D-20 Applied)

Replacement bookings display a banner:

```
┌─────────────────────────────────────────┐
│  🔄 Replacement Booking                 │
│  This booking replaces a cancelled      │
│  booking with [Original Driver Name].   │
│  [View original booking →]              │
├─────────────────────────────────────────┤
│                                          │
│  Driver: Suresh K.                      │
│  📅 15 Oct 2026, 9:00 AM               │
│  Status: Accepted ✅                    │
│  ...                                     │
└─────────────────────────────────────────┘
```

The original cancelled booking also shows a link:

```
┌─────────────────────────────────────────┐
│  ❌ Cancelled by Driver                  │
│  A replacement booking was created.      │
│  [View replacement booking →]            │
│  ...                                     │
└─────────────────────────────────────────┘
```

---

### Section 9 — Final Customer Reliability Model (D-22 Applied)

#### What the Driver Sees Before Accepting (Finalized)

**Summarized statistics only. No individual booking details. No cancellation reasons.**

```
┌─────────────────────────────────────────┐
│  👤 Tanmay S.                           │
│  📍 Pune                                │
│  ⭐ 4.7 (12 ratings from drivers)       │
│  ✅ 45 bookings completed               │
│  📊 96% completion rate                  │
│  📉 4% cancellation rate                │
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

#### Information NOT Shown to Driver (D-22)

- ❌ Individual previous booking details
- ❌ Reasons for specific past cancellations
- ❌ Names of drivers from past bookings
- ❌ Customer's email address
- ❌ Customer's phone number (shared only after acceptance)
- ❌ Customer's exact pickup address (area only before acceptance)

---

### Section 10 — Final Driver Reputation Model (D-24 Applied)

#### Recent Activity Definition

| Activity | Qualifies as "Recent Activity" | Updates `lastActiveAt` |
|---|---|---|
| Accepted a booking request | ✅ | ✅ |
| Rejected a booking request | ✅ | ✅ |
| Completed a booking | ✅ | ✅ |
| Cancelled a booking | ✅ | ✅ |
| Updated availability | ❌ | ❌ |
| Logged into app | ❌ | ❌ |
| Edited profile | ❌ | ❌ |

#### Recent Activity Scoring

```typescript
function calculateRecentActivityScore(lastActiveAt: Timestamp): number {
  const daysSinceActive = daysBetween(lastActiveAt, now());

  if (daysSinceActive <= 7) return 100;     // Active this week
  if (daysSinceActive <= 30) return 70;     // Active this month
  if (daysSinceActive <= 90) return 40;     // Active this quarter
  return 10;                                 // Inactive > 3 months
}
```

#### Final Reputation Weight Table

| Factor | Weight | Source |
|---|---|---|
| Average rating | 25% | `drivers.avgRating` |
| Completion rate | 25% | `drivers.completionRate` |
| Cancellation penalty | 15% | `100 - (drivers.cancellationRate × 100)` |
| Experience | 10% | `drivers.experienceYears` (capped at 10) |
| Verification | 10% | `drivers.verificationStatus` |
| Total bookings | 10% | `drivers.completedBookings` (capped at 50) |
| Recent activity | 5% | `drivers.lastActiveAt` (D-24) |
| **Total** | **100%** | |

---

### Section 11 — Final Firestore Schema Delta

#### `bookings` collection — Complete Field Additions

| Field | Type | Default | Purpose |
|---|---|---|---|
| `cancelType` | `'full_cancel' \| 'replace_driver' \| null` | `null` | Distinguishes customer's cancellation intent |
| `originalBookingId` | `string \| null` | `null` | Links to parent booking in replacement chain |
| `replacementBookingId` | `string \| null` | `null` | Links to child booking in replacement chain |
| `replacementDepth` | `number` | `0` | 0 = original, 1 = first replacement, 2 = second (max) |
| `serviceType` | `'driver_only' \| 'driver_with_vehicle'` | `'driver_only'` | Extensibility for future vehicle rental |

#### `bookings.statusHistory[]` — Updated Entry Shape

| Field | Type | Purpose |
|---|---|---|
| `status` | `BookingStatus` | The status transitioned TO |
| `previousStatus` | `BookingStatus \| null` | **NEW:** The status transitioned FROM (for D-17 stats calculation) |
| `timestamp` | `Timestamp` | When the transition occurred |
| `reason` | `string \| undefined` | Optional reason (for cancellations/rejections) |
| `triggeredBy` | `'customer' \| 'driver' \| 'system'` | **NEW:** Who triggered the transition |

#### `reports` collection — Security Rules (D-23 Applied)

```javascript
match /reports/{reportId} {
  // Reporter can read their own reports
  allow read: if isAdmin() || resource.data.reporterUid == request.auth.uid;
  // Any authenticated user can create a report
  allow create: if isAuthenticated()
    && request.resource.data.reporterUid == request.auth.uid;
  // Only admins can update (review/dismiss) or delete reports
  allow update: if isAdmin();
  allow delete: if isAdmin();
  // D-23: No notification sent to reported user — silent submission
}
```

---

### Section 15 — Final Identity Verification Approach (D-21 Applied)

#### V1 Scope

| Aspect | V1 Implementation | Future |
|---|---|---|
| **Driver verification** | ✅ Required. Manual document upload + admin review. | Automated KYC via DigiLocker/provider |
| **Customer verification** | ❌ Not required. | KYC-ready architecture allows future addition |
| **Aadhaar storage** | ❌ Never stored raw. | Provider returns reference token only |

#### Verification Architecture Fields (Present in V1, Used for Drivers Only)

```typescript
interface VerificationDocument {
  driverUid: string;

  // Document uploads (V1 — manual verification)
  documents: {
    type: 'driving_license' | 'id_proof' | 'address_proof';
    storageUrl: string;     // Firebase Storage path (private bucket)
    uploadedAt: Timestamp;
  }[];

  // KYC-ready fields (present in V1 schema, populated in future)
  verificationProvider: 'manual' | 'digilocker' | 'kyc_provider' | null;
  verificationReference: string | null;  // provider reference ID, NEVER raw Aadhaar
  verificationMethod: 'document_upload' | 'kyc_api' | null;
  verifiedAt: Timestamp | null;          // when verification was confirmed

  // Status & admin review
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string | null;
  reviewedAt: Timestamp | null;
  rejectionReason: string | null;
  submittedAt: Timestamp;
  updatedAt: Timestamp;
}
```

#### V1 Default Values

```typescript
// When a driver submits documents in V1:
verificationProvider: 'manual',
verificationMethod: 'document_upload',
verificationReference: null,  // no KYC provider in V1
```

#### Future Customer Verification Path

When customer verification is added later:
1. Create a `customerVerifications` collection (or extend `verifications` with a `userType` field)
2. Integrate authorized KYC provider (DigiLocker API)
3. `verificationProvider = 'digilocker'`
4. `verificationMethod = 'kyc_api'`
5. `verificationReference = '<provider_token>'`
6. No schema migration needed — fields already exist

> [!CAUTION]
> Do NOT store raw Aadhaar numbers anywhere: not in Firestore, not in Storage metadata, not in Cloud Function logs, not in client-side storage.

---

## Codified V1 Rules

These 23 rules are the definitive V1 contract. They supersede any conflicting guidance.

| # | Rule | Enforcement |
|---|---|---|
| 1 | No payment in V1 | Architecture — no payment SDK, no payment collection, no payment screen |
| 2 | No advance payment in V1 | Architecture |
| 3 | No payment gateway in V1 | Architecture |
| 4 | No refunds in V1 | Architecture |
| 5 | No commissions in V1 | Architecture |
| 6 | No premium charges in V1 | Architecture |
| 7 | Reviews available only after `completed` | Cloud Function (`validateAndCreateReview`) |
| 8 | Both customer and driver can review each other | Cloud Function + UI |
| 9 | Cancelled/rejected/expired bookings cannot receive reviews | Cloud Function checks `booking.status === 'completed'` |
| 10 | Review eligibility enforced by backend Cloud Functions | Firestore rules block direct client writes to `reviews` |
| 11 | Driver cancellation affects driver reliability/reputation | Cloud Function (`recalculateUserStats` + `recalculateReputation`) |
| 12 | Customer cancellation of accepted/in-progress bookings affects customer reliability | Cloud Function (`recalculateUserCancellationStats`) |
| 13 | Request-stage cancellation does NOT affect cancellation rate | `shouldAffectCancellationStats()` checks `previousStatus` |
| 14 | Replacement driver flow supported | Booking fields: `originalBookingId`, `replacementBookingId`, `replacementDepth` |
| 15 | Maximum 2 replacement attempts per original booking | `canCreateReplacement()` checks chain depth |
| 16 | Original and replacement bookings maintain complete audit trail | Separate documents, bidirectional links, `statusHistory` preserved |
| 17 | Driver verification is V1 | Manual document upload + admin review |
| 18 | Customer KYC is future scope; architecture is KYC-ready | `verificationProvider`, `verificationReference`, `verificationMethod` fields exist |
| 19 | Customer privacy protected | Summarized stats pre-accept; phone/address shared post-accept only |
| 20 | No misleading metrics | Use: completion rate, cancellation rate, completed bookings, ratings |
| 21 | Clear metrics only | No "X out of Y rejected" ambiguity |
| 22 | Driver + Rental Vehicle is future scope | `serviceType` field exists as extensibility stub |
| 23 | Payment and monetization is future scope | No related code, collections, or screens in V1 |

---

## Remaining Business Decisions Before Milestone 0

### Assessment: None Blocking

All 8 new decisions (D-17 through D-24) are resolved. The original base plan's decision D-10 is also resolved.

The remaining open decisions from the **base plan** (Section P) are:

| # | Decision | Status | Blocking for Milestone 0? |
|---|---|---|---|
| D-1 | Documents required for driver verification | Open | **No** — Milestone 0 is toolchain setup. Verification is Phase 5. |
| D-2 | Booking request expiry timeout | Open (recommended: 24h) | **No** — configurable constant, implement in Phase 3. |
| D-3 | Can customer request unavailable driver? | Open (recommended: strict) | **No** — discovery logic, Phase 2. |
| D-4 | Base rate binding or indicative? | Open (recommended: indicative) | **No** — UI text decision, Phase 2. |
| D-5 | Minimum booking duration | Open (recommended: not in MVP) | **No** — Phase 3 at earliest. |
| D-6 | Outstation pricing model | Open (recommended: per-day) | **No** — Phase 2. |
| D-7 | In-app chat needed? | Open (recommended: phone call for MVP) | **No** — Phase 7 at earliest. |
| D-8 | Multi-day booking? | Open (recommended: single booking) | **No** — Phase 3. |
| D-9 | Who marks booking completed? | Open (recommended: either party + auto-complete) | **No** — Phase 3. |
| D-11 | React Native CLI or Expo? | Open (recommended: CLI) | **Yes** — needed for project init. Recommend: go with **CLI**. |
| D-12 | Firebase Blaze or Spark? | Open (recommended: Blaze) | **Yes** — needed for project setup. Recommend: go with **Blaze**. |
| D-13 | Gemini model for summarization | Open (recommended: Flash) | **No** — Phase 6. |
| D-14 | Driver location handling | Open (recommended: manual city) | **No** — Phase 2. |
| D-15 | State management library | Open (recommended: Context API) | **No** — can start with Context in Milestone 0 and confirm later. |
| D-16 | App Store deployment strategy | Open (recommended: internal testing) | **No** — end of project. |

### Decisions Needed Before Milestone 0

Only **2 decisions** must be made to begin coding:

| # | Decision | Recommended | Why It's Needed Now |
|---|---|---|---|
| **D-11** | React Native CLI or Expo? | **React Native CLI** | Determines the `npx react-native init` vs `npx create-expo-app` command |
| **D-12** | Firebase Blaze or Spark? | **Blaze (pay-as-you-go)** | Determines whether Cloud Functions can be deployed; Blaze required for any external API calls |

> [!TIP]
> If you agree with the recommendations for D-11 (CLI) and D-12 (Blaze), confirm and we can begin **Milestone 0: "Hello, Spare Driver"** — the toolchain validation step.

All other decisions can be resolved during their respective phases without blocking development.

---

## Final Change Summary — All Amendments to Base Plan

This table is the complete, authoritative list of every change this integration plan makes to the [base implementation plan](file:///C:/Users/TANMAY/.gemini/antigravity/brain/1d35d0b2-d77e-493f-9295-aa357809f2a9/spare-driver-implementation-plan.md).

| Base Plan Section | What Changed | Details |
|---|---|---|
| **C, Module 8** | Driver→Customer reviews promoted | P2 → **P0**. Both directions are core V1. |
| **C, Module 8** | Review creation method changed | Client-side → **Cloud Function** (`validateAndCreateReview`). Firestore rules block direct writes. |
| **C** | New sub-module: Reporting | `reports` collection, Report UI, admin queue. Separate from review system. |
| **E, `customers`** | 5 fields added | `completedBookings`, `cancelledBookings`, `cancellationRate`, `completionRate`, `totalDriverRatings` |
| **E, `drivers`** | 6 fields added | `totalBookingsReceived`, `rejectedRequests`, `cancelledBookings`, `completionRate`, `lastActiveAt`, `totalCustomerRatings` |
| **E, `bookings`** | 5 fields added | `cancelType`, `originalBookingId`, `replacementBookingId`, `replacementDepth`, `serviceType` |
| **E, `bookings.statusHistory`** | 2 fields added per entry | `previousStatus`, `triggeredBy` |
| **E, `verifications`** | 4 fields added | `verificationProvider`, `verificationReference`, `verificationMethod`, `verifiedAt` |
| **E** | New collection: `reports` | Report user/booking/review with admin moderation |
| **E, Indexes** | 3 new indexes | `reports(status, createdAt)`, `reports(targetId, reportType)`, `reviews(bookingId, reviewerUid)` |
| **F, `reviews` rules** | Tightened | `allow create: if false` — Cloud Function creates via Admin SDK |
| **F, `customers` rules** | Computed fields blocked | Client cannot write to `totalBookings`, `cancellationRate`, etc. |
| **F, `drivers` rules** | Computed fields blocked | Client cannot write to `avgRating`, `reputationScore`, `xpPoints`, etc. |
| **F** | New rules for `reports` | Reporter can read own, admin can manage, silent to target (D-23) |
| **G, State machine** | 2 transitions added | `in_progress → cancelled_by_customer` (D-18), `in_progress → cancelled_by_driver` |
| **G, Cancellation** | Stats scope clarified | Only post-acceptance cancellations count (D-17) |
| **G** | Replacement workflow added | Max 2 replacements (D-19), bidirectional links, depth tracking, UI banner (D-20) |
| **H, Recommendation weights** | 2 factors added, 2 reduced | +completion rate (8%), +recent activity (2%), proximity 20→15%, rating 20→15% |
| **J, Reputation weights** | 1 factor added, 1 reduced | +recentActivity (5%), avgRating 30→25%. `recentActivity` = last booking action (D-24). |
| **J** | Customer reliability model added | Customers now tracked with booking stats + cancellation rate |
| **K, Screen list** | 6 screens modified, 3 added | Modified: 7, 11, 17, 23, 26, 31. New: 32 (Report), 33 (Customer Profile Driver View), 34 (Replacement Discovery). Total: **34 screens**. |
| **L, Folder structure** | 2 directories added | `src/features/reporting/`, `functions/src/reviews/`, `functions/src/stats/` |
| **M, Phase 3** | Tasks added | Cancellation options, replacement workflow, audit trail |
| **M, Phase 4** | Tasks modified | Driver→customer reviews P0, Cloud Function review validation, reporting mechanism |
| **M, Phase 5** | Tasks modified | KYC-ready verification fields |
| **N, Test cases** | 12 new cases added | TC-19 through TC-30 (review eligibility, cancellation stats, replacement flow, computed field protection, reporting) |
| **P, Decisions** | D-10 resolved, D-17–D-24 resolved | All 9 decisions now have final answers. 2 base decisions (D-11, D-12) need confirmation before Milestone 0. |

---

*All decisions are resolved. The architecture is finalized. Confirm D-11 (CLI) and D-12 (Blaze) to begin Milestone 0.*
