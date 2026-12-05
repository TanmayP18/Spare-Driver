# Spare Driver — Master Product Requirements Document (PRD)
## Freelance Driver Hiring & Booking Mobile Application
**Diploma Final Year Capstone Engineering Project**

---

## 1. Document Control & Version History

| Metadata Attribute | Specification Details |
| :--- | :--- |
| **Project Title** | Spare Driver — Freelance Driver Hiring and Booking Application |
| **Document Classification** | Master Product Requirements Document (PRD) & Technical Specification |
| **Document Version** | Version 1.0 (Comprehensive Baseline) |
| **Release Date** | October 29, 2026 |
| **Canonical Repository Path** | `D:\apex-devlabs\SpareDriver-Expo` |
| **Academic Framework** | Final-Year Diploma Engineering Capstone Project |
| **Target Runtime Environment** | Android 8.0 (API Level 26) through Android 16 (API Level 36) |
| **Document Audience** | Academic Faculty, Examination Committee, Project Teammates, Technical Reviewers, Future AI Agents |
| **Confidentiality Notice** | Educational & Demonstration Baseline. Contains zero live secrets, credentials, or private user identity records. |

### 1.1 Revision History

| Version | Date | Primary Author / Role | Summary of Changes & Milestones Documented |
| :--- | :--- | :--- | :--- |
| `0.1` | 2026-09-29 | Architecture Lead | Initial Software Requirements Specification (`SRS_v1.1.md`) drafting core marketplace concept. |
| `0.2` | 2026-10-04 | Core Dev Team | Prototype UI flows, React Native navigation, and early Firebase integration mapping. |
| `0.5` | 2026-10-20 | Lead Architect | Architecture migration from React Native CLI to canonical Expo SDK 57 project (`SpareDriver-Expo`). |
| `0.8` | 2026-10-23 | Full Stack Team | Implementation of Phase 1-4 features: 10 km radius discovery, schedule conflict locking, two-party trip confirmations, mandatory ₹500/day food allowance, monthly revenue PDF generation, and Google Maps integration. |
| `0.9` | 2026-10-24 | QA & UI Team | App-wide UI polish, trilingual audit (English, Marathi, Hindi), runtime `humanizeKey()` fallback, and live physical device verification on Samsung Galaxy M17 5G (`RZGL712NHFB`) and Redmi (`bb417a50`). |
| `1.0` | 2026-10-29 | Senior PM & Architect | Master PRD synthesis unifying business strategy, functional requirements, technical architecture, Firestore data models, security audit, testing evidence, and academic research context. |

---

## 2. Executive Summary

**Spare Driver** is an on-demand mobile marketplace connecting private vehicle owners with independent freelance drivers for short-term, temporary driving engagements. 

### 2.1 The Core Differentiator: Vehicle Provided by Customer
Unlike conventional ride-hailing services (such as Uber or Ola) where the operator provides both vehicle and driver to transport passengers, **Spare Driver is strictly a driver-hire marketplace**. The customer owns or provides the vehicle (e.g., personal car, commercial utility vehicle, luxury sedan), and hires an independent, verified freelance driver solely for their driving labor, local route expertise, and vehicle stewardship.

Furthermore, unlike driver-aggregator platforms (such as DriveU) that utilize opaque algorithmic assignment—pairing customers with random drivers without customer choice—Spare Driver operates as an **open, transparent marketplace**. Customers browse public driver profiles, inspect verified badges, compare driving experience, read authentic trip-verified reviews, evaluate standardized rate cards, and choose the specific professional driver they entrust with their personal vehicle.

### 2.2 Validation Market: Kolhapur, Maharashtra
The initial market validation, field surveys, and pilot operations were conducted in **Kolhapur city, Maharashtra, India** (geographic center: `16.7050° N, 74.2433° E`). Kolhapur represents an ideal tier-2 validation environment characterized by high private vehicle ownership, frequent outstation weekend travel (to Pune, Goa, Mumbai, and Konkan), surging demand for temple pilgrimage drivers, and a dense network of independent drivers seeking structured, flexible work. Kolhapur serves as the operational validation market; the software architecture itself contains no hardcoded geographical constraints and scales to any municipal territory.

### 2.3 Technical Foundations & Current State
The canonical implementation is built on **React Native 0.86.3** and **Expo SDK 57**, utilizing **TypeScript 6.0** for static type safety, **Firebase Authentication** for identity, **Cloud Firestore** for real-time document storage and atomic transactions, **Google Maps & Places API (New)** for geospatial search and routing, and native Android Kotlin modules for offline PDF report compilation. The codebase is supported by a comprehensive Jest automated test suite consisting of **22 test suites and 320 passing automated tests** with 100% clean TypeScript compilation, and has been verified live on physical Android hardware.

---

## 3. Product Vision, Objectives & Success Criteria

### 3.1 Product Vision Statement
> *"To establish a trusted, transparent, and dignified digital ecosystem where vehicle owners can effortlessly hire skilled, vetted freelance drivers on demand, while empowering independent drivers with schedule autonomy, fair earnings, and verifiable professional reputations."*

### 3.2 Core Objectives

| ID | Objective Category | Specific Objective Description |
| :--- | :--- | :--- |
| **O-1** | **Customer Autonomy** | Provide customers with complete autonomy to select specific drivers based on verified credentials, genuine reviews, ratings, and vehicle compatibility rather than forced algorithmic allocation. |
| **O-2** | **Driver Empowerment** | Allow freelance drivers to set their availability, operate within their preferred base radius, negotiate prices transparently, and build a portable, immutable professional reputation. |
| **O-3** | **State Machine Integrity** | Enforce a deterministic, multi-step booking lifecycle (`requested` → `negotiating` → `accepted` → `in_progress` → `completed`) that guarantees schedule locks and prevents double-booking. |
| **O-4** | **Two-Party Trust** | Implement strict two-party confirmation handshakes for trip commencement and completion, ensuring safety concerns pause trip starts and safe arrival is confirmed by the customer before funds/duties finalize. |
| **O-5** | **Equitable Compensation** | Standardize a transparent central rate card while mandating non-waivable worker welfare protections, notably a mandatory ₹500/day daily food allowance paid by the customer for every duty day. |
| **O-6** | **Privacy Preservation** | Guarantee exact customer pickup address privacy, keeping precise coordinates and house numbers concealed from drivers until a booking request is formally accepted. |
| **O-7** | **Linguistic Accessibility** | Provide full, natural trilingual accessibility in English, Marathi (मराठी), and Hindi (हिंदी) across all user-facing interfaces, dialogs, and push notifications. |
| **O-8** | **Financial Transparency** | Deliver offline-capable monthly driver earnings summaries itemizing driving wages versus customer reimbursements with native PDF export and printing. |

### 3.3 Assumptions & Dependencies
1. **Vehicle Condition & Compliance:** The customer is legally and operationally responsible for ensuring the vehicle has valid registration (RC), active third-party motor insurance, valid Pollution Under Control (PUC) certification, and sufficient fuel.
2. **Offline Payment Execution in V1:** Version 1 (V1) focuses on discovery, booking state management, trust verification, and auditability. Financial settlements (cash, direct UPI, or advance deposit) are conducted directly peer-to-peer between customer and driver. Payment gateways and platform commission deductions are explicitly out of scope for V1.
3. **Connectivity:** Mobile internet (4G/5G/Wi-Fi) is required for real-time booking requests, negotiation, and Firestore synchronization. However, driver earnings and PDF generation must remain functional offline.

### 3.4 Measurable Success Criteria

```
+-----------------------------------------------------------------------------------+
|                            V1 SUCCESS METRICS                                     |
+------------------------------------+----------------------------------------------+
| Metric Description                 | Target Threshold                             |
+------------------------------------+----------------------------------------------+
| Booking State Machine Reliability  | 100% atomic schedule concurrency isolation    |
| Discovery Matching Radius          | Within 10.0 km straight-line distance        |
| Translation Coverage               | 0 missing keys across English, Marathi, Hindi|
| TypeScript Compilation Errors      | 0 errors (`npx tsc --noEmit`)                |
| Automated Test Suite Health        | 100% pass rate (320/320 Jest tests)          |
| Address Display Clarity            | 0 text overlap/clipping on physical devices  |
| Food Allowance Integrity           | Included exactly once per duty day           |
+------------------------------------+----------------------------------------------+
```

---

## 4. Problem Statement & Market Analysis

### 4.1 The Vehicle Owner's Dilemma (Customer Pain Points)
Urban and semi-urban vehicle owners regularly encounter scenarios where they cannot or prefer not to drive their own vehicles:
* **Exhausting Long-Distance Travel:** Driving 300+ km across challenging highways (e.g., Kolhapur to Mumbai, Pune, or Goa) induces acute fatigue, depriving families of enjoyable leisure.
* **Social Events & Nightlife:** Attending weddings, parties, or late-night social functions requires designated drivers to ensure road safety and compliance with drunk-driving laws.
* **Medical Limitations & Senior Mobility:** Elderly vehicle owners or individuals recovering from illness, surgery, or temporary injury require reliable personal transportation in the comfort of their familiar vehicle.
* **Congestion & Parking Stress:** Navigating high-density urban corridors and multi-story commercial parking lots wastes executive productivity.

**The Current Breakdown:** When seeking a driver, customers currently rely on informal word-of-mouth networks, neighborhood referrals, or WhatsApp groups. This results in:
1. **Severe Safety Risks:** Inability to verify whether the driver holds a genuine, unexpired Commercial or Transport Driving Licence.
2. **Zero Historical Accountability:** No access to verified ratings or track records of previous customer feedback.
3. **Unpredictable Price Gouging:** Arbitrary pricing demanded at the time of pickup without pre-agreed rate standards.
4. **No Show / Last-Minute Cancellations:** Informal drivers frequently cancel without warning, stranding families.

### 4.2 The Freelance Driver's Dilemma (Driver Pain Points)
Independent commercial and private drivers in regional India face significant structural barriers:
* **Ride-Hailing Asset Barriers:** Platforms like Uber and Ola require drivers to purchase, finance, and maintain expensive commercial vehicles, burdening them with crippling monthly vehicle EMIs, maintenance costs, and fuel price volatility.
* **Aggregator Exploitation:** Driver aggregators take 25% to 35% commissions on gross fares, penalize driver autonomy with algorithmic dispatching, and enforce arbitrary account deactivations without appeal.
* **Informal Underemployment:** Freelance drivers relying on local taxi stands or brokers face days of idle unbilled time, unpredictable payment defaults by private car owners, and lack of professional identity.

### 4.3 Market Matrix: Spare Driver vs. Alternatives

| Market Dimension | Informal Local Referrals | DriveU / DriverHire | Taxi / Cab Aggregators (Ola/Uber) | Spare Driver (This Platform) |
| :--- | :--- | :--- | :--- | :--- |
| **Vehicle Asset Source** | Customer's personal car | Customer's personal car | Driver / Fleet company car | **Customer's personal car** |
| **Driver Selection Method** | Random / Who answers phone | Opaque algorithmic dispatch | Opaque algorithmic dispatch | **Transparent customer choice from profiles** |
| **Driver Credentials** | Unverified / Blind trust | Central corporate screening | Platform background check | **Public DL & Govt ID verified by Admin** |
| **Driver Schedule Control** | Informal / Unreliable | Mandatory shift windows | High penalty for declines | **Complete driver schedule autonomy** |
| **Pricing Predictability** | Variable / Gouging | Predetermined hourly slabs | Dynamic surge pricing | **Transparent central rate card + Negotiation** |
| **Worker Welfare** | Ignored | Optional / Vague | Ignored | **Mandatory non-waivable ₹500/day food allowance** |
| **Platform Commission (V1)** | Informal broker cuts | 15% – 25% corporate fee | 20% – 30% gross cut | **0% Platform Fee in V1 (Peer-to-Peer)** |

---

## 5. Target Users & Personas

```mermaid
flowchart TD
    subgraph Users["Platform User Roles"]
        C["Customer (Vehicle Owner)"]
        D["Freelance Driver"]
        A["Platform Administrator"]
    end
    
    C -->|"Searches, compares & books"| APP["Spare Driver App"]
    D -->|"Manages availability & accepts trips"| APP
    A -->|"Audits verifications & rate cards"| APP
```

### 5.1 Persona 1: The Vehicle Owner (Customer)
* **Name:** Vikram Patil
* **Demographics:** 42 years old, Business Owner, resident of Tarabai Park, Kolhapur.
* **Vehicle:** Hyundai Creta (Personal SUV).
* **Use Case:** Frequent weekend business and family travel from Kolhapur to Pune and Mumbai; occasional social events.
* **Pain Points:** Wants to travel in the safety and luxury of his own car without enduring 6 hours of highway driving fatigue; anxious about entrusting his ₹18-lakh vehicle to an unknown, unvetted stranger.
* **Platform Needs:** Clear driver profile cards displaying verified government credentials, driving experience (e.g., "7 Years Experience"), average customer star rating, authentic past reviews, transparent rate breakdown, and guaranteed booking confirmation.

### 5.2 Persona 2: The Freelance Professional Driver
* **Name:** Sachin Jadhav
* **Demographics:** 34 years old, Professional Driver, resident of Rajarampuri, Kolhapur.
* **Licence Class:** Light Motor Vehicle (LMV-Transport / Commercial).
* **Experience:** 9 years driving manual and automatic sedans and SUVs across Western Maharashtra and Goa.
* **Pain Points:** Dislikes the oppressive debt of car loans required for Uber/Ola; tired of broker middlemen taking 20% cuts; needs flexible work that allows him to attend to his family farm during harvest.
* **Platform Needs:** Ability to register his home operating base, toggle availability on specific calendar dates, review customer pickup areas before accepting, receive guaranteed ₹500/day daily food allowance, and export monthly revenue statements for personal budgeting.

### 5.3 Persona 3: The Platform Administrator
* **Name:** Platform Compliance Officer (Admin)
* **Role:** Platform Integrity, Safety & System Settings Manager.
* **Responsibilities:**
  - Audits driver verification queues, inspecting uploaded Driving Licences and Government Identity cards (PAN, Voter ID, Passport).
  - Approves legitimate drivers (granting the `✓ VERIFIED` badge) or rejects non-compliant submissions with mandatory minimum 5-character rejection reasons.
  - Updates the platform central standard rate card (`system_settings/rate_card`) and reviews user misconduct reports.

---

## 6. Scope & Out-of-Scope Specifications

### 6.1 Confirmed In-Scope (Version 1 / Capstone Baseline)
* **Core Marketplace Discovery:**
  - Dynamic geospatial discovery of available freelance drivers within a **10.0 km straight-line radius** of customer pickup location.
  - Search location resolution via Google Places API (New) Autocomplete, GPS device location, and interactive map pin.
  - Driver profile comparison: rating, completed trip count, reliability percentage, years of experience, bio, and verification badge.
* **Deterministic Booking Lifecycle & Concurrency:**
  - Complete 5-state lifecycle: `requested` → `negotiating` → `accepted` → `in_progress` → `completed` (plus cancellation and rejection states).
  - Atomic schedule conflict prevention: overlapping booking requests across the same date/time window are systematically detected and blocked.
  - In-app interactive price negotiation chat allowing custom counter-offers.
* **Two-Party Handshake Confirmations:**
  - Driver-initiated arrival / start request followed by explicit customer confirmation before trip enters `in_progress`.
  - Customer safety concern reporting that instantly pauses trip start.
  - Driver-initiated completion request capturing odometer and toll reimbursements, followed by explicit customer safe-arrival confirmation.
* **Pricing & Worker Welfare Architecture:**
  - Standardized central rate card: ₹800/day Local, ₹1,000/day Outstation, ₹900/day Multi-day, ₹100/hr Overtime, ₹300 Night Allowance.
  - **Mandatory, non-waivable ₹500/day daily food allowance** included as an explicit line item for each duty day.
  - Automatic 20% advance calculation.
  - Immutable `rateCardSnapshot` stored on every booking document to protect historical price integrity against future rate updates.
* **Reputation & Review Engine:**
  - Strict review gating: reviews can ONLY be submitted by authenticated customers for bookings in `completed` status.
  - Duplicate review prevention ensuring exactly one review per booking.
  - Live atomic recalculation of driver aggregate rating, review count, and completed trip counter.
* **Driver Document Verification:**
  - Multi-document upload: Driving Licence (Front & Back) + Alternative Government ID (PAN, Voter ID, Passport).
  - Dedicated Admin Verification Queue with preview, approval, and detailed rejection reason logging.
  - Strict statutory exclusion of Aadhaar numbers to ensure compliance with Indian data privacy mandates.
* **Monthly Driver Revenue & Offline PDF Reporting:**
  - Native driver earnings screen filtering strictly `completed` trips for any selected month/year.
  - Clean accounting separation between base driver service earnings and customer reimbursements (food allowance + tolls).
  - Native Android PDF compilation (`PdfReportModule.kt`), file sharing via Android Intent, and direct system spooler printing.
* **Trilingual Localization & UI Polish:**
  - Full native language support for English, Marathi (मराठी), and Hindi (हिंदी).
  - Runtime `humanizeKey()` safety fallback ensuring raw camelCase/snake_case code identifiers never leak to user screens.
  - Responsive vertical `routeBlock` formatting preventing address clipping.

### 6.2 Confirmed Out-of-Scope (V1 Exclusions)
The following capabilities are deliberately and strictly excluded from the V1 implementation:
1. **In-App Payment Gateways & Escrow:** No Razorpay, Stripe, or Cashfree integration. Settlements occur peer-to-peer (cash or direct UPI).
2. **Platform Commission Deduction:** Platform charges 0% transaction fee in V1; gross agreed fare belongs entirely to the freelance driver.
3. **Live Turn-by-Turn GPS Vehicle Tracking:** The application tracks the driver's *registered operating base* for discovery and provides deep links to external Google Maps navigation, but does not run background GPS location polling of the customer's moving car.
4. **Automated Live DigiLocker API Calls:** The DigiLocker service layer (`digilockerService.ts`) is architecturally structured with session state machines and schema support, but live external API token exchange with Setu/DigiLocker is inactive pending commercial API credentials. Manual document upload is the active verification mechanism.
5. **Driver Insurance & Vehicle Warranty Guarantees:** The platform does not underwrite personal accident insurance or vehicular collision liability; standard motor vehicle insurance provided by the car owner governs road liability.

---

## 7. Business Requirements & Market Strategy

### 7.1 The Two-Sided Marketplace Dynamics
Spare Driver operates as a classic two-sided marketplace where value creation depends entirely on cross-side network effects:
* **Demand Side (Vehicle Owners):** Attracted by driver density, proximity, verified background checks, transparent standardized rates, and choice.
* **Supply Side (Freelance Drivers):** Attracted by steady trip volume, schedule autonomy, prompt direct peer-to-peer payment, respectful treatment, and guaranteed daily food allowances.

```mermaid
graph LR
    subgraph Marketplace["Spare Driver Two-Sided Marketplace"]
        C["Customers (Vehicle Owners)"] <-->|"Demand: Reliable Drivers"| P["Spare Driver Platform"]
        P <-->|"Supply: Autonomous Labor"| D["Freelance Drivers"]
    end
    
    C -.->|"Direct P2P Settlement + ₹500/day Food"| D
    P -->|"Trust Badges & Atomic State Locks"| C
    P -->|"Transparent Rate Card & Reputation"| D
```

### 7.2 The Disintermediation Risk & Structural Mitigations
A known existential threat to peer-to-peer service marketplaces is **disintermediation (platform leakage)**—where a customer and driver who meet through the platform exchange personal phone numbers and conduct all subsequent trips off-platform to avoid future friction or anticipated fees.

Spare Driver implements five deliberate structural mitigations in its core mechanics:
1. **Verifiable Portable Reputation:** Drivers cannot accrue verified trip counts, 5-star ratings, or elevate their platform reputation level through cash-in-hand off-platform trips. Every platform booking enhances their digital curriculum vitae.
2. **Atomic Schedule Conflict Prevention:** If a driver books offline, the platform has no record of the booking; their calendar remains open and they may receive conflicting requests or miss high-paying outstation bookings.
3. **Replacement Driver Discovery:** If a scheduled driver experiences a medical or family emergency, the Spare Driver platform provides automated one-tap replacement discovery (`ReplacementDriverDiscovery.tsx`) using original booking parameters—an emergency safety net impossible in direct offline hiring.
4. **Verified Reference Contacts:** High-reputation drivers benefit from customer reference quotes displayed on their public profiles with customer consent (`customerReferenceConsent`), proving sustained reliability to premium clients.
5. **Exact Address Privacy:** Exact customer residential addresses are hidden until formal acceptance, preventing unsolicited offline visits.

### 7.3 Strategic SWOT Analysis

```
+-----------------------------------------------------------------------------------------+
|                                    SWOT MATRIX                                          |
+---------------------------------------------------+-------------------------------------+
| STRENGTHS (Internal)                              | WEAKNESSES (Internal)               |
| - Zero fleet capital expenditure (asset-light)    | - No automated in-app payment escrow|
| - Standardized central rate card + ₹500/day food  | - Reliance on manual admin review   |
| - Deterministic 2-party confirmation handshakes   | - Discovery based on base location, |
| - Native trilingual support (EN, MR, HI)          |   not live moving vehicle GPS       |
| - Offline PDF earnings generation & printing      | - Early-stage supply density        |
+---------------------------------------------------+-------------------------------------+
| OPPORTUNITIES (External)                          | THREATS (External)                  |
| - Surging private vehicle sales in Tier 2/3 cities| - Disintermediation (off-platform)  |
| - High tourist/pilgrimage traffic in Kolhapur     | - Incumbent aggregator expansions   |
| - Expanding driver gig-economy workforce          | - Road accident liability disputes  |
| - B2B corporate driver hiring partnerships        | - Regulatory scrutiny on transport  |
+---------------------------------------------------+-------------------------------------+
```

### 7.4 Future Monetization Models (Post-V1 Roadmap)
While V1 is 100% free and unmonetized to foster initial market liquidity, the architecture is designed to support the following monetization avenues upon commercial launch:
1. **Customer Platform Convenience Fee:** A nominal fixed booking fee (e.g., ₹49 per accepted booking) charged to the customer for verification guarantee and replacement dispatch support.
2. **Driver Subscription / Lead Pass:** A monthly premium subscription (e.g., ₹299/month) for drivers granting prioritized discovery placement, verified gold badges, and unlimited booking acceptance.
3. **Enterprise Fleet Driver Dispatch:** B2B contracts with automobile dealerships, luxury hotels, and corporate travel desks for scheduled executive driver staffing.

---

## 8. User Journeys & End-to-End Workflows

### 8.1 Journey 1: Customer Driver Discovery & Booking Request

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant UI as Customer App
    participant LOC as LocationService
    participant DB as Cloud Firestore
    actor D as Driver

    C->>UI: Opens Search & selects Date, Time, Duration
    C->>LOC: Selects Pickup Location (Places Autocomplete / GPS)
    LOC-->>UI: Normalized Coordinates & Locality Area
    UI->>DB: Query verified drivers with baseLocation
    DB-->>UI: Drivers within 10 km straight-line radius
    UI-->>C: Display sorted Driver Cards (Rating, Exp, Base)
    C->>UI: Selects Driver Sachin Jadhav & taps "Book Driver"
    UI->>UI: Calculates Price (Rate Card Snapshot + Mandatory ₹500/day Food)
    C->>UI: Reviews Trip Breakdown & taps "Send Booking Request"
    UI->>DB: Atomic write: bookings/{id} (status: 'requested', rateCardSnapshot)
    UI->>DB: notifications/{id} (type: 'new_booking_request' -> Driver)
    DB-->>D: Push Notification: "New Booking Request Received"
    UI-->>C: Displays "Booking Request Sent" Confirmation Screen
```

### 8.2 Journey 2: Driver Acceptance & Atomic Schedule Locking

```mermaid
sequenceDiagram
    autonumber
    actor D as Driver
    participant UI as Driver App
    participant DB as Cloud Firestore
    actor C as Customer

    D->>UI: Opens "Requests" tab & selects pending booking
    UI-->>D: Displays Request Details (Locality Area visible, Exact Address hidden)
    D->>UI: Taps "Accept Booking"
    UI->>DB: runTransaction: Check schedule conflicts in 'blocks' collection
    alt Schedule Overlap Detected
        DB-->>UI: Transaction Abort: 'schedule_conflict'
        UI-->>D: Alert: "Driver already booked for this schedule window"
    else Schedule Available
        DB->>DB: Update bookings/{id}: status = 'accepted', agreedPrice set
        DB->>DB: Create blocks/{id}: type = 'BOOKED', driverId, date, time window
        DB->>DB: Create notifications/{id} -> Customer
        DB-->>UI: Transaction Commit Success
        UI-->>D: UI transitions to Accepted state; unlocks Exact Pickup Address & Navigation
        DB-->>C: Notification: "Driver Accepted Your Booking"
    end
```

### 8.3 Journey 3: Two-Party Trip Start & Safety Concern Protocol

```mermaid
sequenceDiagram
    autonumber
    actor D as Driver
    participant D_UI as Driver App
    participant DB as Cloud Firestore
    participant C_UI as Customer App
    actor C as Customer

    D->>D_UI: Arrives at customer location & taps "Driver Arrived / Request Start"
    D_UI->>DB: Transaction: update startConfirmation = {status: 'pending', requestedAt: now}
    DB-->>C_UI: Real-time Snapshot Update: Displays "Driver Has Arrived" Banner
    
    alt Customer Confirms Start (Happy Path)
        C->>C_UI: Taps "Confirm & Start Trip"
        C_UI->>DB: Transaction: update status = 'in_progress', startConfirmation.status = 'confirmed'
        DB-->>D_UI: Real-time update: Status = 'in_progress'
        D_UI-->>D: Shows active driving mode & customer contact
    else Customer Reports Safety Concern (Halt Path)
        C->>C_UI: Taps "⚠️ Report Safety Concern / Not with Driver"
        C_UI->>C_UI: Modal Prompt: Confirm Safety Concern
        C->>C_UI: Enters Concern Reason & confirms
        C_UI->>DB: Transaction: update startConfirmation.status = 'safety_concern', safetyConcernReported = true
        DB-->>D_UI: Real-time update: Banner "⚠️ Trip Start Paused for Safety Review"
        D_UI-->>D: Start button disabled; trip remains in 'accepted' (cannot transition to 'in_progress')
    end
```

### 8.4 Journey 4: Two-Party Trip Completion & Schedule Release

```mermaid
sequenceDiagram
    autonumber
    actor D as Driver
    participant D_UI as Driver App
    participant DB as Cloud Firestore
    participant C_UI as Customer App
    actor C as Customer

    D->>D_UI: Drops off customer & taps "Request Trip Completion"
    D_UI->>D_UI: Enters Odometer reading & Toll/Parking charges (if any)
    D_UI->>DB: Transaction: update completionConfirmation = {status: 'pending', details}
    DB-->>C_UI: Displays "Confirm Trip Completion" Modal
    C->>C_UI: Taps "Confirm Arrival & Finish Trip"
    C_UI->>DB: Transaction: update status = 'completed', completionConfirmation.status = 'confirmed'
    C_UI->>DB: Delete blocks/{id} matching bookingId (Schedule Released)
    DB-->>D_UI: Status = 'completed'; trip added to Monthly Earnings Report
    C_UI-->>C: Navigates automatically to "Write Review" Screen
```

---

## 9. Functional Requirements Catalogue

```
Catalogue Conventions:
- Requirement ID Format: FR-[MODULE]-[INDEX]
- Verification Status: VERIFIED IMPLEMENTED | IMPLEMENTED, NOT FULLY VERIFIED | PARTIALLY IMPLEMENTED | PLANNED
```

### 9.1 Module 1: Authentication & User Profiles (FR-AUTH)

#### FR-AUTH-01: Dual-Role Registration & Profile Creation
* **Description:** The system shall allow users to register with email and password, selecting either a 'customer' or 'driver' role.
* **User Role:** Customer, Driver.
* **Preconditions:** User is unauthenticated; valid email, password (min 6 characters), full name, and mobile number provided.
* **Expected Behavior:** Firebase Auth account created; user profile document initialized in Firestore `/users/{uid}` with `role`, `status: 'active'`, default rating, and zero completed trips.
* **Acceptance Criteria:** Driver accounts must be initialized with `verificationStatus: 'unverified'`. Privileged fields (`role`, `status`, `rating`) cannot be manipulated by client profile edits.
* **Dependencies:** `@react-native-firebase/auth`, `@react-native-firebase/firestore`, `AuthService.ts`.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/authService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/authService.ts#L18-L62), [`src/screens/auth/RegisterFormScreen.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/auth/RegisterFormScreen.tsx).
* **Known Limitations:** Phone OTP verification is handled via standard form inputs in V1; Firebase Phone Auth SMS gateway is optional.

#### FR-AUTH-02: Authenticated Session Persistence & Role Routing
* **Description:** The system shall automatically persist authenticated user tokens and navigate users directly to their respective role navigators (CustomerNavigator, DriverNavigator, AdminNavigator) upon application launch.
* **User Role:** Customer, Driver, Admin.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`App.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/App.tsx), verified live on Samsung Galaxy M17 5G and Redmi devices.

---

### 9.2 Module 2: Driver Discovery & Geospatial Search (FR-DISC)

#### FR-DISC-01: 10.0 km Straight-Line Proximity Filter
* **Description:** The system shall filter available drivers based on great-circle distance between customer pickup location and driver's registered operating base (`baseLocation`), enforcing a strict default threshold of **10.0 km**.
* **User Role:** Customer.
* **Preconditions:** Customer enters a valid pickup location with latitude and longitude; driver profile contains valid `baseLocation` coordinates.
* **Expected Behavior:** `approximateDistanceKm()` calculates the Haversine distance; `isWithinRadiusKm()` excludes any driver located > 10.0 km away.
* **Acceptance Criteria:** Drivers without valid coordinates or situated at 10.1 km must not appear in search results; distance displayed to customer must round cleanly (1 decimal under 10 km).
* **Dependencies:** `locationUtils.ts`, `DriverService.ts`, `TripRequirements.tsx`, `AvailableDrivers.tsx`.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/utils/locationUtils.ts#L48-L77`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/locationUtils.ts#L48-L77), [`__tests__/driverDiscoveryRadius.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/driverDiscoveryRadius.test.ts).
* **Known Limitations:** Proximity uses great-circle (straight-line) distance, not road network navigation distance.

#### FR-DISC-02: Google Places Autocomplete & Manual Fallback
* **Description:** The system shall provide search suggestions via Google Places API (New) web service, with automatic fallback to manual text entry if network fails or API keys are unconfigured.
* **User Role:** Customer.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/placesService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/placesService.ts), [`src/components/LocationPicker.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/components/LocationPicker.tsx).

---

### 9.3 Module 3: Booking State Machine & Schedule Locking (FR-BOOK)

#### FR-BOOK-01: Atomic Schedule Conflict Isolation
* **Description:** When a driver accepts a booking, the system shall execute an atomic Firestore transaction checking for existing `blocks` for that driver across the requested date and time window.
* **User Role:** Driver, Customer.
* **Preconditions:** Booking status is `requested` or `negotiating`.
* **Expected Behavior:** If no conflict exists, booking transitions to `accepted`, and a document is created in the `/blocks` collection locking the schedule. If overlapping blocks exist, transaction aborts with `schedule_conflict`.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/bookingService.ts#L612-L685`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/bookingService.ts#L612-L685), [`__tests__/atomicBookingAcceptance.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/atomicBookingAcceptance.test.ts).

#### FR-BOOK-02: In-App Price Negotiation
* **Description:** Customers and drivers shall be able to propose, counter, accept, or decline custom price offers prior to booking acceptance.
* **User Role:** Customer, Driver.
* **Expected Behavior:** Counter-proposals update `currentOffer` and append to `negotiationHistory`. Accepting an offer sets `agreedPrice` and marks status `accepted`.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/components/BookingChatModal.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/components/BookingChatModal.tsx), [`src/services/chatService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/chatService.ts).

---

### 9.4 Module 4: Two-Party Trip Confirmations (FR-CONF)

#### FR-CONF-01: Two-Party Trip Start Handshake
* **Description:** Trip start requires two independent actions: (1) Driver marks arrival/requests start, (2) Customer confirms arrival.
* **User Role:** Driver, Customer.
* **Preconditions:** Booking is in `accepted` status.
* **Expected Behavior:** Driver tap sets `startConfirmation = {status: 'pending', requestedBy: 'driver'}`. Trip transitions to `in_progress` ONLY when customer confirms.
* **Acceptance Criteria:** Neither driver nor customer can unilaterally force `in_progress` without the other party's participation.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/utils/bookingStateMachine.ts#L380-L423`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/bookingStateMachine.ts#L380-L423), verified live on Samsung M17 hardware.

#### FR-CONF-02: Safety Concern Trip Start Halt
* **Description:** If a customer reports a safety concern or indicates the driver is not present, trip start must be halted.
* **User Role:** Customer.
* **Expected Behavior:** Booking transitions `startConfirmation.status = 'safety_concern'`; start button is disabled; booking remains held in `accepted` for safety investigation.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/utils/bookingStateMachine.ts#L425-L451`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/bookingStateMachine.ts#L425-L451), [`__tests__/twoPartyTripConfirmation.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/twoPartyTripConfirmation.test.ts).

#### FR-CONF-03: Two-Party Trip Completion & Schedule Release
* **Description:** Driver requests completion (recording odometer/toll readings); customer confirms safe arrival.
* **Expected Behavior:** Booking transitions to `completed`; driver schedule lock document in `/blocks` is automatically deleted; review submission unlocks.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/bookingService.ts#L1013-L1100`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/bookingService.ts#L1013-L1100).

---

### 9.5 Module 5: Pricing & Mandatory Food Allowance (FR-PRICE)

#### FR-PRICE-01: Standard Rate Card Enforcement
* **Description:** Base pricing shall adhere strictly to central rate card parameters: Local ₹800/day, Outstation ₹1,000/day, Multi-day ₹900/day, Overtime ₹100/hr, Night Allowance ₹300/night.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/utils/pricingUtils.ts#L4-L29`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/pricingUtils.ts#L4-L29).

#### FR-PRICE-02: Mandatory ₹500 Daily Food Allowance
* **Description:** The system shall mandate a non-waivable ₹500/day food allowance paid by the customer for each driver duty day (`daysCount * 500`).
* **Acceptance Criteria:** Allowance appears as an explicit separate line item; cannot be unchecked or disabled; applied exactly once per day on multi-day bookings.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/utils/pricingUtils.ts#L102-L115`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/pricingUtils.ts#L102-L115), [`src/screens/customer/BookingReview.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/customer/BookingReview.tsx).

#### FR-PRICE-03: Rate Card Snapshot Immutability
* **Description:** Every booking document shall store a full `rateCardSnapshot: StandardRateCard`.
* **Expected Behavior:** Updating central platform rates in `system_settings/rate_card` does not retroactively alter the price of previously created or agreed bookings.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/bookingService.ts#L364`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/bookingService.ts#L364).

---

### 9.6 Module 6: Reviews & Reputation (FR-REV)

#### FR-REV-01: Verified Trip Review Gating & Duplicate Prevention
* **Description:** Reviews are strictly restricted to authenticated customers who completed a booking with the driver (`booking.status === 'completed'`).
* **Expected Behavior:** Exactly one review permitted per booking; duplicate submissions throw `already_reviewed`; creates review with `isVerifiedTrip: true` and updates driver's running average star rating and review count.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/services/reviewService.ts#L6-L79`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/reviewService.ts#L6-L79).

---

### 9.7 Module 7: Driver Verification & Administration (FR-VER / FR-ADM)

#### FR-VER-01: Multi-Document Driver Verification Submission
* **Description:** Drivers must upload Driving Licence (front & back) and alternative Government Photo ID (PAN, Voter ID, or Passport). Aadhaar numbers are strictly excluded.
* **Expected Behavior:** Files uploaded to Firebase Storage; metadata saved in `driverVerifications/{uid}/documents`; status marked `pending`.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/screens/driver/VerificationUI.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/driver/VerificationUI.tsx), [`src/services/driverService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/driverService.ts).

#### FR-ADM-01: Admin Verification Queue & Decision Logging
* **Description:** Admin reviews pending driver documents, inspects images, and executes Approval (`verificationStatus: 'verified'`) or Rejection (with mandatory >= 5 character reason).
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/screens/admin/VerificationQueue.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/admin/VerificationQueue.tsx), [`src/screens/admin/VerificationDetails.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/admin/VerificationDetails.tsx).

---

### 9.8 Module 8: Monthly Driver Earnings & PDF Reporting (FR-REP)

#### FR-REP-01: Monthly Earnings Calculation & PDF Generation
* **Description:** Drivers can view monthly itemized earnings for completed trips, separating driving fees from customer reimbursements (₹500/day food, tolls), and export a PDF report.
* **Expected Behavior:** Select month/year; filters `b.status === 'completed'`; invokes native Kotlin module `PdfReportModule.kt` to generate vector PDF, share via Android intent, or print via system print spooler.
* **Implementation Status:** **VERIFIED IMPLEMENTED**
* **Evidence Source:** [`src/screens/driver/MonthlyEarningsReport.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/screens/driver/MonthlyEarningsReport.tsx), [`src/utils/pdfReportGenerator.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/pdfReportGenerator.ts), [`android/app/src/main/java/com/sparedriver/PdfReportModule.kt`](file:///D:/apex-devlabs/SpareDriver-Expo/android/app/src/main/java/com/sparedriver/PdfReportModule.kt).

---

## 10. Business Rules & Pricing Specifications

### 10.1 Central Standard Rate Card Rules

```
+---------------------------------------------------------------------------------+
|                       CENTRAL RATE CARD SPECIFICATIONS                          |
+-----------------------------------+--------------------+------------------------+
| Parameter Name                    | Default Value      | Governing Rule / Logic |
+-----------------------------------+--------------------+------------------------+
| Local Daily Base Rate             | ₹800 / day         | Within city boundaries |
| Outstation Daily Base Rate        | ₹1,000 / day       | Beyond city boundaries |
| Multi-Day Discount Daily Rate     | ₹900 / day         | Applied when days > 1  |
| Standard Duty Duration            | 8 Hours / day      | Base working shift     |
| Overtime Hourly Rate              | ₹100 / hour        | Billed for hours > 8   |
| Night Travel Allowance            | ₹300 / night       | Triggered 22:00–06:00  |
| Mandatory Daily Food Allowance    | ₹500 / day         | Non-waivable per driver|
| Advance Deposit Standard          | 20% of total       | Calculated on booking  |
| Free Cancellation Window          | 24 Hours           | Before trip start time |
+-----------------------------------+--------------------+------------------------+
```

### 10.2 Formulaic Cost Computation Model

The indicative booking price $P_{\text{total}}$ is computed by the formula:

$$P_{\text{total}} = (R_{\text{daily}} \times N_{\text{days}}) + (A_{\text{food}} \times N_{\text{days}}) + (R_{\text{ot}} \times H_{\text{ot}}) + (A_{\text{night}} \times N_{\text{nights}})$$

Where:
* $R_{\text{daily}}$ = Daily base rate (₹800 local, ₹1,000 outstation, or ₹900 if $N_{\text{days}} > 1$).
* $N_{\text{days}}$ = Total duty days (minimum 1 day).
* $A_{\text{food}}$ = Mandatory daily food allowance (fixed at ₹500/day).
* $R_{\text{ot}}$ = Overtime rate per hour (₹100/hr).
* $H_{\text{ot}}$ = Hours worked beyond standard 8-hour duty.
* $A_{\text{night}}$ = Night allowance (₹300/night).
* $N_{\text{nights}}$ = Number of active duty nights between 22:00 and 06:00.

The advance deposit $P_{\text{adv}}$ is calculated as:
$$P_{\text{adv}} = \text{round}\left(\frac{P_{\text{total}} \times 20}{100}\right)$$

---

## 11. UI/UX & Localization Requirements

### 11.1 Trilingual Architecture
Spare Driver supports three official languages:
1. **English (`en`)** — Default technical and commercial interface language.
2. **Marathi (`mr`)** — Primary regional language for Maharashtra / Kolhapur operations.
3. **Hindi (`hi`)** — Secondary national language for pan-Indian accessibility.

* **Audit Status:** **439 total defined keys** in [`src/i18n/translations.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/i18n/translations.ts). Zero missing keys; zero untranslated entries.
* **Double-Safety Runtime Fallback:** If an undeclared key is ever requested, [`LanguageContext.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/context/LanguageContext.tsx) executes `humanizeKey()`:
  ```typescript
  function humanizeKey(rawKey: string): string {
    const spaced = rawKey.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_\-]+/g, ' ').trim();
    return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : rawKey;
  }
  ```
  This guarantees raw internal code identifiers (e.g. `tripStartedTitle`) **never** appear in user-facing dialogs.

### 11.2 Route Block & Layout Hierarchy
To accommodate long Indian addresses (e.g., `Kagal, Kolhapur, Maharashtra, India`), horizontal flex layouts were systematically replaced with a dedicated vertical `routeBlock`:
* **Visual Route Markers:** Green start dot (`#10B981`), continuous vertical hairline connector, and primary blue destination square (`#1E3A8A`).
* **Typography:** Bold uppercase category headers (`PICKUP LOCATION`, `DESTINATION LOCATION`) placed vertically *above* the full address text, formatted with `fontSize: 14` and `lineHeight: 19`.
* **Button Conciseness:** Eliminates multi-line text wrapping by using context-sensitive action labels (e.g., `💬 Chat & Negotiate Price` or `💬 Respond to Offer`).

---

## 12. Technical Architecture

### 12.1 High-Level Architectural Diagram

```mermaid
graph TD
    subgraph ClientLayer["Mobile Client (Expo SDK 57 / React Native 0.86)"]
        UI["UI Screens (Customer, Driver, Admin)"]
        CTX["Contexts (LanguageContext, ThemeContext)"]
        SVC["Service Layer (Booking, Driver, Review, Places, RateCard)"]
        UTILS["Pure Utilities (BookingStateMachine, PricingUtils, LocationUtils)"]
        KOTLIN["Native Android Kotlin Modules (PdfReportModule)"]
    end

    subgraph FirebaseLayer["Backend Services (Google Cloud / Firebase)"]
        AUTH["Firebase Authentication (Email / Password)"]
        FS["Cloud Firestore (Real-Time NoSQL Database)"]
        STORAGE["Firebase Cloud Storage (Verification Documents)"]
        FUNCS["Cloud Functions v2 (Callable Endpoints - Un-deployed)"]
    end

    subgraph ExternalAPIs["External Platform Services"]
        GMAPS["Google Maps SDK for Android"]
        PLACES["Google Places API (New) Web Service"]
        SETU["Setu / DigiLocker Gateway (Architecture Stub)"]
    end

    UI --> CTX
    UI --> SVC
    SVC --> UTILS
    SVC --> AUTH
    SVC --> FS
    SVC --> STORAGE
    SVC --> PLACES
    UI --> GMAPS
    SVC --> KOTLIN
    FUNCS -.-> FS
    SVC -.-> SETU
```

### 12.2 Repository Directory Structure

```
D:\apex-devlabs\SpareDriver-Expo/
├── android/                        # Android Native Project (Gradle, Kotlin, Manifest)
│   └── app/src/main/java/com/sparedriver/
│       ├── MainActivity.kt         # Main React Native Activity
│       ├── MainApplication.kt      # Package Registration
│       ├── PdfReportModule.kt      # Native Android PDF Generation & Sharing
│       └── PdfReportPackage.kt     # React Native Package Wrapper
├── assets/                         # Icons, Splash Screens, Static Images
├── functions/                      # Cloud Functions v2 (TypeScript Source & Compiled Lib)
│   ├── src/
│   │   ├── bookingHandlers.ts      # Atomic acceptance & negotiation server handlers
│   │   └── index.ts                # Callable function entry points (NOT DEPLOYED)
│   └── package.json
├── src/
│   ├── components/                 # Reusable UI Components (DriverCard, LocationPicker, etc.)
│   ├── context/                    # React Contexts (LanguageContext, ThemeContext)
│   ├── i18n/                       # Localization Dictionary (translations.ts - 439 keys)
│   ├── navigation/                 # Navigation Stacks (Customer, Driver, Admin, Root)
│   ├── screens/
│   │   ├── admin/                  # Admin Screens (Queue, Details, RateCard, Stats)
│   │   ├── auth/                   # Auth Screens (Login, RegisterRole, RegisterForm)
│   │   ├── customer/               # Customer Screens (Home, Discovery, BookingDetails, etc.)
│   │   └── driver/                 # Driver Screens (Home, Requests, Details, MonthlyEarnings)
│   ├── services/                   # Backend Integration Services (Firestore, Storage, Places)
│   ├── theme/                      # Styling, Colors, Spacing, Typography Tokens
│   ├── types/                      # TypeScript Global Interfaces & Enums (index.ts)
│   └── utils/                      # Pure Business Logic (pricingUtils, bookingStateMachine)
├── __tests__/                      # Automated Jest Test Suites (22 suites, 320 tests)
├── firestore.rules                 # Proposed Firestore Security Rules (NOT DEPLOYED)
├── storage.rules                   # Proposed Storage Security Rules (NOT DEPLOYED)
├── app.json                        # Expo Application Manifest Configuration
└── package.json                    # Project Dependencies & Scripts
```

---

## 13. Database Schema & Data Models (Cloud Firestore)

### 13.1 Collection Overview

```
Firestore Root
├── /users/{uid}                    # Customer, Driver & Admin Base Profiles
├── /bookings/{bookingId}           # Master Booking Lifecycle Records
│   └── /private/trip               # Confidential Pickup & Destination Coordinates
├── /driverVerifications/{uid}      # Driver Document Metadata & Verification State
├── /reviews/{reviewId}             # Trip-Verified Customer Feedback
├── /blocks/{blockId}               # Atomic Driver Calendar Schedule Locks
├── /system_settings/rate_card      # Platform Standard Pricing Configuration
│   └── /history/{versionId}        # Audit Trail of Rate Card Revisions
├── /notifications/{notifId}        # In-App User Alerts & Deep-Link Metadata
└── /reports/{reportId}             # User Misconduct & Incident Reports
```

### 13.2 Detailed Entity Data Dictionaries

#### Entity 1: `users/{uid}`
* **Purpose:** Stores core identity, contact information, role, and aggregate reputation metrics.
* **Access Rules:** Readable by authenticated users; updates restricted to own non-privileged fields.

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique User ID matching Firebase Auth UID. |
| `email` | `string` | Account email address. |
| `name` | `string` | Full name of the user. |
| `phone` | `string` | Contact phone number. |
| `role` | `'customer' \| 'driver' \| 'admin'` | System authorization role. |
| `status` | `'active' \| 'suspended'` | Account standing. |
| `rating` | `number` | Aggregate average star rating (1.0 to 5.0). |
| `completedTrips` | `number` | Count of successfully completed trips. |
| `reviewCount` | `number` | Count of customer reviews received (drivers). |
| `verificationStatus` | `'unverified' \| 'pending' \| 'verified' \| 'rejected'` | Driver credential verification status. |
| `baseLocation` | `TripLocation` | Driver registered home operating base coordinates. |
| `experienceYears` | `number` | Self-reported driving experience in years. |

#### Entity 2: `bookings/{bookingId}`
* **Purpose:** Master document governing the trip lifecycle, pricing snapshot, and confirmation handshakes.

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique booking identifier. |
| `customerId` | `string` | UID of the booking customer. |
| `driverId` | `string` | UID of the assigned driver. |
| `status` | `BookingStatus` | Lifecycle state: `requested`, `negotiating`, `accepted`, `in_progress`, `completed`, `cancelled_by_customer`, `cancelled_by_driver`, `rejected`. |
| `tripType` | `'local' \| 'outstation'` | Scope of trip. |
| `date` / `startDate` | `string` | Service start date (`YYYY-MM-DD`). |
| `endDate` | `string` (optional) | Multi-day completion date. |
| `startTime` | `string` | Scheduled pickup time (e.g., `09:00 AM`). |
| `durationHours` | `number` | Estimated duty duration in hours. |
| `daysCount` | `number` | Calendar days (minimum 1). |
| `pickupArea` | `string` | Locality area safe to show before acceptance. |
| `destinationArea` | `string` | Destination locality area. |
| `hasPrivateTripDetails` | `boolean` | Indicates exact coordinates reside in subcollection. |
| `indicativePrice` | `number` | System estimated fare at booking creation. |
| `agreedPrice` | `number` | Final binding service fare accepted by both parties. |
| `foodAllowanceAmount`| `number` | Mandatory daily food allowance total (`daysCount * 500`). |
| `rateCardSnapshot` | `StandardRateCard` | Frozen copy of platform rate card at request time. |
| `startConfirmation` | `TripConfirmationAudit` | Audit object tracking two-party start handshake. |
| `completionConfirmation` | `TripConfirmationAudit` | Audit object tracking two-party completion handshake. |
| `safetyConcernReported` | `boolean` | Flag indicating customer halted trip start. |

#### Entity 3: `bookings/{bookingId}/private/trip`
* **Purpose:** Confidential subcollection storing exact house numbers, landmarks, and high-precision GPS coordinates.
* **Privacy Guard:** Accessible to customer and admin at all times; unlocked for the assigned driver **only after** booking status transitions to `accepted`.

---

## 14. External Integrations & Native Modules

### 14.1 Google Maps & Places Platform
* **Google Places API (New) Web Service:** Utilized for place autocomplete and address detail geocoding. Requests include the `X-Goog-Api-Key`, `X-Android-Package` (`com.sparedriver`), and SHA-1 certificate fingerprint headers for security.
* **Native Google Maps SDK for Android (`react-native-maps`):** Renders interactive map pins and route markers. Uses Kolhapur city center (`16.7050° N, 74.2433° E`) as default fallback camera target.
* **Deep Linking Navigation:** Invokes native Google Maps turn-by-turn navigation via keyless deep-link intent `https://www.google.com/maps/search/?api=1&query={lat,lng}`.

### 14.2 Native Android Kotlin PDF Module (`PdfReportModule.kt`)
* **Technology:** Android Native Vector Graphics & Printing Framework (`android.graphics.pdf.PdfDocument`, `android.print.PrintManager`).
* **Capabilities:**
  - Generates formal vector PDF receipts titled *"Monthly Driver Earnings & Revenue Summary"*.
  - Itemizes driving fees versus customer reimbursements (₹500/day food and tolls).
  - Triggers native Android file sharing chooser (`ACTION_SEND`) via FileProvider.
  - Spools document directly to local Wi-Fi / Bluetooth printers via Android Print Framework.

### 14.3 Setu / DigiLocker Integration Status
* **Status:** **Architecture Stub / Pending Production Credentials**.
* **Reality:** The project contains full session models (`DigiLockerSession`, `DigiLockerDocument`) and error handlers in [`digilockerService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/digilockerService.ts). However, because live enterprise DigiLocker sandbox keys (`SETU_CLIENT_ID`, `SETU_CLIENT_SECRET`) require commercial corporate registration, the live system gracefully defaults to manual document verification.

---

## 15. Security, Privacy & Compliance Audit

### 15.1 Architectural Security Gap: Client vs. Server Enforcement

> [!WARNING] CRITICAL SECURITY AUDIT FINDING
> **Proposed vs. Deployed Rules:** The repository contains comprehensive, production-grade security rules in [`firestore.rules`](file:///D:/apex-devlabs/SpareDriver-Expo/firestore.rules) and [`storage.rules`](file:///D:/apex-devlabs/SpareDriver-Expo/storage.rules), as well as compiled callable Cloud Functions in `functions/lib/`.
> **However, these rules and Cloud Functions are NOT YET DEPLOYED to the live Firebase production project.**

```
+-----------------------------------------------------------------------------------------+
|                               SECURITY STATUS MATRIX                                    |
+------------------------------------+-----------------------+----------------------------+
| Security Dimension                 | Source Code / Client  | Live Production Backend    |
+------------------------------------+-----------------------+----------------------------+
| Role-Based Route Navigation        | Enforced via React Nav| Client token verification  |
| Atomic Booking Concurrency Locks   | Enforced via Firestore| Vulnerable to direct SDK   |
|                                    | runTransaction()      | unauthorized writes        |
| Two-Party Start/Completion Guard   | Enforced via Pure     | Vulnerable to direct write |
|                                    | State Machine logic   | if rules allow write       |
| Exact Pickup Location Privacy      | Concealed in UI until | Enforced via subcollection |
|                                    | status == 'accepted'  | when rules deployed        |
| Driver Verification File Access    | Restricted in UI      | Storage bucket open/eval   |
+------------------------------------+-----------------------+----------------------------+
```

### 15.2 Mandatory Security Deployment Checklist (Pre-Commercial Launch)
Before deploying Spare Driver in a commercial production environment, the following actions must be executed:
1. Deploy `firestore.rules` using Firebase CLI (`firebase deploy --only firestore:rules`).
2. Deploy `storage.rules` to enforce document size (<= 5MB) and mime-type restrictions.
3. Deploy Cloud Functions (`firebase deploy --only functions`) and update client `bookingService.ts` to route booking acceptance through `acceptBookingAtStandardPrice` rather than direct client writes.
4. Restrict Google Cloud API keys with HTTP referrer and Android SHA-1 package restrictions.

---

## 16. Non-Functional Requirements (NFRs)

* **NFR-PERF-01 (Discovery Latency):** Geospatial distance calculations and driver filtering within 10 km shall execute in under 150 milliseconds on modern mid-range Android devices.
* **NFR-REL-01 (Offline Resilience):** The application shall not crash when network connectivity is lost. Unconnected operations shall present readable error banners and allow offline review of cached booking histories and monthly earnings.
* **NFR-SEC-01 (Aadhaar Exclusion):** In compliance with the Aadhaar Act (2016) and Indian privacy standards, the system shall never request, accept, or store 12-digit Aadhaar numbers.
* **NFR-COMPAT-01 (Android Compatibility):** The release APK must compile under Android SDK 37 (target SDK 36) and execute flawlessly on devices running Android 8.0 (Oreo) through Android 16.
* **NFR-I18N-01 (Zero Raw Identifier Leakage):** 100% of user-facing UI labels, alert dialogs, and notifications must be localized; raw camelCase code identifiers must never be displayed to users.

---

## 17. Testing & Quality Assurance Summary

### 17.1 Automated Jest Testing Suite
* **Total Test Suites:** **22 passed, 22 total (100% passing)**.
* **Total Automated Tests:** **320 passed, 320 total (100% passing)**.
* **Key Test Suites & Scenarios Covered:**
  - `__tests__/atomicBookingAcceptance.test.ts`: Verifies concurrent booking acceptance race conditions and schedule-conflict rollback.
  - `__tests__/twoPartyTripConfirmation.test.ts`: Validates that neither driver nor customer can bypass two-party start and completion confirmations, and verifies safety halt behavior.
  - `__tests__/translationAndUIQuality.test.ts`: Scans all 439 translation keys across English, Marathi, and Hindi, verifying non-empty strings and checking `humanizeKey()` fallback.
  - `__tests__/driverDiscoveryRadius.test.ts`: Tests Haversine distance computations across boundary coordinates (e.g., 9.9 km included, 10.1 km excluded).
  - `__tests__/monthlyDriverRevenueReport.test.ts`: Confirms accurate accounting separation between base driver fare and ₹500/day food reimbursement.

### 17.2 Physical Hardware Device Verification
Testing was conducted on two distinct physical Android devices connected via ADB:

| Target Device | Model Number | Hardware Specs | Verified Capabilities |
| :--- | :--- | :--- | :--- |
| **Samsung Galaxy M17 5G** | `SM-M176B` (Serial: `RZGL712NHFB`) | Android 16 (SDK 36), Exynos 1330 | Full driver trip completion dialog, Marathi localization toggle, vertical routeBlock layout, PDF generation & share intent. |
| **Redmi 13C / 5G** | `2406ERN9CI` (Serial: `bb417a50`) | Android 16 (SDK 36), MediaTek Dimensity | Clean installation of release APK, successful auto-login session restore, verified driver dashboard rendering for Sachin Jadhav. |

---

## 18. Mandatory Implementation Status Matrix

| Feature | Intended Behavior | Evidence Found | Status | Known Limitations | Next Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Email/Password Auth** | Register & login customers and drivers with role-based routing | `authService.ts`, `RegisterFormScreen.tsx` | **VERIFIED IMPLEMENTED** | Phone OTP is form-based in V1 | Add live Firebase SMS OTP |
| **10 km Discovery Radius** | Filter drivers within 10 km straight-line radius of pickup | `locationUtils.ts#L69`, `driverDiscoveryRadius.test.ts` | **VERIFIED IMPLEMENTED** | Great-circle distance, not road distance | Add Google Distance Matrix API |
| **Atomic Schedule Lock** | Prevent overlapping bookings for same driver schedule window | `bookingService.ts#L612`, `atomicBookingAcceptance.test.ts` | **VERIFIED IMPLEMENTED** | Client transaction; Cloud Function undeployed | Deploy backend Cloud Function |
| **Two-Party Trip Start** | Driver requests start → Customer confirms → `in_progress` | `bookingStateMachine.ts#L380`, verified on M17 device | **VERIFIED IMPLEMENTED** | Server-side rule undeployed | Deploy `firestore.rules` |
| **Safety Concern Halt** | Customer reports safety concern; halts trip start | `bookingStateMachine.ts#L425`, `BookingDetails.tsx` | **VERIFIED IMPLEMENTED** | Admin manual resolution required | Build admin safety resolution UI |
| **Two-Party Completion** | Driver requests completion → Customer confirms → `completed` | `bookingStateMachine.ts#L480`, verified on M17 device | **VERIFIED IMPLEMENTED** | Server-side rule undeployed | Deploy `firestore.rules` |
| **Mandatory ₹500 Food** | Non-waivable ₹500/day food allowance line item | `pricingUtils.ts#L102`, `BookingReview.tsx` | **VERIFIED IMPLEMENTED** | Older code comments said ₹200 (resolved) | Clean legacy doc comments |
| **Immutable Rate Card** | Store `rateCardSnapshot` on every booking | `bookingService.ts#L364`, `RateCardService.ts` | **VERIFIED IMPLEMENTED** | None | Maintain snapshot schema |
| **Trip-Verified Reviews** | Reviews allowed only on completed trips; no duplicates | `reviewService.ts#L6`, verified in test suite | **VERIFIED IMPLEMENTED** | Reviews restricted to customer -> driver | Add driver -> customer review |
| **Manual Verification** | Upload DL & Govt ID; admin approves/rejects | `VerificationUI.tsx`, `VerificationQueue.tsx` | **VERIFIED IMPLEMENTED** | Storage rules not deployed in production | Deploy `storage.rules` |
| **DigiLocker Integration**| Automated KYC via Govt DigiLocker / Setu gateway | `digilockerService.ts` (Session state machine) | **PARTIALLY IMPLEMENTED** | Live Setu credentials missing | Acquire enterprise Setu API keys |
| **Monthly Revenue PDF** | Calculate monthly driver earnings & export vector PDF | `MonthlyEarningsReport.tsx`, `PdfReportModule.kt` | **VERIFIED IMPLEMENTED** | Android only (Kotlin native module) | Implement iOS PDF bridge |
| **Trilingual Support** | English, Marathi, Hindi with runtime key humanizer | `translations.ts` (439 keys), `LanguageContext.tsx` | **VERIFIED IMPLEMENTED** | None | Maintain 100% key parity |
| **In-App Payments** | Online credit card/UPI escrow payment gateway | No payment SDKs in `package.json` | **NOT IMPLEMENTED** | Strictly out of V1 scope | Plan Razorpay integration for V2 |
| **Live Vehicle Tracking**| Real-time background GPS tracking of moving car | Foreground location only in `app.json` | **NOT IMPLEMENTED** | Strictly out of V1 scope | Implement background GPS tracking |

---

## 19. Known Issues & Unresolved Technical Decisions

1. **Firestore & Storage Rules Deployment Gap:** As identified in Section 15, `firestore.rules` and `storage.rules` are fully drafted and tested in emulator, but remain un-deployed to Firebase Cloud production.
2. **Comment Discrepancy in Pricing Utilities:** In [`src/utils/pricingUtils.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/pricingUtils.ts#L187), a legacy docstring comment mentions *"Platform standard food allowance: ₹200/day"*, while the active runtime code and `DEFAULT_STANDARD_RATE_CARD` strictly enforce ₹500/day. The runtime behavior is correct; the legacy comment requires cleanup.
3. **Xiaomi / Redmi ADB Injection Permission:** On Xiaomi/MIUI devices (such as the verified Redmi `2406ERN9CI`), running `adb shell input tap` throws a `SecurityException` unless the user manually toggles "USB debugging (Security settings)" in MIUI Developer options. This does not affect user touch interactions on the physical glass, which function perfectly.

---

## 20. Future Product Roadmap

```mermaid
timeline
    title Spare Driver Engineering Roadmap
    section V1.0 (Current)
        Core Marketplace Discovery : 10 km straight-line radius
        Deterministic State Machine : Schedule concurrency locks
        Two-Party Handshakes : Start & completion confirmations
        Worker Welfare : Mandatory ₹500/day food allowance
        Reporting & I18N : Monthly PDF reports & Trilingual UI
    section V2.0 (Commercial Pilot)
        Backend Hardening : Deploy Firestore rules & Cloud Functions
        Monetization & Escrow : Razorpay / Cashfree UPI integration
        Automated KYC : Production Setu / DigiLocker integration
        Navigation Enhancement : Google Distance Matrix road routing
    section V3.0 (Scale & Enterprise)
        Safety Suite : In-app SOS button & live telemetry monitoring
        AI Optimization : Predictive demand matching & smart rate suggestions
        Regional Expansion : Expansion across Maharashtra, Goa, and Karnataka
```

---

## 21. Academic Research Context & Literature Review Support

This Master PRD serves as core foundational material for the final-year diploma academic project report. Below are the key research themes, academic questions, and research methodologies relevant to Spare Driver:

### 21.1 Academic Research Themes

1. **Location-Based Services (LBS) & Geospatial Matching:**
   - *Relevance:* Investigates the efficiency of great-circle (Haversine) indexing versus road-network routing algorithms in local on-demand service dispatching.
   - *Academic Questions:* What is the computational trade-off between client-side Haversine filtering and server-side spatial database indexing (e.g., Geohashes, PostGIS) in resource-constrained mobile environments?
2. **Two-Sided Platform Economics & Labor Welfare:**
   - *Relevance:* Analyzes platform disintermediation (leakage) in decentralized gig-economy marketplaces and the economic impact of non-waivable worker welfare mandates (such as mandatory food allowances).
   - *Academic Questions:* How does the structural inclusion of non-negotiable living allowances impact transaction completion rates and driver platform retention in informal transport sectors?
3. **Decentralized Trust & Two-Party Consensus Mechanisms:**
   - *Relevance:* Evaluates two-party confirmation handshakes as a non-cryptographic consensus protocol for verifying physical service delivery before state transitions.
   - *Academic Questions:* To what extent do bilateral physical confirmation handshakes reduce billing disputes and false completion claims in gig-economy marketplaces?
4. **Digital Identity & Privacy-Preserving Verification:**
   - *Relevance:* Explores sovereign identity verification frameworks (India Stack / DigiLocker) while maintaining strict statutory compliance and consumer data minimization (e.g., concealing exact residential pickup addresses prior to contract formation).
   - *Academic Questions:* How can mobile application architectures achieve high trust in user credentials while minimizing the exposure of Personally Identifiable Information (PII) to counterparties?

---

## 22. Technical & Business Glossary

* **Freelance Driver:** An independent professional driver who offers driving labor on demand, retaining autonomy over work schedules and accepting bookings on a peer-to-peer basis.
* **Vehicle Owner (Customer):** An individual who owns or has legal custody of a motor vehicle and hires an independent driver to operate their personal vehicle.
* **Two-Party Confirmation Handshake:** A state transition protocol requiring an action initiated by one party (e.g., driver marks arrival) and an explicit counter-confirmation by the second party (customer confirms boarding) before the system updates lifecycle state.
* **Central Rate Card:** A system-level pricing document maintained in Firestore (`system_settings/rate_card`) defining baseline hourly, daily, overtime, and allowance rates.
* **Rate Card Snapshot:** An immutable copy of the active central rate card stored directly within a booking document at the moment of request creation, insulating historical records from future platform rate changes.
* **Schedule Lock (`blocks`):** A Firestore document asserting that a specific driver is unavailable during a designated time window, preventing concurrent overlapping booking acceptances.
* **Disintermediation:** The tendency of marketplace participants to bypass the platform after initial introduction to avoid platform oversight, fees, or operational friction.
* **Operating Base (`baseLocation`):** The registered geographical coordinates (latitude and longitude) of a driver's home or primary staging area used for proximity discovery.
* **Great-Circle Distance:** The shortest distance between two points on the surface of a sphere, computed via the Haversine mathematical formula.

---

## 23. Evidence, Repository References & Test Citations

1. **Source Code References:**
   - Pricing Formulas & Mandatory Food Allowance: [`src/utils/pricingUtils.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/pricingUtils.ts)
   - Booking State Machine & Two-Party Transitions: [`src/utils/bookingStateMachine.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/bookingStateMachine.ts)
   - Booking Lifecycle & Firestore Transactions: [`src/services/bookingService.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/services/bookingService.ts)
   - Geospatial Proximity & Address Privacy: [`src/utils/locationUtils.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/utils/locationUtils.ts)
   - Trilingual Translation Dictionary (439 Keys): [`src/i18n/translations.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/src/i18n/translations.ts)
   - Runtime Key Humanizer & Context: [`src/context/LanguageContext.tsx`](file:///D:/apex-devlabs/SpareDriver-Expo/src/context/LanguageContext.tsx)
   - Native Android PDF Report Module: [`android/app/src/main/java/com/sparedriver/PdfReportModule.kt`](file:///D:/apex-devlabs/SpareDriver-Expo/android/app/src/main/java/com/sparedriver/PdfReportModule.kt)
   - Proposed Firestore Rules: [`firestore.rules`](file:///D:/apex-devlabs/SpareDriver-Expo/firestore.rules)
   - Proposed Storage Rules: [`storage.rules`](file:///D:/apex-devlabs/SpareDriver-Expo/storage.rules)
   - Callable Cloud Functions: [`functions/src/index.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/functions/src/index.ts)
2. **Automated Test Evidence:**
   - 22 passing test suites, 320 passing tests via `npm test` across `D:\apex-devlabs\SpareDriver-Expo`.
   - Dedicated translation quality regression suite: [`__tests__/translationAndUIQuality.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/translationAndUIQuality.test.ts).
   - Atomic acceptance concurrency test suite: [`__tests__/atomicBookingAcceptance.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/atomicBookingAcceptance.test.ts).
   - Two-party trip confirmation test suite: [`__tests__/twoPartyTripConfirmation.test.ts`](file:///D:/apex-devlabs/SpareDriver-Expo/__tests__/twoPartyTripConfirmation.test.ts).
3. **Physical Device Verification Records:**
   - Samsung Galaxy M17 5G (`SM-M176B`, Serial: `RZGL712NHFB`): Release APK install, trip completion dialog verification, Marathi switch verification.
   - Redmi 13C / 5G (`2406ERN9CI`, Serial: `bb417a50`): Release APK install, driver session dashboard verification.
