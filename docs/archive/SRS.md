# Spare Driver — Software Requirements Specification (SRS)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Project Name** | Spare Driver |
| **Project Title** | Spare Driver – Freelance Driver Hiring and Booking Application |
| **Document Type** | Software Requirements Specification (SRS) |
| **Version** | 1.0 |
| **Date** | 28 September 2026 |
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

Spare Driver solves these problems by creating a **structured digital marketplace** where:
- Drivers create professional profiles with their experience, rates, and availability
- Customers can browse, compare, filter, and select their preferred driver
- An AI-powered recommendation system helps customers find suitable drivers
- A reputation system tracks driver reliability based on real data
- Both parties can rate and review each other after a completed booking

### How Is This Different from Uber/Ola?

This is a critical distinction:

| | Uber/Ola (Ride-Hailing) | Spare Driver (Driver Marketplace) |
|---|---|---|
| **Who provides the vehicle?** | The platform/driver provides the vehicle | The **customer** already has a vehicle |
| **What does the customer need?** | Transportation from Point A to Point B | A **driver** to drive their own vehicle |
| **Driver's role** | Cab driver operating their own/leased vehicle | Independent service provider driving the customer's vehicle |
| **Customer's choice** | Limited (assigned by algorithm) | Full choice (browse, compare, select) |
| **Pricing** | Platform-controlled dynamic pricing | Driver-set rates (negotiable) |

### Why Are We Building It?

1. There is a real-world need for temporary drivers (events, long trips, busy days, outstation travel, family needs, etc.)
2. Existing solutions do not provide a true freelance-marketplace experience
3. This project demonstrates a full-stack Software Engineering approach: requirements analysis, architecture, design, development, testing, and iteration
4. It serves as a comprehensive final-year Diploma Computer Engineering capstone project

---

## 3. Problem Statement

Vehicle owners frequently need temporary drivers for various situations — family events, outstation trips, business travel, health limitations, or simply not wanting to drive on a particular day. Currently, finding a reliable, verified temporary driver is difficult. The process is informal, lacks transparency, and provides no way to verify a driver's background, compare options, or hold anyone accountable.

**Spare Driver** addresses this by providing a structured digital marketplace where customers can discover, compare, and hire freelance drivers based on verified profiles, ratings, reviews, experience, and availability — while drivers can build a professional reputation and find flexible work independently.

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
| **AI Recommendation** | Weighted scoring algorithm, explainable recommendations |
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
| Carpool / shared driver services | Future expansion |
| City/region expansion features | V1 is single-market; Firestore model is location-independent |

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

> **Note on rates:** The base rate is NOT necessarily the final booking price. The final price may depend on duration, distance, waiting time, outstation requirements, and other factors agreed between the customer and driver. V1 does not enforce a specific pricing calculation — rates are informational.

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
| FR-M11-05 | Recommendation is implemented as a callable Cloud Function | System | P0 | Client calls function with requirements, receives ranked results |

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

### Replacement Chain Example

```
Booking #A001 (Original, depth 0)
  Driver: Rajesh → Status: cancelled_by_driver
  → replacementBookingId: #A002

Booking #A002 (Replacement 1, depth 1)
  Driver: Suresh → Status: cancelled_by_driver
  ← originalBookingId: #A001
  → replacementBookingId: #A003

Booking #A003 (Replacement 2, depth 2)
  Driver: Amit → Status: completed ✅
  ← originalBookingId: #A002
```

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

### Report Types

| Type | What Is Being Reported |
|---|---|
| `user` | A specific customer or driver account |
| `booking` | A specific booking interaction |
| `review` | A specific review (suspected fake, inappropriate) |

### Report Reasons

| Reason | Example |
|---|---|
| `fraud` | Fake identity, misrepresented information |
| `harassment` | Threatening messages, inappropriate behaviour |
| `inappropriate_content` | Offensive review text, inappropriate photos |
| `fake_profile` | Profile with false information |
| `dangerous_behaviour` | Reckless driving, safety concerns |
| `other` | Any other concern |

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

### New Driver Fairness

New drivers should not be unfairly buried at the bottom of the list just because they have no history:
- New drivers start with a reputation score of **50** (neutral, not 0)
- New drivers with fewer than 3 completed bookings get a **+15 point boost** in AI recommendations
- New drivers are shown with a **"New Driver"** badge so customers understand the context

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

| Action | XP Change |
|---|---|
| Complete first profile | +20 |
| Upload profile photo | +10 |
| Get verified | +50 |
| Complete a booking | +15 |
| Receive 5-star rating | +10 |
| Receive 4-star rating | +5 |
| 10 consecutive bookings without cancellation | +30 (bonus) |
| Cancel an accepted booking | -20 |

### Recent Activity (D-24)

"Recent activity" means the driver's last meaningful booking-related action:
- Accepted a booking request
- Rejected a booking request
- Completed a booking
- Cancelled a booking

Logging into the app or editing a profile does NOT count as "recent activity" for reputation purposes.

| Days Since Last Activity | Score |
|---|---|
| ≤ 7 days | 100 |
| 8–30 days | 70 |
| 31–90 days | 40 |
| > 90 days | 10 |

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

### Verification Statuses

| Status | Meaning |
|---|---|
| `unverified` | Driver has not submitted any documents |
| `pending` | Documents submitted, awaiting admin review |
| `verified` | Admin has approved the documents |
| `rejected` | Admin has rejected the documents (reason provided) |
| `suspended` | Verification revoked by admin (e.g., due to misconduct) |

### KYC-Ready Architecture

The verification system is designed to support future integration with authorized KYC providers (like DigiLocker) without needing to change the database schema:

| Field | V1 Value | Future Value |
|---|---|---|
| `verificationProvider` | `'manual'` | `'digilocker'` or `'kyc_provider'` |
| `verificationMethod` | `'document_upload'` | `'kyc_api'` |
| `verificationReference` | `null` | Provider's reference token (NOT raw Aadhaar) |
| `verifiedAt` | Set by admin on approval | Set automatically by KYC API |

### Customer Verification

Customer verification (KYC) is **NOT required in V1**. Customers can use the platform without identity verification. The architecture supports adding customer verification in a future version.

### Aadhaar Policy

Raw Aadhaar numbers must **NEVER** be stored anywhere in the system — not in Firestore, not in Firebase Storage metadata, not in Cloud Function logs, not in client-side storage. If a future KYC provider returns a verification reference, only that reference token is stored.

---

## 18. AI Features

### A. AI Driver Recommendation

**Purpose:** Help customers find the most suitable driver for their specific needs.

**How it works:**
1. Customer opens the discovery screen or requests AI-recommended drivers
2. The app sends the customer's requirements (date, time, duration, trip type, location, optional budget) to a Cloud Function
3. The Cloud Function queries all eligible drivers (active, not suspended, available for the requested time)
4. Each eligible driver receives a score (0–100) based on weighted factors
5. Drivers are sorted by score in descending order
6. The top results are returned to the app with explainable reasons

**What the AI considers:**

| Factor | Weight | Example |
|---|---|---|
| Availability match | 25% | Is the driver available for the requested date and time? |
| Proximity | 15% | How close is the driver to the customer's city/location? |
| Rating | 15% | What is the driver's average star rating? |
| Completion rate | 8% | What percentage of confirmed bookings did the driver complete? |
| Experience | 10% | How many years of driving experience does the driver have? |
| Reputation score | 10% | What is the driver's overall reputation score? |
| Verification | 10% | Is the driver verified? |
| Rate fit | 5% | Is the driver's rate within the customer's budget? |
| Recent activity | 2% | Was the driver active recently? |

**Important:** The AI recommends drivers but does NOT make the final decision. The customer always chooses which driver to book.

### B. AI Review Summarization

**Purpose:** When a driver has many reviews, help customers quickly understand the overall feedback without reading every review.

**How it works:**
1. When a new review is written for a driver who has 5+ reviews, and it has been more than 7 days since the last summary was generated
2. A Cloud Function collects the driver's last 20 reviews
3. It sends them to the Gemini API (Google's language model) with a prompt asking for a concise summary
4. The generated summary is stored on the driver's document
5. The summary appears on the driver's profile as a "Review Summary" card

**Example output:**
> "Customers frequently mention this driver is punctual, polite, and drives carefully. Several reviewers appreciate the driver's knowledge of city routes. A few reviews note the driver could improve on communication about delays."

**Cost control:**
- Uses Gemini 1.5 Flash (TBD — see D-13) — fast and low-cost
- Summaries are cached (not regenerated on every page view)
- Maximum 1 generation per driver per 7 days
- Only drivers with 5+ reviews get summaries

---

## 19. Maps and Location

### Intended Use

| Feature | Technology | Purpose |
|---|---|---|
| Pickup location selection | React Native Maps + Google Maps API | Customer picks pickup point on a map when creating a booking |
| Driver location display | Google Maps API | Show driver's city/area on their profile |
| Distance calculation | Google Maps Distance Matrix API | Calculate approximate distance between customer and driver for recommendation scoring |
| Map on booking detail | React Native Maps | Show pickup/dropoff location markers on booking detail screen |

### Location Privacy

- Before booking acceptance: Customer's pickup **area** (locality/neighbourhood) is shown to the driver, not the exact address
- After booking acceptance: Exact pickup address and coordinates are shared with the driver
- Driver's profile shows their **city**, not their live location

### NOT in V1

- Live GPS tracking of the driver during a trip
- Real-time location sharing
- Route planning or navigation

---

## 20. Notifications

### Notification Events

| Event | Recipient | Priority |
|---|---|---|
| New booking request received | Driver | P0 |
| Booking accepted | Customer | P0 |
| Booking rejected | Customer | P0 |
| Booking cancelled by customer | Driver | P0 |
| Booking cancelled by driver (with replacement option) | Customer | P0 |
| Booking completed | Both | P0 |
| Booking expired (no response) | Both | P1 |
| New review received | Reviewee | P1 |
| Verification approved | Driver | P1 |
| Verification rejected (with reason) | Driver | P1 |
| Booking reminder (upcoming booking) | Both | P1 |

### Technology

- **Push notifications:** Firebase Cloud Messaging (FCM) for Android
- **In-app feed:** Notification list screen showing past notifications with read/unread status
- **Trigger:** Cloud Functions send notifications on relevant Firestore document changes

---

## 21. Admin Module

### Responsibilities

| Function | Description |
|---|---|
| **Verification management** | Review driver document submissions, approve/reject with reason |
| **User management** | Search users by name/email, view details, suspend/deactivate accounts |
| **Report moderation** | Review reported users/bookings/reviews, take appropriate action (warn, suspend, remove content) |
| **Content moderation** | Review flagged reviews, remove inappropriate content |
| **Platform statistics** | View high-level metrics: total users, bookings, completion rates, pending verifications |

### Admin Screens (V1)

| # | Screen | Purpose |
|---|---|---|
| 1 | Admin Dashboard | Overview stats, quick actions |
| 2 | Verification Queue | List of pending driver verifications |
| 3 | Verification Review | View documents, approve/reject |
| 4 | User Management | Search users, view details, suspend/deactivate |
| 5 | Report Moderation | View and act on reported content |

---

## 22. Non-Functional Requirements

### Security

| Requirement | Explanation |
|---|---|
| All data access must be authenticated | Users must be logged in to read or write any data |
| Role-based access control | Users can only access data and actions appropriate for their role |
| Ownership-based access | Users can only modify their own data (profile, availability, etc.) |
| Firestore security rules | Rules enforce all access policies at the database level |
| Computed field protection | Users cannot manually modify their reputation, ratings, XP, or booking statistics — only Cloud Functions can update these |
| Secure file storage | Verification documents are stored in private Firebase Storage buckets |
| Input validation | All user inputs are validated on the client and server side |
| No sensitive data exposure | Raw Aadhaar numbers, passwords, and other sensitive data are never stored or logged |

### Privacy

| Requirement | Explanation |
|---|---|
| Customer phone shared only after booking acceptance | Protects customer contact information |
| Exact address shared only after booking acceptance | Driver sees area/locality only before accepting |
| Individual booking details are private | Drivers see summarized statistics, not individual booking records |
| Verification documents accessible only to owner and admin | Other users cannot see uploaded documents |
| Cancellation reasons not shared with other party | Only aggregated cancellation rates are visible |

### Performance

| Requirement | Explanation |
|---|---|
| Efficient Firestore queries | Use composite indexes, cursor-based pagination, denormalized data to minimize reads |
| Image optimization | Profile photos compressed before upload to reduce storage and bandwidth |
| Lazy loading | Screens load data progressively, not all at once |
| Offline support | Firestore provides offline data persistence for basic app functionality |

### Reliability

| Requirement | Explanation |
|---|---|
| Booking state machine enforcement | Invalid state transitions are blocked at the code and database level |
| Conflict prevention | Firestore transactions prevent double-bookings |
| Idempotent operations | Repeated API calls (e.g., due to network retry) produce the same result |
| Data consistency | Cloud Functions ensure denormalized data (ratings, statistics) stays consistent |

### Usability

| Requirement | Explanation |
|---|---|
| Simple onboarding | Registration takes minimal steps: email/Google → role → basic profile |
| Clear booking flow | Customer can go from discovery to booking request in 3–4 taps |
| Intuitive navigation | Bottom tab navigation with clear icons and labels |
| Confirmation dialogs | Destructive actions (cancel booking, submit report) require confirmation |
| Loading states | Skeleton loaders and spinners during data loading |
| Error messages | Clear, human-readable error messages, not technical jargon |

### Scalability

| Requirement | Explanation |
|---|---|
| Cloud-native backend | Firebase scales automatically with usage |
| Location-independent data model | Firestore model works across cities/regions without restructuring |
| Modular architecture | Features are independent modules — new features can be added without rewriting existing code |

### Maintainability

| Requirement | Explanation |
|---|---|
| TypeScript | Static typing catches errors before runtime |
| Feature-oriented project structure | Each feature is self-contained in its own directory |
| Reusable components | Common UI elements are built once and reused |
| Clean naming conventions | Files, functions, and variables follow consistent naming patterns |
| Documentation | Code is documented with comments for complex logic |

### Data Integrity

| Requirement | Explanation |
|---|---|
| Booking statistics are derived from actual records | Cannot be manually edited |
| Reputation scores are computed, not user-input | Backend enforcement via Cloud Functions |
| One review per party per booking | Enforced by backend, not just UI |
| Status history is append-only | Booking transitions are logged but never deleted |

---

## 23. Privacy and Data Protection

### Data Classification

| Category | Examples | Who Can Access |
|---|---|---|
| **Public** | Display name, profile photo, city, experience, vehicle types, rates, ratings, reviews, verification badge, completion rate, cancellation rate | All authenticated users |
| **Booking-specific** | Trip details, pickup area (pre-accept), pickup address (post-accept), booking status | Booking participants + admin |
| **Private / Sensitive** | Phone number, email, verification documents, raw booking history, report details | Owner only (phone shared with booking partner after acceptance), admin |

### Data Protection Rules

1. Phone numbers are not visible on public profiles
2. Customer phone is shared with driver only after the driver accepts the booking
3. Verification documents (license, ID photos) are stored in private Firebase Storage buckets
4. Only the document owner and admin can access verification files
5. Raw Aadhaar numbers are never stored in any part of the system
6. Individual booking records of one user are not accessible to other users
7. Report details are visible only to the reporter and admin
8. Statistics on profiles are aggregated/summarized, never individual transaction data

---

## 24. Technology Stack

| Layer | Technology | What It Does |
|---|---|---|
| **Frontend Framework** | React Native (CLI, not Expo) | Builds the mobile app that runs on Android (and iOS). React Native lets us write the app once in JavaScript/TypeScript and deploy it on mobile platforms. **Confirmed: React Native CLI** (D-11). |
| **Programming Language** | TypeScript | A typed version of JavaScript. Types help catch bugs early and make the code easier to understand and maintain. |
| **Backend Platform** | Firebase (Blaze plan) | Google's cloud platform that provides authentication, database, file storage, serverless functions, and push notifications — all without setting up our own servers. **Confirmed: Blaze plan** (D-12). The Blaze plan has a generous free tier; costs are negligible for a capstone project. |
| **Database** | Cloud Firestore | A NoSQL document database hosted on Firebase. Stores all application data (users, drivers, bookings, reviews, etc.) as JSON-like documents organized in collections. |
| **Authentication** | Firebase Authentication | Handles user registration, login, and session management. Supports email/password and Google Sign-In. |
| **Server-Side Logic** | Firebase Cloud Functions (v2) | Serverless functions that run on Google's servers. Used for tasks that should not be done on the client: review validation, reputation calculation, AI API calls, push notifications. |
| **File Storage** | Firebase Storage | Stores files like profile photos and verification documents. Has security rules to control who can read/write files. |
| **Push Notifications** | Firebase Cloud Messaging (FCM) | Sends push notifications to the user's Android device. Used for booking updates, review alerts, and other events. |
| **Maps** | Google Maps APIs + React Native Maps | Google Maps provides map rendering, geocoding (converting addresses to coordinates), and distance calculation. React Native Maps provides the map component in the app. |
| **AI / Language Model** | Gemini API (Google) | Google's large language model API. Used for generating review summaries. Called from Cloud Functions. |
| **UI/UX Design** | Figma | Design tool for creating screen mockups and prototypes before building them in code. |
| **Version Control** | Git + GitHub | Git tracks changes to the codebase. GitHub hosts the repository online and enables collaboration. |
| **Development Environment** | VS Code / Android Studio | VS Code for writing code. Android Studio provides the Android SDK, emulator, and build tools. |
| **Target Platform** | Android (primary) | The app is developed and tested primarily on Android. The architecture is compatible with iOS. |

---

## 25. System Architecture

### Architecture Diagram

```mermaid
flowchart TD
    subgraph Mobile["React Native Mobile App"]
        UI["UI Layer (Screens + Components)"]
        Nav["React Navigation v7"]
        State["State Management (Context + Hooks)"]
        Services["Service Layer"]
    end

    subgraph Firebase["Firebase Platform"]
        Auth["Firebase Authentication"]
        FS["Cloud Firestore (Database)"]
        Storage["Firebase Storage (Files)"]
        FCM["Firebase Cloud Messaging (Notifications)"]
        Functions["Cloud Functions (Server Logic)"]
    end

    subgraph External["External Services"]
        GMaps["Google Maps APIs"]
        Gemini["Gemini API (AI)"]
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

### How the Architecture Works

1. **User opens the app** → React Native renders the UI
2. **User logs in** → Firebase Authentication verifies credentials
3. **User browses drivers** → App queries Cloud Firestore for driver documents
4. **User sends booking request** → App writes a booking document to Firestore → Cloud Function detects the new document and sends a push notification to the driver via FCM
5. **Driver accepts** → App updates booking status → Cloud Function validates (no conflicts), updates availability slot, sends notification to customer
6. **User requests AI recommendation** → App calls a Cloud Function → Cloud Function queries Firestore, scores drivers, returns ranked results
7. **User writes a review** → App calls a Cloud Function → Cloud Function validates eligibility, creates review, updates driver's average rating
8. **Review summary needed** → Cloud Function calls Gemini API with review texts → stores summary on driver document

### Why This Architecture

- **No separate backend server needed** — Firebase provides everything
- **Serverless** — Cloud Functions scale automatically, no server management
- **Security at the database level** — Firestore rules enforce access control
- **Real-time updates** — Firestore supports real-time listeners for live data
- **Cost-effective** — Firebase free tier handles capstone-level traffic easily

---

## 26. Firestore Data Model

### Collections Overview

| Collection | Purpose | Document ID |
|---|---|---|
| `users` | Base user account information for all roles | Firebase Auth UID |
| `customers` | Extended customer profile with reliability statistics | Firebase Auth UID |
| `drivers` | Extended driver profile with reputation, rates, and statistics | Firebase Auth UID |
| `availabilitySlots` | Driver availability time slots | Auto-generated |
| `bookings` | Booking requests and their lifecycle | Auto-generated |
| `reviews` | Ratings and text reviews between users | Auto-generated |
| `reports` | User/booking/review reports for trust & safety | Auto-generated |
| `verifications` | Driver verification documents and status | Driver's UID |
| `notifications` | In-app notification feed | Auto-generated |

### Key Fields per Collection

#### `users`

| Field | Type | Description |
|---|---|---|
| `uid` | string | Firebase Auth UID |
| `email` | string | User's email |
| `displayName` | string | User's display name |
| `phone` | string | Phone number |
| `profilePhotoUrl` | string or null | Profile photo URL |
| `role` | `'customer'` or `'driver'` or `'admin'` | User's role |
| `city` | string | User's city |
| `isActive` | boolean | Whether the account is active |
| `isSuspended` | boolean | Whether the account is suspended by admin |
| `fcmToken` | string or null | Push notification token |
| `createdAt` | Timestamp | Account creation time |
| `updatedAt` | Timestamp | Last update time |

#### `customers`

| Field | Type | Description |
|---|---|---|
| `uid` | string | Same as user UID |
| `displayName` | string | Customer name |
| `profilePhotoUrl` | string or null | Photo URL |
| `phone` | string | Phone number |
| `city` | string | City |
| `totalBookings` | number | Total bookings created (computed) |
| `completedBookings` | number | Successfully completed (computed) |
| `cancelledBookings` | number | Post-acceptance cancellations (computed) |
| `cancellationRate` | number | 0.0 to 1.0 (computed) |
| `completionRate` | number | 0.0 to 1.0 (computed) |
| `avgDriverRating` | number or null | Average rating from drivers (computed) |
| `totalDriverRatings` | number | Count of ratings from drivers (computed) |
| `createdAt` | Timestamp | Profile creation time |
| `updatedAt` | Timestamp | Last update time |

#### `drivers`

| Field | Type | Description |
|---|---|---|
| `uid` | string | Same as user UID |
| `displayName` | string | Driver name |
| `profilePhotoUrl` | string or null | Photo URL |
| `phone` | string | Phone |
| `city` | string | City |
| `bio` | string | About/description |
| `experienceYears` | number | Years of driving experience |
| `vehicleTypes` | string[] | Types of vehicles the driver can drive |
| `languages` | string[] | Languages spoken |
| `baseHourlyRate` | number | Hourly rate |
| `outstationDailyRate` | number or null | Daily rate for outstation |
| `nightRateMultiplier` | number | Multiplier for night trips |
| `location` | GeoPoint or null | Driver location (for proximity) |
| `avgRating` | number | 0.0 to 5.0 (computed) |
| `totalRatings` | number | Count of customer reviews (computed) |
| `totalBookingsReceived` | number | Total requests received (computed) |
| `completedBookings` | number | Successfully completed (computed) |
| `cancelledBookings` | number | Driver-cancelled confirmed bookings (computed) |
| `rejectedRequests` | number | Requests the driver rejected (computed) |
| `cancellationRate` | number | 0.0 to 1.0 (computed) |
| `completionRate` | number | 0.0 to 1.0 (computed) |
| `reputationScore` | number | 0–100 composite score (computed) |
| `xpLevel` | string | XP level label (computed) |
| `xpPoints` | number | XP points (computed) |
| `lastActiveAt` | Timestamp | Last booking-related action (computed) |
| `verificationStatus` | string | Verification badge status |
| `reviewSummary` | string or null | AI-generated review summary |
| `reviewSummaryUpdatedAt` | Timestamp or null | When summary was last generated |
| `totalCustomerRatings` | number | Reviews given TO customers (computed) |
| `isActive` | boolean | Active status |
| `createdAt` | Timestamp | Profile creation |
| `updatedAt` | Timestamp | Last update |

#### `bookings`

| Field | Type | Description |
|---|---|---|
| `bookingId` | string | Unique booking ID |
| `customerUid` | string | Customer's UID |
| `driverUid` | string | Driver's UID |
| `date` | string | Booking date (YYYY-MM-DD) |
| `startTime` | string | Start time (HH:mm) |
| `estimatedDuration` | number | Estimated hours |
| `tripType` | string | local, outstation, airport, event, other |
| `serviceType` | string | `'driver_only'` (V1 default) or `'driver_with_vehicle'` (future) |
| `pickupLocation` | object | {address, latitude, longitude} |
| `dropoffLocation` | object or null | {address, latitude, longitude} |
| `notes` | string | Customer's notes for the driver |
| `estimatedRate` | number | Driver's rate at time of request |
| `agreedRate` | number or null | Final agreed rate if different |
| `status` | string | Current booking status |
| `statusHistory` | array | Array of {status, previousStatus, timestamp, reason, triggeredBy} |
| `cancelType` | string or null | `'full_cancel'` or `'replace_driver'` |
| `cancelledBy` | string or null | `'customer'` or `'driver'` |
| `cancellationReason` | string or null | Why the booking was cancelled |
| `originalBookingId` | string or null | Parent booking in replacement chain |
| `replacementBookingId` | string or null | Child booking in replacement chain |
| `replacementDepth` | number | 0 = original, 1 = first replacement, 2 = max |
| `customerReviewId` | string or null | ID of customer's review |
| `driverReviewId` | string or null | ID of driver's review |
| `requestedAt` | Timestamp | When request was created |
| `respondedAt` | Timestamp or null | When driver responded |
| `startedAt` | Timestamp or null | When trip started |
| `completedAt` | Timestamp or null | When trip ended |
| `cancelledAt` | Timestamp or null | When booking was cancelled |
| `createdAt` | Timestamp | Document creation time |
| `updatedAt` | Timestamp | Last update time |

#### `reviews`

| Field | Type | Description |
|---|---|---|
| `reviewId` | string | Unique review ID |
| `bookingId` | string | Associated booking |
| `reviewerUid` | string | Who wrote the review |
| `reviewerRole` | string | `'customer'` or `'driver'` |
| `revieweeUid` | string | Who is being reviewed |
| `rating` | number | 1 to 5 stars |
| `comment` | string | Text review |
| `isModerated` | boolean | Whether admin has moderated |
| `isFlagged` | boolean | Whether flagged for review |
| `flagReason` | string or null | Why it was flagged |
| `createdAt` | Timestamp | When submitted |

#### `reports`

| Field | Type | Description |
|---|---|---|
| `reportId` | string | Unique report ID |
| `reporterUid` | string | Who submitted the report |
| `reportType` | string | `'user'`, `'booking'`, or `'review'` |
| `targetId` | string | UID, booking ID, or review ID |
| `targetType` | string | `'customer'`, `'driver'`, `'booking'`, or `'review'` |
| `reason` | string | Predefined reason category |
| `description` | string | Detailed description |
| `status` | string | `'pending'`, `'reviewed'`, `'action_taken'`, `'dismissed'` |
| `reviewedBy` | string or null | Admin UID |
| `reviewedAt` | Timestamp or null | When reviewed |
| `adminNotes` | string or null | Admin's internal notes |
| `createdAt` | Timestamp | When submitted |

---

## 27. Security Rules / Backend Enforcement

### What Must Be Protected

| Action | Enforcement Method |
|---|---|
| **Review eligibility** (booking completed, participant only, no duplicates) | Cloud Function validates all 5 rules before creating a review |
| **Review immutability** | Firestore rules block user updates to reviews after creation |
| **Review creation path** | Firestore rules block direct client writes to `reviews`; only Cloud Function (Admin SDK) can create |
| **Computed field protection** | Firestore rules block client writes to: `totalBookings`, `completedBookings`, `cancelledBookings`, `cancellationRate`, `completionRate`, `avgRating`, `totalRatings`, `reputationScore`, `xpLevel`, `xpPoints`, `reviewSummary`, `lastActiveAt` |
| **Booking access** | Only booking participants and admin can read a booking document |
| **Profile ownership** | Users can only update their own profile |
| **Availability ownership** | Drivers can only manage their own availability slots |
| **Verification privacy** | Only driver owner and admin can read verification documents |
| **Report privacy** | Only reporter and admin can read report details; reported user is NOT notified |
| **Role-based navigation** | App shows different screens based on role; Firestore rules enforce data access by role |
| **Booking state transitions** | Application code enforces valid transitions via the state machine |
| **Conflict prevention** | Firestore transactions prevent double-booking when a driver accepts a request |
| **Cancellation statistics** | Updated only by Cloud Functions; client cannot modify |
| **Reputation/XP** | Updated only by Cloud Functions; client cannot modify |

---

## 28. Complete User Flows

### Customer Flow

```
1. Open app
2. Register with email or Google
3. Select role: Customer
4. Create profile (name, phone, city, photo)
5. Browse driver discovery screen
6. Apply filters (experience, rating, rate, verification)
7. View AI-recommended drivers
8. View a driver's full profile (bio, experience, ratings, reviews, AI summary, completion rate)
9. Compare multiple drivers
10. Select a driver and create a booking request (date, time, duration, pickup location, trip type, notes)
11. Wait for driver response
12. If accepted → booking confirmed
    If rejected → search again
    If no response within 24h → booking expires
13. On booking day → mark as in-progress
14. Trip ends → mark as completed
15. Write a rating and review for the driver
16. View booking history
```

### Driver Flow

```
1. Open app
2. Register with email or Google
3. Select role: Driver
4. Create professional profile (name, phone, city, bio, experience, vehicle types, languages, photo)
5. Submit verification documents (driving license, government ID)
6. Set availability (add date/time slots)
7. Set rates (hourly, outstation, night)
8. Wait for booking requests
9. Receive push notification for new request
10. View request details + customer reliability summary (name, photo, bookings, completion rate, cancellation rate, rating)
11. Accept or reject the request
12. If accepted → booking confirmed, availability slot marked as booked
13. On booking day → complete the trip
14. Mark booking as completed
15. Write a rating and review for the customer
16. Reputation and XP updated automatically
17. View booking history and reputation screen
```

### Admin Flow

```
1. Log in with admin account
2. View admin dashboard (platform statistics)
3. Review verification queue
   → View driver documents → Approve or reject with reason
4. Review reported content
   → View reports → Take action (dismiss, warn, suspend, remove content)
5. Manage users
   → Search users → View details → Suspend or deactivate if needed
```

---

## 29. Use Cases

### UC-01: Customer Registration

| Field | Value |
|---|---|
| **Use Case ID** | UC-01 |
| **Name** | Customer Registration |
| **Actor** | Customer |
| **Description** | A new user creates an account and selects the Customer role |
| **Preconditions** | User is not registered; app is installed |
| **Main Flow** | 1. User opens app → 2. Taps "Register" → 3. Enters email, password, name, phone → 4. Selects role "Customer" → 5. Profile created → 6. Redirected to Customer home screen |
| **Alternate Flow** | 3a. User taps "Sign in with Google" → Google OAuth flow → 4. Selects role → 5. Profile created |
| **Postcondition** | User account exists in Firebase Auth. User document and customer document exist in Firestore. |

### UC-02: Driver Registration

| Field | Value |
|---|---|
| **Use Case ID** | UC-02 |
| **Name** | Driver Registration |
| **Actor** | Driver |
| **Description** | A new user creates an account, selects the Driver role, and creates a professional profile |
| **Preconditions** | User is not registered |
| **Main Flow** | 1. Register → 2. Select role "Driver" → 3. Enter professional details (bio, experience, vehicle types, languages) → 4. Profile created → 5. Redirected to Driver dashboard |
| **Postcondition** | User, driver documents created. Driver profile visible in discovery (with "New Driver" badge). |

### UC-03: Driver Sets Availability

| Field | Value |
|---|---|
| **Use Case ID** | UC-03 |
| **Name** | Manage Availability |
| **Actor** | Driver |
| **Description** | Driver creates, edits, or removes availability time slots |
| **Preconditions** | Driver is logged in with a complete profile |
| **Main Flow** | 1. Open Availability screen → 2. Tap a date → 3. Add time slot (start, end) → 4. Slot saved → 5. Shown on calendar |
| **Alternate Flow** | 2a. Tap existing slot → Edit or Delete (only if not linked to accepted booking) |
| **Postcondition** | Availability slots stored in Firestore. Visible to customers during discovery. |

### UC-04: Customer Discovers Drivers

| Field | Value |
|---|---|
| **Use Case ID** | UC-04 |
| **Name** | Discover Drivers |
| **Actor** | Customer |
| **Description** | Customer browses available drivers, applies filters, and views AI recommendations |
| **Preconditions** | Customer is logged in |
| **Main Flow** | 1. Open Home/Discovery screen → 2. View driver cards → 3. Apply filters → 4. View AI recommended section → 5. Tap a driver card → 6. View full driver profile |
| **Postcondition** | Customer has viewed one or more driver profiles. |

### UC-05: Customer Sends Booking Request

| Field | Value |
|---|---|
| **Use Case ID** | UC-05 |
| **Name** | Create Booking Request |
| **Actor** | Customer |
| **Description** | Customer sends a booking request to a specific driver |
| **Preconditions** | Customer is viewing a driver's profile; driver has availability for the requested time |
| **Main Flow** | 1. Tap "Book Driver" → 2. Enter date, time, duration, pickup location (map picker), trip type, notes → 3. Review details → 4. Submit → 5. Booking created with status `requested` → 6. Driver notified |
| **Alternate Flow** | 2a. Driver not available for requested time → Error shown, suggest different time |
| **Postcondition** | Booking document created in Firestore. Driver receives push notification. |

### UC-06: Driver Accepts/Rejects Booking

| Field | Value |
|---|---|
| **Use Case ID** | UC-06 |
| **Name** | Respond to Booking Request |
| **Actor** | Driver |
| **Description** | Driver reviews a booking request, views customer reliability, and accepts or rejects |
| **Preconditions** | Booking in `requested` state; driver is a participant |
| **Main Flow** | 1. Open notification or booking request → 2. View customer summary + trip details → 3a. Tap "Accept" → 4. Conflict check passes → 5. Status → `accepted`, slot → `booked` → 6. Customer notified |
| **Alternate Flow** | 3b. Tap "Reject" → Status → `rejected` → Customer notified. 4a. Conflict detected → Acceptance fails, error shown. |
| **Postcondition** | Booking accepted or rejected. Slot updated. Customer notified. |

### UC-07: Customer Cancels Booking

| Field | Value |
|---|---|
| **Use Case ID** | UC-07 |
| **Name** | Customer Cancels Booking |
| **Actor** | Customer |
| **Description** | Customer cancels a booking at various stages |
| **Preconditions** | Booking is in `requested`, `accepted`, or `in_progress` state |
| **Main Flow (request-stage)** | 1. Tap "Cancel" → 2. Status → `cancelled_by_customer` → No stat impact |
| **Main Flow (post-acceptance)** | 1. Tap "Cancel" → 2. Choose: "Find another driver" or "Cancel entirely" → 3. Warning shown if `in_progress` → 4. Status → `cancelled_by_customer` → 5. Stats updated → 6. If replacement chosen → discovery screen opens |
| **Postcondition** | Booking cancelled. Statistics updated if post-acceptance. Replacement flow triggered if chosen. |

### UC-08: Driver Cancels Booking

| Field | Value |
|---|---|
| **Use Case ID** | UC-08 |
| **Name** | Driver Cancels Booking |
| **Actor** | Driver |
| **Description** | Driver cancels an accepted or in-progress booking |
| **Preconditions** | Booking is `accepted` or `in_progress` |
| **Main Flow** | 1. Tap "Cancel" → 2. Enter reason → 3. Status → `cancelled_by_driver` → 4. Stats updated, reputation recalculated, XP penalty → 5. Customer notified with replacement option |
| **Postcondition** | Booking cancelled. Driver reputation impacted. Customer offered replacement. |

### UC-09: Replacement Driver

| Field | Value |
|---|---|
| **Use Case ID** | UC-09 |
| **Name** | Find Replacement Driver |
| **Actor** | Customer |
| **Description** | After a cancellation, customer finds a replacement driver |
| **Preconditions** | Booking cancelled; replacement depth < 2 |
| **Main Flow** | 1. Customer taps "Find Replacement" → 2. Discovery screen opens with pre-filled requirements → 3. Customer selects new driver → 4. New booking created with `originalBookingId` → 5. Original booking's `replacementBookingId` set |
| **Alternate Flow** | 1a. Replacement depth = 2 → System shows "Maximum replacements reached. Browse drivers manually." |
| **Postcondition** | New booking linked to original. Audit trail preserved. |

### UC-10: Review After Completion

| Field | Value |
|---|---|
| **Use Case ID** | UC-10 |
| **Name** | Write Review |
| **Actor** | Customer or Driver |
| **Description** | Participant writes a rating and review after a completed booking |
| **Preconditions** | Booking status = `completed`; reviewer is a participant; no existing review by this reviewer for this booking |
| **Main Flow** | 1. Open completed booking → 2. Tap "Write Review" → 3. Select star rating (1–5) → 4. Write comment → 5. Submit → 6. Cloud Function validates → 7. Review created → 8. Ratings updated |
| **Alternate Flow** | 6a. Validation fails (e.g., booking not completed, duplicate review) → Error message → Review not created |
| **Postcondition** | Review document created. Reviewee's average rating recalculated. |

### UC-11: Driver Verification

| Field | Value |
|---|---|
| **Use Case ID** | UC-11 |
| **Name** | Driver Submits Verification |
| **Actor** | Driver |
| **Description** | Driver uploads documents for identity verification |
| **Preconditions** | Driver has a complete profile |
| **Main Flow** | 1. Open Verification screen → 2. Upload driving license photo → 3. Upload government ID photo → 4. Submit → 5. Status → `pending` → 6. Admin notified |
| **Postcondition** | Verification document created. Status is `pending`. |

### UC-12: Admin Reviews Verification

| Field | Value |
|---|---|
| **Use Case ID** | UC-12 |
| **Name** | Admin Verifies Driver |
| **Actor** | Admin |
| **Description** | Admin reviews driver verification documents |
| **Preconditions** | Verification submission exists with status `pending` |
| **Main Flow** | 1. Open verification queue → 2. Select pending submission → 3. View documents → 4a. Approve → Status → `approved`, driver notified, verified badge shown |
| **Alternate Flow** | 4b. Reject with reason → Status → `rejected`, driver notified with reason |
| **Postcondition** | Verification status updated. Driver notified. |

### UC-13: Report a User

| Field | Value |
|---|---|
| **Use Case ID** | UC-13 |
| **Name** | Report User/Booking/Review |
| **Actor** | Customer or Driver |
| **Description** | User reports inappropriate behaviour |
| **Preconditions** | User is authenticated |
| **Main Flow** | 1. Tap "Report" on a profile, booking, or review → 2. Select reason → 3. Write description → 4. Submit → 5. Report created (silent) → 6. Admin sees report in queue |
| **Postcondition** | Report document created with status `pending`. Reported user NOT notified. |

---

## 30. Business Rules

These 23 rules are the definitive V1 contract.

| # | Rule |
|---|---|
| 1 | No payment gateway, APIs, SDKs, or payment screens in V1 |
| 2 | No advance payment collection in V1 |
| 3 | No payment gateway integration in V1 |
| 4 | No refund processing in V1 |
| 5 | No commission or platform fees in V1 |
| 6 | No premium charges in V1 |
| 7 | Reviews are available only after a booking reaches `completed` status |
| 8 | Both customer and driver can review each other after a completed booking |
| 9 | Cancelled, rejected, and expired bookings cannot receive reviews |
| 10 | Review eligibility is enforced by a backend Cloud Function, not only by the frontend |
| 11 | Driver cancellation of an accepted or in-progress booking negatively affects driver reliability and reputation |
| 12 | Customer cancellation of an accepted or in-progress booking negatively affects customer reliability statistics |
| 13 | Cancelling a booking that is still in `requested` state (before the driver responds) does NOT affect cancellation rate for either party |
| 14 | A replacement driver workflow is supported when a booking is cancelled |
| 15 | Maximum 2 replacement attempts per original booking chain |
| 16 | Original and replacement bookings are separate documents with bidirectional links, maintaining a complete audit trail |
| 17 | Driver verification (document upload + admin review) is a V1 feature |
| 18 | Customer KYC is future scope; the architecture is KYC-ready with provider abstraction fields |
| 19 | Customer privacy is protected: phone and exact address shared only after booking acceptance; drivers see summarized statistics only |
| 20 | Metrics must not be misleading — use clear terms: completion rate, cancellation rate, completed bookings, average rating |
| 21 | Do not use ambiguous language like "X out of Y rejected this driver" |
| 22 | Driver + rental vehicle marketplace is future scope; `serviceType` field exists as an extensibility stub |
| 23 | Payment and monetization features are strictly future scope — no related code, collections, or screens in V1 |

---

## 31. Error and Edge Cases

| Case | Expected Behaviour |
|---|---|
| Driver rejects booking request | Status → `rejected`. Customer notified. Slot stays available. No stat impact on either party. |
| Driver does not respond within 24 hours | Cloud Function sets status → `expired`. Both parties notified. |
| Customer cancels a `requested` booking | Status → `cancelled_by_customer`. No reliability impact. |
| Customer cancels an `accepted` booking | Status → `cancelled_by_customer`. Customer cancellation stats updated. Customer chooses: replace driver or cancel entirely. |
| Customer cancels an `in_progress` booking | Confirmation warning shown. If confirmed, same as accepted cancellation. |
| Driver cancels accepted booking | Status → `cancelled_by_driver`. Driver stats updated, reputation recalculated, XP penalty. Customer notified with replacement option. |
| Replacement driver also cancels | Second replacement booking → same cancellation flow. Customer can attempt one more replacement (max depth 2). |
| Maximum replacement depth reached (2) | Customer informed: "Automatic replacement unavailable. Browse drivers manually." |
| Duplicate review attempt | Cloud Function rejects: "Review already submitted for this booking." |
| Review before booking completion | Cloud Function rejects: "Booking is not completed." |
| Review by non-participant | Cloud Function rejects: "Not your booking." |
| Self-review attempt | Cloud Function rejects: "Cannot review yourself." |
| Two customers request same driver at same time | Both requests created. First acceptance succeeds. Second acceptance blocked by Firestore transaction (conflict detected). |
| Driver becomes unavailable after request sent | Driver can reject the request. If slot is deleted, booking expires after 24h. |
| Network failure during booking creation | Firestore offline persistence queues the write. Idempotent check prevents duplicate bookings on retry. |
| Notification delivery failure | Notification stored in `notifications` collection regardless. Visible in-app even if push fails. |
| Fake account/profile | Report mechanism available. Admin can investigate and suspend. |
| User tries to modify own rating or reputation | Firestore rules block client writes to computed fields. |
| Driver account suspended | `isSuspended = true`. Filtered from discovery. Active bookings auto-cancelled with notification. |

---

## 32. Testing Requirements

### Testing Approach

Each functional requirement in this SRS should eventually map to one or more test cases.

| Testing Level | What Is Tested | Method |
|---|---|---|
| **Unit Testing** | Utility functions (state machine, validation, scoring algorithm, date utilities) | Jest |
| **Component Testing** | UI components render correctly with different props/states | React Native Testing Library |
| **Integration Testing** | Firebase service functions, Cloud Functions, Firestore interactions | Jest + Firebase Emulators |
| **Security Testing** | Firestore rules correctly allow/deny access based on role and ownership | Firebase Emulator + rules testing library |
| **End-to-End Testing** | Complete user flows (register → book → review) | Detox or manual testing |
| **Manual Testing** | Full app walkthrough on physical Android device | Android device |

### Existing Test Cases

| ID | Scenario | Expected Result |
|---|---|---|
| TC-01 | Customer registers with valid email/password | Account created, redirected to role selection |
| TC-02 | Customer registers with existing email | Error message shown |
| TC-03 | Driver creates profile with all required fields | Profile document created in Firestore |
| TC-04 | Driver sets availability for a date | Availability slot document created |
| TC-05 | Customer sends booking request to available driver | Booking created with status `requested` |
| TC-06 | Customer requests booking for unavailable time | Error: driver not available |
| TC-07 | Driver accepts booking request | Status → `accepted`, slot → `booked` |
| TC-08 | Two customers request same driver/time, first accepted | Second acceptance blocked by conflict |
| TC-09 | Driver rejects request | Status → `rejected`, slot remains available |
| TC-10 | Customer cancels requested booking | Status → `cancelled_by_customer`, no stat impact |
| TC-11 | Driver cancels accepted booking | Status → `cancelled_by_driver`, stats and reputation updated |
| TC-12 | Customer reviews driver after completion | Review created, avgRating updated |
| TC-13 | Customer tries to review before completion | Action blocked by Cloud Function |
| TC-14 | Customer tries to modify another user's profile | Firestore rules deny write |
| TC-15 | Booking expires after 24h without response | Status → `expired` |
| TC-16 | AI recommendation returns ranked drivers | Available drivers sorted by score |
| TC-17 | Review summary generated for 5+ reviews | Summary text appears on profile |
| TC-18 | New driver appears in discovery results | Shown with "New Driver" badge and boost |
| TC-19 | Customer tries to review driver for a cancelled booking | Cloud Function rejects |
| TC-20 | Customer submits duplicate review for same booking | Cloud Function rejects |
| TC-21 | Driver reviews customer after completed booking | Review created, customer avgDriverRating updated |
| TC-22 | Customer cancels accepted booking → stats update | cancelledBookings++, cancellationRate recalculated |
| TC-23 | Driver cancels accepted booking → reputation recalculated | cancelledBookings++, reputationScore decreases, XP penalty |
| TC-24 | Customer finds replacement after driver cancellation | New booking created with originalBookingId |
| TC-25 | Cancelled booking shows link to replacement | replacementBookingId is set |
| TC-26 | Customer tries to modify own cancellationRate | Firestore rules deny write |
| TC-27 | Driver tries to modify own reputationScore | Firestore rules deny write |
| TC-28 | User submits report (type: user, reason: fraud) | Report document created with status pending |
| TC-29 | Non-participant tries to review a booking | Cloud Function rejects |
| TC-30 | Driver sees customer reliability stats in booking request | Summary displayed; phone NOT displayed |

---

## 33. Requirements Traceability Matrix

| User Req | SRS Req | Use Case | Module | Implementation | Test Case |
|---|---|---|---|---|---|
| Customer can find drivers | FR-M4-01 | UC-04 | M4: Discovery | TBD | TC-05, TC-06, TC-18 |
| Customer can book a driver | FR-M7-01 | UC-05 | M7: Booking | TBD | TC-05, TC-06 |
| Driver controls availability | FR-M5-01 | UC-03 | M5: Availability | TBD | TC-04 |
| Driver accepts/rejects requests | FR-M7-04, FR-M7-05 | UC-06 | M7: Booking | TBD | TC-07, TC-08, TC-09 |
| Customer can cancel booking | FR-M7-07 | UC-07 | M7: Booking | TBD | TC-10, TC-22 |
| Driver can cancel booking | FR-M7-10 | UC-08 | M7: Booking | TBD | TC-11, TC-23 |
| Customer can review driver | FR-M8-01 | UC-10 | M8: Reviews | TBD | TC-12, TC-13, TC-19, TC-20 |
| Driver can review customer | FR-M8-02 | UC-10 | M8: Reviews | TBD | TC-21, TC-29 |
| Replacement driver flow | FR-M17-01 | UC-09 | M17: Replacement | TBD | TC-24, TC-25 |
| Driver verification | FR-M10-01 | UC-11 | M10: Verification | TBD | — |
| Admin verifies driver | FR-M10-03 | UC-12 | M15: Admin | TBD | — |
| Report user/booking/review | FR-M16-01 | UC-13 | M16: Reporting | TBD | TC-28 |
| AI recommendation | FR-M11-01 | UC-04 | M11: AI | TBD | TC-16 |
| Review summary | FR-M12-01 | — | M12: AI Summary | TBD | TC-17 |
| Security: computed fields protected | NFR-Security | — | Security | TBD | TC-14, TC-26, TC-27 |

> **Note:** "TBD" in the Implementation column means development has not started. These will be updated as features are built.

---

## 34. Agile Development Plan

### Process

The project follows an Agile/Scrum-inspired iterative process:

```
Requirement Analysis
  → SRS (this document)
    → UI/UX Design (Figma)
      → Architecture & Database Design
        → Development (2-week sprints)
          → Testing
            → Real-User Feedback
              → Improvement / Next Sprint
```

### Sprint Structure

- Each sprint is approximately **2 weeks**
- Total estimated timeline: **14–16 weeks** (7 phases)
- Each sprint has a clear deliverable
- Requirements can evolve through validated user feedback, but changes must be recorded using the change management process (Section 35)

### Development Phases

| Phase | Weeks | Focus | Deliverable |
|---|---|---|---|
| 1 | 1–2 | Foundation | Auth, roles, navigation, base UI |
| 2 | 3–4 | Profiles & Discovery | Profile CRUD, driver listing, availability, rates |
| 3 | 5–7 | Booking System | Booking lifecycle, cancellation, replacement, conflict prevention |
| 4 | 8–9 | Reviews & Reputation | Two-sided reviews, reputation scoring, XP, reporting |
| 5 | 10–11 | Verification & Admin | Driver verification, admin panel, user management |
| 6 | 12–13 | AI Features | Recommendations, review summarization, filters |
| 7 | 14–16 | Polish & Notifications | Push notifications, error handling, testing, documentation |

---

## 35. Requirement Change Management

### Process

If a requirement needs to change after this SRS is finalized:

1. **Change Request** — Clearly describe what needs to change and why
2. **Impact Analysis** — Identify which modules, screens, database fields, security rules, and test cases are affected
3. **Approval** — Change must be reviewed and approved by the project lead
4. **Update Documents** — Update SRS, plan.md, and any affected design documents
5. **Update Test Cases** — Add or modify test cases for the changed requirement
6. **Record Change** — Log the change in the change history with date, description, and reason

### Change History

| Date | Version | Change | Reason |
|---|---|---|---|
| 28 Sep 2026 | 1.0 | Initial SRS created | Project kickoff |

---

## 36. Future Scope

The following features are explicitly **NOT** part of V1 but the architecture is designed to support them in future versions:

| Feature | Description | Architecture Readiness |
|---|---|---|
| **Online Payments** | Payment gateway integration (Razorpay, Stripe, etc.) for advance payment and settlement | Booking model supports `agreedRate`; payment collection can be added |
| **Platform Commission** | Charge a percentage fee on bookings | Business logic can be added in Cloud Functions |
| **Premium Features** | Premium bookings, featured driver listings | Can be layered on top of existing discovery |
| **Customer KYC** | Aadhaar-based identity verification for customers | `verificationProvider`, `verificationReference`, `verificationMethod` fields already exist |
| **Driver + Rental Vehicle** | Customer can book a driver WITH a rental car | `serviceType` field exists (`'driver_with_vehicle'`); separate vehicles collection can be added |
| **Live GPS Tracking** | Real-time location tracking during a trip | Location infrastructure exists; real-time tracking can be added |
| **SOS / Emergency** | Emergency button during trip | Can be added as a booking-state action |
| **In-App Chat** | Real-time messaging between customer and driver | Firebase Realtime Database or Firestore can support this |
| **Car Rental (Without Driver)** | Customer rents a vehicle without a driver | Separate product vertical; vehicles collection needed |
| **Carpool / Shared Driver** | Multiple customers share a driver for similar routes | Complex matching; future ML-based feature |
| **City Expansion** | Expand to multiple cities with localized features | Firestore data model is location-independent |
| **Advanced ML Matching** | Machine learning-based recommendation trained on booking history | Architecture supports swapping scoring engine in Cloud Function |
| **Refund Processing** | Automatic refund handling for cancelled paid bookings | Depends on payment integration |
| **Advanced Analytics** | Detailed reporting and analytics dashboard for admin | Can query Firestore data; consider BigQuery export for heavy analytics |

---

## 37. Open Decisions / TBD Section

The following decisions have been intentionally deferred to their respective development phases. Do NOT assume values — discuss with the project lead when the relevant phase begins.

| # | Decision | Options | Phase |
|---|---|---|---|
| D-1 | What documents are required for driver verification? | Driving license only? + ID proof? + Address proof? | Phase 5 |
| D-2 | Booking request expiry timeout | 12h? 24h? 48h? | Phase 3 (recommended: 24h) |
| D-3 | Can a customer request a driver not explicitly available? | Strict vs. flexible | Phase 2 (recommended: strict) |
| D-4 | Is the base rate binding or indicative? | Binding vs. indicative | Phase 2 (recommended: indicative) |
| D-5 | Can drivers set a minimum booking duration? | Yes / No | Phase 3 (recommended: not in MVP) |
| D-6 | How is outstation pricing handled? | Per-day? Per-km? Combination? | Phase 2 (recommended: per-day) |
| D-7 | Is in-app chat needed for V1? | Chat vs. phone call only | Phase 7 (recommended: phone call for MVP) |
| D-8 | Can a customer book the same driver for multiple consecutive days? | Single booking vs. separate per day | Phase 3 (recommended: single booking) |
| D-9 | Who marks a booking as "completed"? | Customer? Driver? Both? Auto? | Phase 3 (recommended: either party + auto-complete after 24h) |
| D-13 | Gemini API model for review summarization | Gemini 1.5 Flash vs. Gemini 1.5 Pro | Phase 6 (recommended: Flash) |
| D-14 | How to handle driver location? | Manual city selection vs. GPS | Phase 2 (recommended: manual city) |
| D-15 | State management library | Context API vs. Zustand vs. Redux | Phase 1 (recommended: Context API) |
| D-16 | App Store deployment strategy | Internal → closed → production testing | End of project |

---

## 38. Glossary

| Term | Simple Explanation |
|---|---|
| **MVP** | Minimum Viable Product — the smallest version of the product that provides core value and can be tested with real users |
| **V1** | Version 1 — the first complete release of the application |
| **SRS** | Software Requirements Specification — this document; describes what the software must do |
| **KYC** | Know Your Customer — identity verification process to confirm a user is who they claim to be |
| **RBAC** | Role-Based Access Control — a security approach where permissions are assigned based on a user's role (customer, driver, admin) |
| **Cloud Function** | A piece of server-side code that runs on Google's servers without us managing a server; triggered by events or HTTP calls |
| **Firestore** | Cloud Firestore — Google's NoSQL document database that stores data as JSON-like documents organized in collections |
| **FCM** | Firebase Cloud Messaging — Google's service for sending push notifications to mobile devices |
| **Reputation Score** | A composite number (0–100) that summarizes a driver's overall reliability and quality based on multiple factors |
| **XP** | Experience Points — a gamification score that increases with positive actions and decreases with negative ones; determines a driver's level (New, Beginner, Pro, etc.) |
| **Cancellation Rate** | The percentage of confirmed (accepted) bookings that were cancelled by the user; does NOT include request-stage withdrawals |
| **Completion Rate** | The percentage of confirmed bookings that were successfully completed |
| **Audit Trail** | A record of all changes and events related to a booking, preserved as historical data that cannot be modified or deleted |
| **Replacement Booking** | A new booking created to replace a cancelled one, linked to the original through `originalBookingId` and `replacementBookingId` |
| **API** | Application Programming Interface — a way for different software systems to communicate with each other |
| **TypeScript** | A programming language that adds type safety to JavaScript, helping catch errors during development |
| **React Native** | A framework for building mobile apps using JavaScript/TypeScript that work on both Android and iOS |
| **Firebase** | Google's cloud platform providing backend services (authentication, database, storage, functions, notifications) |
| **Gemini API** | Google's large language model API, used in this project to generate AI-powered review summaries |
| **Denormalization** | Storing computed or duplicated data on a document to avoid expensive queries; example: storing `avgRating` on the driver document instead of calculating it from all reviews every time |
| **Firestore Transaction** | A database operation that reads and writes data atomically — either everything succeeds or everything is rolled back; used to prevent race conditions like double-booking |
| **Callable Cloud Function** | A Cloud Function that the mobile app calls directly (like a remote function call), as opposed to a function triggered by a database event |
| **Admin SDK** | Firebase's server-side library that bypasses security rules; used by Cloud Functions to perform trusted operations |

---

*End of Software Requirements Specification — Version 1.0*
