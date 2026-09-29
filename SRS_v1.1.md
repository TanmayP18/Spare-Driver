# Spare Driver — Software Requirements Specification (SRS)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Project Name** | Spare Driver |
| **Project Title** | Spare Driver – Freelance Driver Hiring and Booking Application |
| **Document Type** | Software Requirements Specification (SRS) |
| **Version** | 1.1 |
| **Date** | 29 September 2026 |
| **Team Members** | TBD — To be listed when team composition is finalized |
| **Prepared By** | Project Architecture Lead |

### Purpose of This Document

This SRS is the **single source of truth** for what the Spare Driver application does, how it works, and what rules it follows. Every team member — whether working on design, development, testing, or documentation — should use this document as their primary reference.

This document:
- Describes what we are building and why
- Lists every feature the application supports in Version 1 (V1)
- Defines the business rules that govern how the application behaves
- Specifies the technology stack and architecture
- Describes the database structure
- Documents security and privacy requirements
- Lists use cases, user flows, and edge cases
- Provides the foundation for UI design, development, testing, and the final project report

> **Important:** If something in this document says "TBD" (To Be Decided), it means that decision has been intentionally deferred to a later development phase. Do not assume a value — ask the project lead.

---

## 2. Project Overview

### What Is Spare Driver?

Spare Driver is a **mobile application** that connects two types of users:

1. **Customers** — people who have their own vehicle (car) but need a temporary driver
2. **Freelance Drivers** — independent professional drivers who want flexible driving work

The simplest way to understand Spare Driver is:

> **"Upwork or Fiverr, but for freelance drivers."**

Just like Upwork connects clients with freelance developers, Spare Driver connects vehicle owners with freelance drivers. The customer browses available drivers, compares their profiles, experience, ratings, and rates, then sends a booking request. The driver reviews the request and decides whether to accept or reject it.

### V1 / MVP vs. Commercial Production

It is crucial to distinguish between the **Version 1 (V1) / Minimum Viable Product (MVP)** and a future commercial platform:
* **V1 / MVP:** Built as an academic capstone engineering project, this version focuses on establishing the core technical mechanics of a structured digital marketplace, robust backend enforcement (rules, state machines), AI integrations, and the foundational user experience. It explicitly avoids high-friction commercial features like payment gateways.
* **Future Commercial Platform:** A production-ready business venture would require extensive legal frameworks, automated KYC infrastructure (e.g., Aadhaar APIs), payment gateways, escrow/refund management, and platform monetization (commissions). These are **strictly out of scope for V1**.

### What Problem Does It Solve?

Currently, when someone needs a temporary driver for their own vehicle, they rely on:
- Personal contacts or friends/relatives
- Word-of-mouth recommendations
- Local driver networks found through phone calls or messages
- Existing apps like DriveU or DriverHire (which typically assign drivers automatically rather than giving the customer a choice)

These methods have problems:
- **No structured comparison** — you cannot easily compare multiple drivers
- **No verified information** — you do not know the driver's background, ratings, or reliability
- **No transparency** — pricing and availability are unclear
- **No accountability** — there is no reputation system to track driver reliability
- **Limited choice** — most platforms assign a driver rather than letting the customer choose

Spare Driver solves these problems by creating a **structured digital marketplace**.

---

## 3. Problem Statement & Market Validation

### Problem Statement

Vehicle owners frequently need temporary drivers for various situations — family events, outstation trips, business travel, health limitations, or simply not wanting to drive on a particular day. Currently, finding a reliable, verified temporary driver is difficult. The process is informal, lacks transparency, and provides no way to verify a driver's background, compare options, or hold anyone accountable.

**Spare Driver** addresses this by providing a structured digital marketplace where customers can discover, compare, and hire freelance drivers based on verified profiles, ratings, reviews, experience, and availability — while drivers can build a professional reputation and find flexible work independently.

### Market Validation

The concept for Spare Driver was validated through direct engagement with the target audience:
* **Customer Surveys:** Vehicle owners indicated a strong preference for choosing their own driver based on transparent ratings and reviews, rather than having a random driver assigned by an algorithm.
* **Freelance Driver Interviews:** Independent drivers expressed a need for a platform where they could build their own reputation, display their experience, and have flexibility over their schedule and rates, rather than being anonymous employees of a ride-hailing company.
* **Initial Validation Location:** Field research and validation were initially conducted in **Kolhapur**. Note that Kolhapur served as the real-world validation ground for the concept; it is *not* a technical limitation of the product, which is designed to operate seamlessly across any city.

---

## 4. Project Objectives

| # | Objective |
|---|---|
| O-1 | Create a mobile application where customers can find and hire freelance drivers for their own vehicles |
| O-2 | Enable drivers to create professional profiles, manage availability, set rates, and build reputation |
| O-3 | Implement a booking system with clear lifecycle management (request → accept → complete → review) |
| O-4 | Build a multi-factor reputation system that fairly ranks drivers based on ratings, reliability, experience, and verification |
| O-5 | Provide AI-assisted driver recommendations to help customers find suitable drivers |
| O-6 | Implement AI-powered review summarization to help customers quickly understand driver feedback |
| O-7 | Ensure trust and safety through driver verification, ratings/reviews, and a reporting system |
| O-8 | Follow proper Software Engineering practices: SRS, use cases, architecture, testing, traceability |
| O-9 | Build a production-quality application suitable for real-world use |

---

## 5. Project Scope

### V1 Scope (What We Are Building Now)

| Category | Features |
|---|---|
| **Authentication** | Email/password login, Google Sign-In, role selection (Customer/Driver/Admin) |
| **Customer Profile** | Name, photo, phone, city, booking statistics, reliability metrics |
| **Driver Profile** | Name, photo, phone, city, bio, experience, vehicle types, languages, rates, availability, ratings, reputation, verification status |
| **Driver Discovery** | Browse drivers, search, filter, sort, paginated listing |
| **Availability** | Driver manages date/time slots, conflict detection |
| **Rates** | Driver sets hourly/outstation/night rates (indicative, not binding) |
| **Booking System** | Request → Accept/Reject → In Progress → Complete, with cancellation and replacement flows |
| **Ratings & Reviews** | Two-sided (Customer ↔ Driver), backend-enforced eligibility, one per party per booking |
| **Reputation / XP** | Multi-factor score + gamification XP levels |
| **Driver Verification** | Document upload, admin review, verified badge |
| **AI Recommendation** | Weighted intelligent/scoring algorithm, explainable recommendations |
| **AI Review Summary** | LLM-generated summaries of driver reviews |
| **Notifications** | Push notifications for booking events |
| **Maps** | Location picker, distance-based discovery |
| **Admin** | Verification queue, user management, report moderation |
| **Reporting** | Report user/booking/review for trust and safety |
| **Replacement Driver** | Find a replacement when a driver cancels, max 2 attempts, audit trail |

### Future Scope (What We Are NOT Building Now, But Architecture Supports)

| Feature | Why It Is Deferred |
|---|---|
| Online payments / payment gateway | Significant complexity; V1 focuses on the marketplace workflow |
| Advance payment / refunds | Depends on payment integration |
| Platform commission / premium charges | Business model not yet finalized |
| Customer KYC / Aadhaar verification | Requires authorized KYC provider; architecture is KYC-ready |
| Driver + rental vehicle marketplace | Nearly doubles scope; `serviceType` field exists as stub |
| Live GPS tracking | Complex real-time system; MVP focuses on booking, not tracking |
| SOS / emergency features | Safety feature for future versions |
| In-app chat | Phone call sufficient for MVP; chat adds messaging infrastructure |
| Car rental without driver | Different product vertical |
| ML-Trained AI Recommendations | Future versions may replace the V1 weighted algorithm with ML trained on historical data |

### Explicitly Out of Scope for V1

The following must **NOT** be implemented in V1:

1. ❌ Payment gateway (no Razorpay, Stripe, etc.)
2. ❌ Advance payment collection
3. ❌ Refund processing
4. ❌ Platform commission or fees
5. ❌ Premium booking charges
6. ❌ Payment-dependent booking confirmation
7. ❌ Payment-dependent review activation
8. ❌ Raw Aadhaar number storage
9. ❌ Direct Aadhaar API integration
10. ❌ Rental vehicle listing and booking
11. ❌ Live driver tracking
12. ❌ In-app real-time chat

---

## 6. Stakeholders

| Stakeholder | Role | Interest |
|---|---|---|
| **Customer** | End user who needs a temporary driver for their vehicle | Find reliable, verified drivers quickly and easily |
| **Freelance Driver** | End user who provides temporary driving services | Find work, build reputation, earn income flexibly |
| **Admin** | Platform administrator | Ensure platform safety, verify drivers, moderate content, manage users |
| **Project Team** | Students building the application | Complete the capstone project successfully |
| **Academic Evaluators** | Faculty/panel reviewing the capstone | Assess the project's technical depth and Software Engineering process |
| **Future KYC Provider** | External identity verification service (e.g., DigiLocker) | Provide authorized identity verification (future integration) |

---

## 7. User Types and Roles

### Customer

A person who owns or has access to a vehicle and needs a temporary driver.

**Permissions:**
- Create and manage their own profile
- Browse and search available drivers
- View driver profiles, ratings, reviews, and AI-generated summaries
- Send booking requests
- Cancel their own bookings
- Rate and review drivers after completed bookings
- View their own booking history and statistics
- Report users, bookings, or reviews

**Restrictions:**
- Cannot modify another user's profile or data
- Cannot modify their own reliability statistics (these are computed automatically)
- Cannot review a driver without a completed booking
- Cannot access driver verification documents

### Driver

An independent freelance driver who provides temporary driving services.

**Permissions:**
- Create and manage their own professional profile
- Set and update availability (date/time slots)
- Set and update rates (hourly, outstation, night)
- Accept or reject booking requests
- View customer reliability summary before accepting
- Rate and review customers after completed bookings
- Submit verification documents
- View their own reputation, XP, and statistics

**Restrictions:**
- Cannot modify another user's profile or data
- Cannot modify their own reputation score, XP, or rating (these are computed automatically)
- Cannot access other drivers' verification documents
- Cannot review a customer without a completed booking

### Admin

A platform administrator responsible for safety and moderation.

**Permissions:**
- Review and approve/reject driver verification documents
- View and manage all user accounts (suspend, deactivate)
- View and moderate reported content (users, bookings, reviews)
- Access platform statistics
- Set custom authentication claims (admin role assignment)

**Restrictions:**
- Should not modify user booking history or fabricate reviews
- Should follow established moderation guidelines

### Role-Based Access Control (RBAC)

The system uses role-based access control. Each user has exactly one role: `customer`, `driver`, or `admin`. The role determines:
- Which navigation tree (screens) the user sees
- Which data the user can read and write in Firestore
- Which actions the user can perform

The role is stored in the user's Firestore document and enforced by Firestore security rules.

---

## 8. User Stories

### Customer User Stories

| ID | User Story | Priority |
|---|---|---|
| US-C01 | As a customer, I want to register with my email or Google account so that I can access the platform. | P0 |
| US-C02 | As a customer, I want to create my profile so that drivers can see relevant information about me. | P0 |
| US-C03 | As a customer, I want to browse available drivers so that I can choose a suitable driver. | P0 |
| US-C04 | As a customer, I want to filter drivers by experience, rating, rate, and verification so that I can narrow my search. | P1 |
| US-C05 | As a customer, I want to view a driver's full profile so that I can assess their suitability. | P0 |
| US-C06 | As a customer, I want to see a driver's ratings, reviews, and AI-generated review summary so that I can understand their reputation. | P0 |
| US-C07 | As a customer, I want to see AI-recommended drivers so that I can find the best match for my needs. | P1 |
| US-C08 | As a customer, I want to send a booking request with date, time, duration, and location so that the driver knows my requirements. | P0 |
| US-C09 | As a customer, I want to be notified when a driver accepts or rejects my request so that I can plan accordingly. | P0 |
| US-C10 | As a customer, I want to view my booking history so that I can track past and current bookings. | P0 |
| US-C11 | As a customer, I want to cancel a booking and choose between finding another driver or cancelling entirely. | P0 |
| US-C12 | As a customer, I want to rate and review my driver after a completed booking so that other customers benefit from my experience. | P0 |
| US-C13 | As a customer, I want to find a replacement driver when my original driver cancels. | P0 |
| US-C14 | As a customer, I want to report a driver, booking, or review for inappropriate behaviour. | P1 |
| US-C15 | As a customer, I want to see a driver's completion rate and cancellation rate so that I can assess their reliability. | P0 |

### Driver User Stories

| ID | User Story | Priority |
|---|---|---|
| US-D01 | As a driver, I want to register and create a professional profile so that customers can find me. | P0 |
| US-D02 | As a driver, I want to manage my availability using a calendar so that customers know when I am free. | P0 |
| US-D03 | As a driver, I want to set my hourly, outstation, and night rates so that customers know my pricing. | P0 |
| US-D04 | As a driver, I want to receive booking requests with customer details so that I can decide whether to accept. | P0 |
| US-D05 | As a driver, I want to see the customer's reliability summary (completion rate, cancellation rate, rating) before accepting a booking. | P0 |
| US-D06 | As a driver, I want to accept or reject booking requests based on the information provided. | P0 |
| US-D07 | As a driver, I want to view my booking history so that I can track my work. | P0 |
| US-D08 | As a driver, I want to submit verification documents so that I can get a verified badge on my profile. | P0 |
| US-D09 | As a driver, I want to see my reputation score, XP level, and statistics so that I can understand how I am performing. | P1 |
| US-D10 | As a driver, I want to rate and review customers after completed bookings so that other drivers benefit from my experience. | P0 |
| US-D11 | As a driver, I want to cancel a booking when necessary, understanding that it will affect my reputation. | P0 |
| US-D12 | As a driver, I want to report a customer, booking, or review for inappropriate behaviour. | P1 |

### Admin User Stories

| ID | User Story | Priority |
|---|---|---|
| US-A01 | As an admin, I want to review driver verification documents so that I can approve or reject them. | P0 |
| US-A02 | As an admin, I want to view and manage user accounts so that I can suspend or deactivate problematic users. | P1 |
| US-A03 | As an admin, I want to view reported content so that I can take appropriate moderation action. | P1 |
| US-A04 | As an admin, I want to see platform statistics so that I can monitor overall platform health. | P2 |

---

## 9. Functional Requirements

### Acceptance Criteria Guidance
During development, each major functional requirement must have clear Acceptance Criteria (AC). An AC defines the specific conditions that must be met for the requirement to be considered successfully implemented.
**Example AC for FR-M7-07 (Booking Cancellation):**
*   *Given* a customer has an accepted booking, *When* they press Cancel, *Then* the system displays a confirmation dialog.
*   *Given* the customer confirms cancellation, *Then* the booking status updates to `cancelled_by_customer`.
*   *Then* the driver's slot immediately reverts to `available`.

### M1: Authentication

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M1-01 | System allows registration with email and password | All users | P0 | Account created in Firebase Auth, user document created in Firestore |
| FR-M1-02 | System allows registration with Google Sign-In | All users | P0 | Account created via Google OAuth, user document created |
| FR-M1-03 | System requires role selection (Customer or Driver) during registration | All users | P0 | Role stored in user document, correct navigation tree loaded |
| FR-M1-04 | System persists authentication state across app restarts | All users | P0 | User does not need to log in again after closing the app |
| FR-M1-05 | System provides password reset via email | All users | P0 | Reset email sent, user can set new password |
| FR-M1-06 | System prevents duplicate accounts with the same email | All users | P0 | Error message shown if email already registered |

### M2: Profile Management

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M2-01 | Customer can create a profile with name, phone, city, and optional photo | Customer | P0 | Customer document created in Firestore |
| FR-M2-02 | Customer can edit their profile information | Customer | P0 | Customer document updated |
| FR-M2-03 | Customer profile displays computed statistics: total bookings, completed bookings, cancellation rate, completion rate, average rating from drivers | Customer | P0 | Statistics shown on profile (read-only, computed by backend) |
| FR-M2-04 | Driver can create a professional profile with name, phone, city, bio, experience years, vehicle types, languages, and optional photo | Driver | P0 | Driver document created in Firestore |
| FR-M2-05 | Driver can edit their profile information | Driver | P0 | Driver document updated |
| FR-M2-06 | Driver profile displays computed statistics: total bookings, completed bookings, cancelled bookings, completion rate, cancellation rate, average rating, total reviews, verification status, reputation score, XP level | Driver | P0 | Statistics shown on profile (read-only, computed by backend) |
| FR-M2-07 | Users can upload a profile photo | All users | P1 | Photo stored in Firebase Storage, URL saved in profile |

### M3: Role-Based Access Control

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M3-01 | System displays different navigation and screens based on user role | System | P0 | Customers see discovery/booking screens, drivers see dashboard/availability screens |
| FR-M3-02 | Firestore security rules enforce role-based data access | System | P0 | Users can only access data permitted for their role |
| FR-M3-03 | Admin role is assigned via Cloud Functions custom claims | Admin | P0 | Admin users can access admin screens and perform admin actions |

### M4: Driver Discovery

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M4-01 | System displays a paginated list of active, non-suspended drivers | Customer | P0 | Driver cards shown with key information (name, photo, rating, experience, rate, verification badge) |
| FR-M4-02 | Customer can search drivers by name | Customer | P1 | Filtered list of matching drivers |
| FR-M4-03 | Customer can filter drivers by availability, experience, rating, rate range, verification status, and vehicle types | Customer | P1 | Filtered list based on selected criteria |
| FR-M4-04 | Customer can sort drivers by rating, experience, rate, or distance | Customer | P1 | List reordered by selected sort option |
| FR-M4-05 | Driver discovery cards display completion rate and cancellation rate | Customer | P0 | Reliability metrics visible before viewing full profile |
| FR-M4-06 | Pagination uses Firestore cursor-based pagination to avoid loading all drivers at once | System | P1 | Efficient queries, no unnecessary Firestore reads |

### M5: Availability Management

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M5-01 | Driver can create availability slots with date, start time, and end time | Driver | P0 | Availability slot document created in Firestore |
| FR-M5-02 | Driver can view their availability on a calendar view | Driver | P0 | Calendar shows available, booked, and unavailable slots |
| FR-M5-03 | Driver can edit or remove availability slots that are not linked to confirmed bookings | Driver | P0 | Slot updated or deleted |
| FR-M5-04 | Slots linked to accepted bookings cannot be deleted or modified | System | P0 | Error message if driver tries to delete a booked slot |
| FR-M5-05 | When a booking is accepted, the matching availability slot status changes to `booked` | System | P0 | Automatic slot status update |
| FR-M5-06 | When a booking is cancelled after acceptance, the linked slot reverts to `available` | System | P0 | Slot freed for other bookings |

### M6: Rate Management

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M6-01 | Driver can set a base hourly rate | Driver | P0 | Rate stored in driver document |
| FR-M6-02 | Driver can set an outstation daily rate | Driver | P0 | Rate stored in driver document |
| FR-M6-03 | Driver can set a night rate multiplier | Driver | P0 | Multiplier stored in driver document |
| FR-M6-04 | Rates are displayed as indicative ("Starting from ₹X/hr") | System | P0 | UI shows rates as starting prices, not final binding amounts |
| FR-M6-05 | `estimatedRate` and `agreedRate` are saved on bookings | System | P0 | These fields are recorded for the audit trail/booking contract, even though payment processing is out of scope. |

> **Note on rates:** The base rate is NOT necessarily the final booking price. The final price may depend on duration, distance, waiting time, outstation requirements, and other factors agreed between the customer and driver. While payment processing is entirely out of scope for V1, the system still records `estimatedRate` and `agreedRate` purely as a record of the agreement between the parties.

### M7: Booking System

| ID | Requirement | Actor | Priority | Precondition | Expected Result |
|---|---|---|---|---|---|
| FR-M7-01 | Customer can create a booking request with date, time, estimated duration, trip type, pickup location, and notes | Customer | P0 | Driver is available for requested slot | Booking document created with status `requested` |
| FR-M7-02 | System sends push notification to driver when a booking request is received | System | P0 | Booking created | Driver receives notification |
| FR-M7-03 | Driver can view booking request details including customer reliability summary | Driver | P0 | Booking request exists | Driver sees customer name, photo, city, bookings, completion rate, cancellation rate, rating, trip details (area, not exact address) |
| FR-M7-04 | Driver can accept a booking request | Driver | P0 | Booking status is `requested` | Status → `accepted`, availability slot → `booked`, customer notified |
| FR-M7-05 | Driver can reject a booking request | Driver | P0 | Booking status is `requested` | Status → `rejected`, slot stays `available`, customer notified |
| FR-M7-06 | System prevents accepting a booking if a conflicting booking already exists for the same driver and time | System | P0 | Driver has overlapping accepted booking | Acceptance fails with conflict error |
| FR-M7-07 | Customer can cancel a booking | Customer | P0 | Booking is in `requested`, `accepted`, or `in_progress` state | Status → `cancelled_by_customer`, appropriate side effects based on previous state |
| FR-M7-08 | When cancelling an accepted or in-progress booking, customer chooses: "Find another driver" or "Cancel entirely" | Customer | P0 | Booking is `accepted` or `in_progress` | `cancelType` set to `replace_driver` or `full_cancel` |
| FR-M7-09 | Cancelling an in-progress booking shows a strong confirmation warning | System | P0 | Booking is `in_progress` | Warning dialog shown before confirming |
| FR-M7-10 | Driver can cancel an accepted or in-progress booking | Driver | P0 | Booking is `accepted` or `in_progress` | Status → `cancelled_by_driver`, reputation impact, XP penalty, slot → `available`, customer notified with replacement option |
| FR-M7-11 | Either party can mark a booking as completed | Customer or Driver | P0 | Booking is `in_progress` | Status → `completed`, both parties become review-eligible |
| FR-M7-12 | Booking status history records every transition with timestamp, previous status, and who triggered it | System | P0 | Any status change | `statusHistory` array updated |
| FR-M7-13 | Booking requests that remain in `requested` state for more than 24 hours are automatically expired | System | P1 | 24h elapsed without response | Status → `expired`, both parties notified |
| FR-M7-14 | `serviceType` field defaults to `driver_only` for all V1 bookings | System | P0 | Booking created | Field set; `driver_with_vehicle` reserved for future use |
| FR-M7-15 | Customer and driver can view their booking history (active, past, cancelled) | All users | P0 | User has bookings | Booking list displayed with tabs |

### M8: Ratings & Reviews

| ID | Requirement | Actor | Priority | Precondition | Expected Result |
|---|---|---|---|---|---|
| FR-M8-01 | Customer can rate a driver (1–5 stars) and write a text review after a completed booking | Customer | P0 | Booking status = `completed`, no existing review by this customer for this booking | Review created |
| FR-M8-02 | Driver can rate a customer (1–5 stars) and write a text review after a completed booking | Driver | P0 | Booking status = `completed`, no existing review by this driver for this booking | Review created |
| FR-M8-03 | Reviews are created through a Cloud Function that validates all eligibility rules | System | P0 | Review request submitted | Cloud Function checks: booking exists, status = completed, reviewer is participant, no self-review, no duplicate |
| FR-M8-04 | Reviews cannot be created for bookings with status other than `completed` | System | P0 | Booking is cancelled/rejected/expired | Review creation blocked by backend |
| FR-M8-05 | Each booking allows at most 1 review from the customer and 1 review from the driver | System | P0 | Review already exists | Duplicate review blocked by backend |
| FR-M8-06 | Only booking participants (the specific customer and driver) can create reviews for that booking | System | P0 | User is not a participant | Review creation blocked |
| FR-M8-07 | Users cannot review themselves | System | P0 | Reviewer UID = reviewee UID | Review blocked |
| FR-M8-08 | Reviews cannot be edited after submission | System | P0 | Review exists | Firestore rules block updates by review author |
| FR-M8-09 | Reviews can be flagged or moderated by admin | Admin | P1 | Review exists | Admin can update moderation status |
| FR-M8-10 | Driver reviews are visible on the driver's public profile | Customer | P0 | Reviews exist | Paginated review list displayed |
| FR-M8-11 | Frontend hides the "Write Review" button for ineligible bookings (defense-in-depth, not sole enforcement) | System | P1 | Booking not completed or review already exists | Button hidden |

### M9: Reputation / XP

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M9-01 | System calculates a reputation score (0–100) for each driver based on multiple factors | System | P0 | Score stored on driver document, recalculated on relevant events |
| FR-M9-02 | Reputation factors include: average rating (25%), completion rate (25%), cancellation penalty (15%), experience (10%), verification (10%), total bookings (10%), recent activity (5%) | System | P0 | Multi-factor score, not dominated by any single metric |
| FR-M9-03 | System tracks XP points and assigns levels: New Driver, Beginner, Verified Pro, Experienced, Expert, Elite | System | P1 | XP level shown on driver profile |
| FR-M9-04 | XP is earned through positive actions (complete booking, receive high rating, get verified) and lost through negative actions (cancel accepted booking) | System | P1 | XP updates automatically |
| FR-M9-05 | New drivers start with a neutral reputation score (50/100) and are not unfairly penalized for having no history | System | P0 | New drivers are visible in discovery with a "New Driver" badge |
| FR-M9-06 | New drivers with fewer than 3 completed bookings receive a +15 point boost in AI recommendations | System | P0 | Prevents new drivers from being buried |
| FR-M9-07 | Reputation score and XP can only be updated by Cloud Functions (backend), not by the user directly | System | P0 | Firestore rules block client-side writes to reputation fields |
| FR-M9-08 | Recent activity is defined as the last meaningful booking-related action: accept, reject, complete, or cancel a booking | System | P0 | `lastActiveAt` updated on booking actions, not on login |

### M10: Driver Verification

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M10-01 | Driver can upload verification documents (driving license, government ID) | Driver | P0 | Documents stored in Firebase Storage (private bucket) |
| FR-M10-02 | Verification status is displayed on the driver's profile: `unverified`, `pending`, `verified`, `rejected`, `suspended` | System | P0 | Badge visible to customers |
| FR-M10-03 | Admin can view pending verification submissions | Admin | P0 | Verification queue screen shows pending items |
| FR-M10-04 | Admin can approve or reject verification with an optional reason | Admin | P0 | Status updated, driver notified |
| FR-M10-05 | Rejected drivers can resubmit documents | Driver | P0 | New submission created |
| FR-M10-06 | Verification documents are accessible only to the document owner and admins | System | P0 | Firebase Storage security rules enforce access |
| FR-M10-07 | Architecture supports future KYC provider integration with fields: `verificationProvider`, `verificationReference`, `verificationMethod`, `verifiedAt` | System | P0 | Fields present in schema, populated with defaults in V1 |
| FR-M10-08 | Raw Aadhaar numbers must never be stored anywhere in the system | System | P0 | No Aadhaar field in any document or log |
| FR-M10-09 | Customer verification (KYC) is NOT required in V1 | System | — | Customer can use the platform without identity verification |

### M11: AI Driver Recommendation

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M11-01 | System provides AI-recommended drivers based on customer requirements | Customer | P0 | Ranked list of suitable drivers displayed |
| FR-M11-02 | Recommendation considers: availability (25%), proximity (15%), rating (15%), completion rate (8%), experience (10%), reputation (10%), verification (10%), rate fit (5%), recent activity (2%) | System | P0 | Weighted score calculated per eligible driver |
| FR-M11-03 | Recommendations are explainable — each recommended driver shows reasons for the recommendation | System | P1 | Example: "Verified ✓ 4.8 rating ✓ 94% completion ✓ Available ✓ 5 years experience" |
| FR-M11-04 | AI recommendations assist the customer but do NOT make the final booking decision | System | P0 | Customer still manually selects and sends booking request |
| FR-M11-05 | Recommendation is implemented as a callable Cloud Function utilizing a weighted intelligent/scoring algorithm | System | P0 | Client calls function with requirements, receives ranked results |

### M12: AI Review Summarization

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M12-01 | When a driver has 5 or more reviews, a Cloud Function generates an AI summary of common review themes | System | P1 | Summary stored on driver document |
| FR-M12-02 | Summary is generated using Gemini API (Google's LLM) | System | P1 | Concise 2–3 sentence summary |
| FR-M12-03 | Summary is cached and refreshed at most once per 7 days per driver | System | P1 | No excessive API calls |
| FR-M12-04 | Summary is displayed on the driver's profile as a "Review Summary" card | Customer | P1 | AI-generated text visible |

### M13: Notifications

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M13-01 | System sends push notifications via Firebase Cloud Messaging (FCM) | System | P0 | Notifications delivered to Android devices |
| FR-M13-02 | Notification on new booking request (to driver) | System | P0 | Driver alerted |
| FR-M13-03 | Notification on booking accepted (to customer) | System | P0 | Customer alerted |
| FR-M13-04 | Notification on booking rejected (to customer) | System | P0 | Customer alerted |
| FR-M13-05 | Notification on booking cancelled by customer (to driver) | System | P0 | Driver alerted |
| FR-M13-06 | Notification on booking cancelled by driver (to customer) with replacement option | System | P0 | Customer alerted with "Find Replacement Driver" action |
| FR-M13-07 | Notification on booking completed (to both) | System | P0 | Both parties alerted, review becomes available |
| FR-M13-08 | Notification on new review received (to reviewee) | System | P1 | User alerted |
| FR-M13-09 | Notification on verification status change (to driver) | System | P1 | Driver alerted on approval/rejection |
| FR-M13-10 | Notification on booking expiry (to both) | System | P1 | Both parties alerted |
| FR-M13-11 | In-app notification feed showing past notifications | All users | P1 | Notification list screen |

### M14: Maps & Location

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M14-01 | Customer can select pickup location using a Google Maps picker | Customer | P0 | Location coordinates and address stored with booking |
| FR-M14-02 | Driver profiles show city/location information | Customer | P0 | Location context for proximity-based discovery |
| FR-M14-03 | Discovery can consider distance between customer and driver | System | P1 | Proximity factored into recommendations and sorting |
| FR-M14-04 | Booking detail screens show pickup location on a map | All users | P1 | Map view with marker |
| FR-M14-05 | Live GPS tracking is NOT implemented in V1 | — | — | — |

### M15: Admin Panel

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M15-01 | Admin can view a dashboard with platform statistics | Admin | P2 | Total users, bookings, reviews, pending verifications |
| FR-M15-02 | Admin can view a queue of pending driver verifications | Admin | P0 | List of drivers awaiting verification review |
| FR-M15-03 | Admin can approve or reject verification submissions with a reason | Admin | P0 | Verification status updated, driver notified |
| FR-M15-04 | Admin can search and view user accounts | Admin | P1 | User details displayed |
| FR-M15-05 | Admin can suspend or deactivate user accounts | Admin | P1 | User marked as suspended, filtered from discovery |
| FR-M15-06 | Admin can view and moderate reported content (users, bookings, reviews) | Admin | P1 | Reports reviewed, action taken |

### M16: Reporting / Trust & Safety

| ID | Requirement | Actor | Priority | Expected Result |
|---|---|---|---|---|
| FR-M16-01 | Users can report another user for inappropriate behaviour | All users | P1 | Report document created with reason and description |
| FR-M16-02 | Users can report a booking for issues | All users | P1 | Report document created |
| FR-M16-03 | Users can report a review as fake or inappropriate | All users | P1 | Report document created |
| FR-M16-04 | Report reasons include: fraud, harassment, inappropriate content, fake profile, dangerous behaviour, other | System | P1 | Predefined reason categories |
| FR-M16-05 | Reports are sent silently — the reported user is NOT notified | System | P1 | No notification to target user |
| FR-M16-06 | Admin can review, dismiss, or take action on reports | Admin | P1 | Report status updated |
| FR-M16-07 | Reviews are for service feedback. Reports are for trust and safety. These are separate systems. | System | P1 | No conflation of review and reporting functionality |

### M17: Replacement Driver Workflow

| ID | Requirement | Actor | Priority | Precondition | Expected Result |
|---|---|---|---|---|---|
| FR-M17-01 | When a driver cancels an accepted/in-progress booking, the customer is offered the option to find a replacement driver | System | P0 | Driver cancels booking | Customer notification includes "Find Replacement Driver" option |
| FR-M17-02 | Customer can also trigger replacement when they cancel with "Find another driver" option | Customer | P0 | Customer cancels accepted/in-progress booking | Discovery screen opens with pre-filled booking requirements |
| FR-M17-03 | Replacement booking is a separate document linked to the original via `originalBookingId` and `replacementBookingId` | System | P0 | Replacement initiated | New booking created with link to original |
| FR-M17-04 | Maximum 2 replacement attempts per original booking chain | System | P0 | `replacementDepth` tracked | 3rd replacement blocked, customer informed to browse manually |
| FR-M17-05 | Original booking is never overwritten — all bookings in the chain are preserved | System | P0 | Replacement flow | Complete audit trail maintained |
| FR-M17-06 | Replacement booking is visually distinguished with a "Replacement for cancelled booking" banner | System | P0 | UI displays replacement booking | Banner shown with link to original booking |
| FR-M17-07 | Cancelled original booking shows link to its replacement booking | System | P0 | Replacement exists | Link displayed on original booking detail |

---

## 10. Booking System

### Overview

The booking system is the core of Spare Driver. It manages the lifecycle of a booking from initial request through completion or cancellation.

### Booking Lifecycle in Simple Language

1. **Customer sends a request:** The customer finds a driver they like, enters their trip details (date, time, pickup location, duration), and sends a booking request.

2. **Driver reviews the request:** The driver receives a notification, views the customer's reliability summary and trip details, and decides whether to accept or reject.

3. **Driver responds:**
   - **Accepts:** The booking is confirmed. The driver's availability slot is marked as booked.
   - **Rejects:** The booking is closed. The customer can find another driver.

4. **Booking day arrives:** Either party marks the booking as "In Progress" when the trip starts.

5. **Trip ends:** Either party marks the booking as "Completed."

6. **Review:** Both parties can now rate and review each other.

### Booking States

| State | Meaning |
|---|---|
| `requested` | Customer has sent a booking request; driver has not responded yet |
| `accepted` | Driver has accepted the request; booking is confirmed |
| `in_progress` | The trip/service has started |
| `completed` | The trip/service is finished successfully |
| `rejected` | Driver declined the request |
| `cancelled_by_customer` | Customer cancelled the booking |
| `cancelled_by_driver` | Driver cancelled the booking |
| `expired` | Driver did not respond within 24 hours |

### State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> requested: Customer sends request

    requested --> accepted: Driver accepts
    requested --> rejected: Driver rejects
    requested --> cancelled_by_customer: Customer withdraws request
    requested --> expired: No response within 24h

    accepted --> in_progress: Booking day begins
    accepted --> cancelled_by_customer: Customer cancels
    accepted --> cancelled_by_driver: Driver cancels

    in_progress --> completed: Trip ends
    in_progress --> cancelled_by_customer: Customer cancels mid-trip
    in_progress --> cancelled_by_driver: Driver cancels mid-trip

    completed --> [*]
    rejected --> [*]
    expired --> [*]
    cancelled_by_customer --> [*]
    cancelled_by_driver --> [*]
```

### Valid State Transitions

| From | To | Who Triggers It | Review Eligible? |
|---|---|---|---|
| `requested` | `accepted` | Driver | — |
| `requested` | `rejected` | Driver | No |
| `requested` | `cancelled_by_customer` | Customer | No |
| `requested` | `expired` | System (Cloud Function) | No |
| `accepted` | `in_progress` | Customer or Driver | — |
| `accepted` | `cancelled_by_customer` | Customer | No |
| `accepted` | `cancelled_by_driver` | Driver | No |
| `in_progress` | `completed` | Customer or Driver | **Yes** ✅ |
| `in_progress` | `cancelled_by_customer` | Customer (with warning) | No |
| `in_progress` | `cancelled_by_driver` | Driver | No |

### Invalid Transitions (Blocked by System)

- A `completed` booking cannot change to any other state
- A `rejected` booking cannot change to any other state
- An `expired` booking cannot change to any other state
- A `cancelled_*` booking cannot change to any other state
- No backward transitions (e.g., `in_progress` cannot go back to `requested`)

---

## 11. Cancellation Rules

### Request-Stage Cancellation

When a customer cancels a booking that is still in `requested` state (the driver has not responded yet):
- The booking status changes to `cancelled_by_customer`
- **This does NOT affect the customer's cancellation rate or reliability statistics**
- Reason: Cancelling a request is like withdrawing a job application — no commitment was made by either party

### Accepted Booking Cancellation (Customer)

When a customer cancels a booking that has been `accepted`:
- The booking status changes to `cancelled_by_customer`
- The customer's `cancelledBookings` count increases by 1
- The customer's `cancellationRate` is recalculated
- The linked availability slot reverts to `available`
- The customer is asked to choose: "Find another driver" or "Cancel entirely"
- The customer **cannot** review the driver for this cancelled booking

### In-Progress Cancellation (Customer)

When a customer cancels a booking that is `in_progress`:
- The system shows a strong confirmation warning: "This booking is already in progress. Cancelling now may interrupt the ongoing service. Are you sure?"
- If confirmed, the same rules as accepted booking cancellation apply
- The cancellation is recorded as a post-commitment cancellation (affects statistics)

### Driver Cancellation

When a driver cancels an `accepted` or `in_progress` booking:
- The booking status changes to `cancelled_by_driver`
- The driver's `cancelledBookings` count increases by 1
- The driver's `cancellationRate` is recalculated
- The driver's `reputationScore` is recalculated (negative impact)
- The driver loses XP points (-20 XP penalty)
- The linked availability slot reverts to `available`
- The customer is notified with an option to find a replacement driver
- The driver cannot review the customer for this cancelled booking

### Cancellation Statistics

| Metric | Formula | Who Sees It |
|---|---|---|
| **Customer Cancellation Rate** | Cancelled post-acceptance bookings ÷ (Completed + Cancelled post-acceptance) | Drivers (before accepting a request) |
| **Customer Completion Rate** | Completed bookings ÷ (Completed + Cancelled post-acceptance) | Drivers (before accepting a request) |
| **Driver Cancellation Rate** | Driver-cancelled bookings ÷ (Completed + Driver-cancelled) | Customers (on driver profile) |
| **Driver Completion Rate** | Completed bookings ÷ (Completed + Driver-cancelled) | Customers (on driver profile) |

> **Important:** Request-stage cancellations are excluded from these calculations. Only cancellations of accepted or in-progress bookings count.

> **Important:** Statistics are computed by Cloud Functions and stored as denormalized values on the user's profile document. Users **cannot** manually edit these values.

---

## 12. Replacement Driver System

### Why Replacement Is Needed

When a driver cancels a confirmed booking, the customer is left without a driver. Instead of forcing the customer to start the search process from scratch, Spare Driver offers a streamlined replacement workflow.

### How It Works

1. **Driver cancels** an accepted or in-progress booking
2. **Customer receives notification:** "Your driver cancelled. Would you like to find a replacement?"
3. **Customer chooses:** Find replacement or dismiss
4. If finding replacement: **Discovery screen opens** with the original booking requirements pre-filled (same date, time, duration, location)
5. Customer **selects a new driver** and sends a new booking request
6. The new booking is a **separate document** linked to the original via `originalBookingId`
7. The original booking's `replacementBookingId` is set to the new booking's ID

### Customer-Initiated Replacement

When a customer cancels their own booking and chooses "I want another driver":
1. The original booking is cancelled
2. Discovery screen opens with pre-filled requirements
3. Customer selects a new driver → new booking request created
4. Same linking mechanism as driver-cancellation replacement

### Maximum 2 Replacement Attempts

- The replacement chain is limited to **2 replacement attempts** per original booking
- `replacementDepth` tracks position in the chain: 0 = original, 1 = first replacement, 2 = second replacement
- If the 2nd replacement also fails, the system informs the customer: "We were unable to automatically find a replacement. You can browse available drivers and create a new booking."
- A completely new (unlinked) booking can still be created manually

### Audit Trail

Every booking in the replacement chain is preserved as a separate document. Nothing is overwritten.

| Field | Purpose |
|---|---|
| `originalBookingId` | Points to the parent booking that this booking replaces |
| `replacementBookingId` | Points to the child booking that replaced this booking |
| `replacementDepth` | Position in chain (0, 1, or 2) |

---

## 13. Ratings and Reviews

### Two-Sided Reviews

Both the customer and driver can review each other after a completed booking:

- **Customer reviews driver:** Rating (1–5 stars) + text comment about the driving service
- **Driver reviews customer:** Rating (1–5 stars) + text comment about the customer experience

### Review Eligibility Rules

A review can only be created if ALL of the following are true:

| Rule | Explanation |
|---|---|
| Booking status is `completed` | Only successfully completed bookings are review-eligible |
| Reviewer is a participant | Only the specific customer or driver from that booking can write a review |
| No self-reviews | A user cannot review themselves |
| No duplicates | Each party gets exactly 1 review per booking |
| Not cancelled/rejected/expired | Bookings that did not complete cannot receive reviews |

### Enforcement

- **Backend (primary):** A Cloud Function (`validateAndCreateReview`) checks all 5 rules before creating a review. If any rule fails, the review is rejected with a specific error message.
- **Frontend (secondary):** The "Write Review" button is hidden for ineligible bookings. This is a user experience improvement, not the sole enforcement.
- **Firestore rules:** Direct client writes to the `reviews` collection are blocked. Reviews can only be created through the Cloud Function (which uses the Admin SDK).

### After Submission

- Reviews **cannot be edited** after submission (integrity protection)
- Reviews can be **flagged** by users or **moderated** by admins
- New reviews trigger recalculation of the driver's `avgRating` and `totalRatings`

---

## 14. Reporting and Trust/Safety

### Purpose

> **Reviews are for service feedback.**
> **Reports are for trust and safety.**

The review system allows users to share their experience with the service (quality of driving, punctuality, behaviour). The reporting system allows users to flag serious concerns (fraud, harassment, dangerous behaviour, fake profiles).

These are **separate systems** and must not be conflated.

### How Reporting Works

1. A user taps "Report" on a user profile, booking detail, or review
2. They select a reason: fraud, harassment, inappropriate content, fake profile, dangerous behaviour, or other
3. They write a brief description
4. The report is submitted **silently** — the reported user is NOT notified
5. The report appears in the admin's report moderation queue
6. Admin reviews the report and takes action: dismiss, warn, suspend, or deactivate

### Report Lifecycle

```
User submits report
     ↓
Report created (status: pending)
     ↓
Admin reviews
     ↓
Admin takes action (status: reviewed / action_taken / dismissed)
```

---

## 15. Customer Reliability Model

### Purpose

Drivers need enough information about a customer to make an informed decision about accepting a booking. The customer reliability model provides summarized, privacy-safe statistics.

### Customer Statistics

| Metric | Description | How It's Computed |
|---|---|---|
| `totalBookings` | Total number of bookings the customer has made | Count of all booking documents where `customerUid` matches |
| `completedBookings` | Number of bookings successfully completed | Count of bookings with status `completed` |
| `cancelledBookings` | Number of post-acceptance cancellations by this customer | Count of `cancelled_by_customer` bookings where previous status was `accepted` or `in_progress` |
| `cancellationRate` | Percentage of confirmed bookings that were cancelled | `cancelledBookings ÷ (completedBookings + cancelledBookings)` |
| `completionRate` | Percentage of confirmed bookings that were completed | `completedBookings ÷ (completedBookings + cancelledBookings)` |
| `avgDriverRating` | Average rating given to this customer by drivers | Mean of all driver-submitted ratings for this customer |
| `totalDriverRatings` | Number of ratings received from drivers | Count of reviews where this customer is the reviewee |

### What Drivers See Before Accepting a Booking

| Information | Visible? |
|---|---|
| Customer display name | ✅ Yes |
| Customer profile photo | ✅ Yes |
| Customer city | ✅ Yes |
| Total completed bookings | ✅ Yes |
| Completion rate | ✅ Yes |
| Cancellation rate | ✅ Yes |
| Average rating from drivers | ✅ Yes |
| Trip details (date, time, duration, type, area) | ✅ Yes |
| Trip notes | ✅ Yes |
| Customer phone number | ❌ No (shared only after acceptance) |
| Customer email | ❌ No |
| Exact pickup address | ❌ No (area/locality shown, not exact address) |
| Individual past booking details | ❌ No |
| Individual cancellation reasons | ❌ No |

### What Becomes Visible After Acceptance

Once a driver accepts a booking, the following additional information is shared:
- Customer phone number (for coordination)
- Exact pickup address and map location

---

## 16. Driver Reputation / XP

### Reputation Score (0–100)

The reputation score is a composite number that summarizes a driver's overall reliability and quality. It is computed by a Cloud Function and stored on the driver's profile.

**Reputation is NOT just the number of bookings or just the rating.** It considers multiple factors:

| Factor | Weight | What It Measures |
|---|---|---|
| **Average rating** | 25% | How well customers rate this driver (1–5 scale) |
| **Completion rate** | 25% | What percentage of confirmed bookings were completed |
| **Cancellation penalty** | 15% | Penalizes drivers who cancel confirmed bookings |
| **Experience** | 10% | Years of driving experience (capped at 10 years) |
| **Verification** | 10% | Whether the driver is verified (100), pending (50), or unverified (0) |
| **Total bookings** | 10% | Number of completed bookings (capped at 50 for scoring) |
| **Recent activity** | 5% | How recently the driver had a booking interaction |

### XP System (Gamification Layer)

XP is a separate, visible gamification layer on top of the reputation score. It gives drivers a sense of progress.

| Level | XP Range | Label | Badge |
|---|---|---|---|
| 0 | 0 – 49 | New Driver | 🆕 |
| 1 | 50 – 199 | Beginner | 🟢 |
| 2 | 200 – 499 | Verified Pro | ✅ |
| 3 | 500 – 999 | Experienced | ⭐ |
| 4 | 1000 – 2499 | Expert | 🌟 |
| 5 | 2500+ | Elite | 👑 |

### Recent Activity

"Recent activity" means the driver's last meaningful booking-related action:
- Accepted a booking request
- Rejected a booking request
- Completed a booking
- Cancelled a booking

---

## 17. Driver Verification

### V1 Verification (Manual)

In V1, driver verification works as follows:

1. **Driver uploads documents** — driving license and a government ID (e.g., PAN card, voter ID)
2. **Documents stored securely** — uploaded to Firebase Storage in a private bucket, accessible only to the driver and admins
3. **Admin reviews** — admin sees the documents in the verification queue and checks them manually
4. **Admin approves or rejects** — with an optional reason for rejection
5. **Driver notified** — verification status updated, driver receives notification
6. **Verified badge displayed** — verified drivers show a badge on their profile

### KYC-Ready Architecture

The verification system is designed to support future integration with authorized KYC providers (like DigiLocker) without needing to change the database schema:

| Field | V1 Value | Future Value |
|---|---|---|
| `verificationProvider` | `'manual'` | `'digilocker'` or `'kyc_provider'` |
| `verificationMethod` | `'document_upload'` | `'kyc_api'` |
| `verificationReference` | `null` | Provider's reference token (NOT raw Aadhaar) |
| `verifiedAt` | Set by admin on approval | Set automatically by KYC API |

### Aadhaar Policy

Raw Aadhaar numbers must **NEVER** be stored anywhere in the system — not in Firestore, not in Firebase Storage metadata, not in Cloud Function logs, not in client-side storage.

---

## 18. AI Features

### A. AI Driver Recommendation

**Purpose:** Help customers find the most suitable driver for their specific needs.

**How it works in V1:**
In Version 1, the AI Recommendation is implemented as a **weighted intelligent scoring algorithm** rather than a deeply trained Machine Learning model. 
1. Customer requests AI-recommended drivers via a Cloud Function.
2. The Cloud Function queries eligible drivers and applies the following weights:
   * Availability (25%), Proximity (15%), Rating (15%), Completion rate (8%), Experience (10%), Reputation (10%), Verification (10%), Rate fit (5%), Recent activity (2%).
3. Drivers are sorted by score, returning explainable recommendations (e.g., "Verified ✓ 4.8 rating ✓ Available").
4. **Future Scope:** Future versions of the platform may replace this weighted algorithm with ML models trained on historical booking data.

### B. AI Review Summarization

**Purpose:** When a driver has many reviews, help customers quickly understand the overall feedback without reading every review.

**How it works:**
1. A Cloud Function uses the Gemini API (Google's LLM) to summarize themes across a driver's recent reviews.
2. Summary is cached and refreshed at most once per 7 days per driver (for cost control).

---

## 19. Maps and Location

### Intended Use

| Feature | Technology | Purpose |
|---|---|---|
| Pickup location selection | React Native Maps + Google Maps API | Customer picks pickup point on a map when creating a booking |
| Driver location display | Google Maps API | Show driver's city/area on their profile |
| Distance calculation | Google Maps Distance Matrix API | Calculate approximate distance between customer and driver for recommendation scoring |
| Map on booking detail | React Native Maps | Show pickup/dropoff location markers on booking detail screen |

### NOT in V1

- Live GPS tracking of the driver during a trip
- Route planning or navigation

---

## 20. Notifications

### Notification Events

| Event | Recipient | Priority |
|---|---|---|
| New booking request received | Driver | P0 |
| Booking accepted/rejected | Customer | P0 |
| Booking cancelled by customer | Driver | P0 |
| Booking cancelled by driver (with replacement option) | Customer | P0 |
| Booking completed | Both | P0 |
| New review received | Reviewee | P1 |
| Verification approved/rejected | Driver | P1 |

---

## 21. Admin Module

### Responsibilities

| Function | Description |
|---|---|
| **Verification management** | Review driver document submissions, approve/reject with reason |
| **User management** | Search users by name/email, view details, suspend/deactivate accounts |
| **Report moderation** | Review reported users/bookings/reviews, take appropriate action (warn, suspend, remove content) |

---

## 22. Non-Functional Requirements

### Security
- **Role-Based Access Control:** Users can only access data appropriate for their role.
- **Computed Field Protection:** Fields like `reputationScore` and `cancellationRate` are locked by Firestore rules and can only be updated by Cloud Functions.

### Performance & Reliability
- **Firestore Offline Persistence:** While Firestore offers offline data persistence to view cached profiles and histories, **it is critical to clarify that transaction-sensitive operations (such as booking creation, booking acceptance, cancellation, and review submission) require a live network connection and cannot safely operate offline.**
- **Booking State Machine Enforcement:** Invalid state transitions are blocked at both the code and database level.

---

## 23. Privacy and Data Protection

### Data Classification

| Category | Examples | Who Can Access |
|---|---|---|
| **Public** | Display name, photo, city, experience, ratings, reviews | All authenticated users |
| **Booking-specific** | Trip details, pickup area (pre-accept), pickup address (post-accept) | Booking participants + admin |
| **Private / Sensitive** | Phone number, verification documents, raw booking history | Owner only (phone shared post-accept), admin |

---

## 24. Technology Stack & External Dependencies

| Layer | Technology | Details |
|---|---|---|
| **Frontend Framework** | React Native (CLI) | **Confirmed: React Native CLI** (D-11). Allows full control over native modules. |
| **Programming Language** | TypeScript | Strong typing for maintainability. |
| **Backend Platform** | Firebase (Blaze plan) | **Confirmed: Firebase Blaze Plan** (D-12). *Note: The Blaze plan is a pay-as-you-go commercial tier. While it offers free quotas, it is NOT inherently "free". Usage of Firebase, Gemini, and Google Maps must be strictly monitored to prevent unexpected costs.* |
| **Database** | Cloud Firestore | NoSQL document database. |
| **Auth** | Firebase Auth | Handles email/password and Google Sign-In. |
| **Server-Side Logic** | Cloud Functions v2 | Runs secure backend logic (reviews, reputation). |
| **Storage & Push** | Firebase Storage / FCM | Stores documents; handles push notifications. |

### External Services & API Dependencies

| Service | Purpose | Dependency Type | Cost Implication |
|---|---|---|---|
| **Firebase Auth** | User login / identity | Critical | Free tier generous |
| **Cloud Firestore** | Primary database | Critical | Pay per read/write (Blaze quotas apply) |
| **Cloud Functions** | Secure operations, state logic | Critical | Billed per invocation/compute time |
| **Firebase Storage** | Profile/DL/ID image storage | Critical | Billed per GB stored/transferred |
| **FCM** | Push notifications | Critical | Free |
| **Google Maps API** | Distance Matrix, Geocoding | Critical | Pay-as-you-go; requires strict API key restrictions |
| **Gemini API** | Review summarization | Optional Enhancement | Pay-as-you-go; requires usage caps |

---

## 25. System Architecture

```mermaid
flowchart TD
    subgraph Mobile["React Native Mobile App"]
        UI["UI Layer"]
        Nav["React Navigation v7"]
        State["State Management"]
        Services["Service Layer"]
    end

    subgraph Firebase["Firebase Platform (Blaze)"]
        Auth["Firebase Authentication"]
        FS["Cloud Firestore"]
        Storage["Firebase Storage"]
        FCM["Cloud Messaging"]
        Functions["Cloud Functions"]
    end

    subgraph External["External APIs"]
        GMaps["Google Maps"]
        Gemini["Gemini LLM"]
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
    Functions --> Gemini
    Functions --> FCM
```

---

## 26. Firestore Data Model

*(Summarized for brevity; see full implementation plan for exact types)*

* **users / customers / drivers:** Profiles, denormalized computed statistics.
* **availabilitySlots:** Driver schedule slots.
* **bookings:** `bookingId`, participants, schedule, status, `cancelType`, `originalBookingId`, `replacementBookingId`.
  * *Note on Rates:* Records `estimatedRate` and `agreedRate` for the audit trail, even though payments are not processed in V1.
* **reviews:** Rating and text.
* **reports:** Trust and safety flagged items.
* **verifications:** Driver verification document URLs and status.

---

## 27. Security Rules / Backend Enforcement

* **Review creation path:** `allow create: if false;` — Direct client writes to `reviews` are blocked.
* **Computed field protection:** `totalBookings`, `cancellationRate`, `reputationScore`, etc., are locked against client writes.
* **Transaction Safety:** Firestore transactions are used in Cloud Functions to prevent double-booking.

---

## 28. Complete User Flows

**Customer:** Register → Browse → Filter/AI Recs → View Driver → Request Booking → Wait for Accept → Mark Complete → Review Driver.
**Driver:** Register → Set Profile/Rates → Submit DL/ID → Add Availability → Receive Request → View Customer Reliability → Accept → Mark Complete → Review Customer.
**Admin:** Login → Verification Queue → Approve Docs → User Management / Reports.

---

## 29. Use Cases

* UC-01: Customer Registration
* UC-02: Driver Registration
* UC-03: Driver Sets Availability
* UC-04: Customer Discovers Drivers
* UC-05: Create Booking Request
* UC-06: Respond to Booking Request
* UC-07: Customer Cancels Booking
* UC-08: Driver Cancels Booking
* UC-09: Find Replacement Driver (Max depth 2)
* UC-10: Write Review
* UC-11: Driver Submits Verification
* UC-12: Admin Verifies Driver
* UC-13: Report User/Booking/Review

---

## 30. Business Rules

These 23 rules are the definitive V1 contract:

1. No payment gateway, APIs, SDKs, or payment screens in V1.
2. No advance payment collection in V1.
3. No payment gateway integration in V1.
4. No refund processing in V1.
5. No commission or platform fees in V1.
6. No premium charges in V1.
7. Reviews are available only after a booking reaches `completed` status.
8. Both customer and driver can review each other after a completed booking.
9. Cancelled, rejected, and expired bookings cannot receive reviews.
10. Review eligibility is enforced by a backend Cloud Function.
11. Driver cancellation of an accepted/in-progress booking negatively affects driver reliability and reputation.
12. Customer cancellation of an accepted/in-progress booking negatively affects customer reliability statistics.
13. Cancelling a booking that is still in `requested` state does NOT affect cancellation rate for either party.
14. A replacement driver workflow is supported when a booking is cancelled.
15. Maximum 2 replacement attempts per original booking chain.
16. Original and replacement bookings are separate documents with bidirectional links.
17. Driver verification (document upload + admin review) is a V1 feature.
18. Customer KYC is future scope; the architecture is KYC-ready.
19. Customer privacy is protected: drivers see summarized statistics only pre-accept.
20. Metrics must not be misleading — use clear terms: completion rate, cancellation rate, completed bookings, average rating.
21. Do not use ambiguous language like "X out of Y rejected this driver".
22. Driver + rental vehicle marketplace is future scope (`serviceType` stub).
23. Payment and monetization features are strictly future scope.

---

## 31. Error and Edge Cases

* **Driver does not respond within 24 hours:** Cloud Function sets status → `expired`.
* **Replacement driver also cancels:** Second replacement booking follows same flow. Maximum depth is 2.
* **Duplicate review attempt:** Cloud Function rejects.
* **Two customers request same driver at same time:** Firestore transaction blocks the second acceptance (conflict detected).
* **Network failure during transaction:** Handled gracefully. Critical actions (booking, cancelling, reviews) require live network and cannot operate exclusively on Firestore offline persistence.

---

## 32. Testing Requirements

Each functional requirement in this SRS maps to test cases:
* **Unit Testing:** Jest (state machine, scoring algorithm).
* **Integration Testing:** Firebase Emulators (Cloud Functions, Security Rules).
* **End-to-End Testing:** Complete user flows on Android devices.

---

## 33. Requirements Traceability Matrix (Expanded Structure)

During development, the RTM will track the full lifecycle of a feature.

| Requirement | SRS Req | Use Case | Module | Screen | Implementation | Test Case | Result |
|---|---|---|---|---|---|---|---|
| Customer can find drivers | FR-M4-01 | UC-04 | M4 | Discovery | TBD | TC-05 | TBD |
| Customer can book a driver | FR-M7-01 | UC-05 | M7 | Create Booking | TBD | TC-06 | TBD |
| Driver accepts/rejects | FR-M7-04 | UC-06 | M7 | Request Detail | TBD | TC-07 | TBD |
| Replacement driver flow | FR-M17-01 | UC-09 | M17 | Replace Disc. | TBD | TC-24 | TBD |

---

## 34. Agile Development Plan

The project follows an Agile/Scrum-inspired iterative process:

```
Requirement Analysis (SRS)
  → UI/UX Design (Figma)
    → Architecture & Database Design
      → Development (2-week sprints)
        → Testing
          → Real-World Feedback / Validation
            → Improvement / Next Iteration
```
*Note: Validating with real users (Real-World Feedback/Validation) is a critical step in the Agile lifecycle to ensure the developed increment meets market needs.*

---

## 35. Requirement Change Management

If a requirement needs to change after this SRS is finalized:
1. Change Request (Why)
2. Impact Analysis
3. Approval
4. Update SRS & plan.md
5. Update Test Cases

---

## 36. Future Scope

* Online Payments & Commissions
* Advanced ML Models trained on historical data (replacing V1 weighted algorithm)
* Customer Aadhaar/KYC Integration
* Live GPS Tracking
* Driver + Rental Vehicle Booking

---

## 37. Open Decisions / TBD Section

The following decisions have been intentionally deferred. Do NOT assume values.

| # | Decision | Status | Phase |
|---|---|---|---|
| D-1 | What documents are required for driver verification? | TBD | Phase 5 |
| D-2 | Booking request expiry timeout | TBD | Phase 3 |
| D-3 | Can a customer request a driver not explicitly available? | TBD | Phase 2 |
| D-4 | Is the base rate binding or indicative? | TBD | Phase 2 |
| D-5 | Can drivers set a minimum booking duration? | TBD | Phase 3 |
| D-6 | How is outstation pricing handled? | TBD | Phase 2 |
| D-7 | Is in-app chat needed for V1? | TBD | Phase 7 |
| D-8 | Can a customer book the same driver for multiple consecutive days? | TBD | Phase 3 |
| D-9 | Who marks a booking as "completed"? | TBD | Phase 3 |
| D-11 | React Native CLI or Expo? | **Confirmed: CLI** | Milestone 0 |
| D-12 | Firebase Blaze or Spark? | **Confirmed: Blaze** | Milestone 0 |
| D-13 | Gemini API model for review summarization | TBD | Phase 6 |
| D-14 | How to handle driver location? | TBD | Phase 2 |
| D-15 | State management library | TBD | Phase 1 |
| D-16 | App Store deployment strategy | TBD | Phase 7 |
| D-17 to D-24 | All Requirements Integration Decisions | **Finalized** | See Sec 30 |

---

## 38. Glossary

* **MVP:** Minimum Viable Product.
* **V1:** Version 1.
* **SRS:** Software Requirements Specification.
* **KYC:** Know Your Customer.
* **Cloud Function:** Serverless backend code.
* **Firestore:** NoSQL document database.
* **FCM:** Firebase Cloud Messaging.

---
*End of Software Requirements Specification — Version 1.1*
