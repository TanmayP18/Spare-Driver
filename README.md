# Spare Driver — Freelance Driver Hiring and Booking Application

## Project Overview

**Spare Driver** is a structured digital marketplace (mobile application) designed to connect vehicle owners with independent, temporary freelance drivers. 

The core concept operates similarly to freelance platforms like Upwork or Fiverr, but tailored specifically for the driving industry. Instead of traditional ride-hailing where the platform assigns a driver and vehicle, Spare Driver empowers customers to hire verified drivers for their *own* vehicles. Customers can browse, compare ratings, read reviews, and directly request specific drivers based on their unique requirements.

## Problem Statement

Vehicle owners frequently require temporary drivers for family events, outstation trips, business travel, or health reasons. The current process of finding a reliable driver is informal, relies heavily on word-of-mouth, lacks transparency, and provides no way to verify a driver's background or hold anyone accountable. Spare Driver solves this by providing a unified, transparent digital platform built on trust, verified profiles, and comprehensive peer reviews.

## Project Objectives

- Create a structured mobile marketplace for temporary driver hiring.
- Empower drivers to create professional profiles, set their own rates, and manage availability.
- Implement a robust booking lifecycle (request → accept → in progress → complete).
- Build a multi-factor reputation system based on reliability, experience, and peer ratings.
- Provide AI-assisted driver recommendations and AI-generated review summaries.
- Ensure platform trust and safety through driver verification and reporting mechanisms.

## Version 1 (V1) Scope

**V1 (Minimum Viable Product)** focuses on the core mechanics of the marketplace, foundational user experience, and backend enforcement (rules and state machines). 

*Note: V1 is built as an academic capstone engineering project and explicitly avoids high-friction commercial features like payment gateways, advance payments, commissions, and live GPS tracking.*

### Core Features
- **Authentication:** Email/Password and Google Sign-In with Role-Based Access Control.
- **Profile Management:** Customer statistics and Driver professional portfolios.
- **Driver Discovery & Availability:** Calendar-based slot management, advanced filtering, and sorting.
- **Booking State Machine:** Strict lifecycle enforcement with request, acceptance, and cancellation flows.
- **Replacement Driver Workflow:** Automated rebooking chain (max 2 attempts) when a driver cancels.
- **Ratings & Reviews:** Two-sided feedback system available strictly after completed bookings.
- **Reputation & XP:** Gamified XP levels and an intelligent 0-100 reputation score.

### User Roles
1. **Customer:** End-user looking to hire a temporary driver for their vehicle.
2. **Driver:** Independent freelance professional providing driving services.
3. **Admin:** Platform moderator managing user accounts, verifications, and reports.

## Technology Stack

- **Frontend:** React Native CLI (TypeScript)
- **Backend / Platform:** Firebase (Blaze Plan)
- **Database:** Cloud Firestore (NoSQL)
- **Serverless Logic:** Firebase Cloud Functions v2
- **Storage & Notifications:** Firebase Storage, Firebase Cloud Messaging (FCM)
- **Maps:** Google Maps API (Distance Matrix, Geocoding)
- **AI Integration:** Gemini API (Google LLM)

## AI Features
- **Driver Recommendation:** A weighted intelligent scoring algorithm that ranks drivers based on availability, proximity, rating, experience, and reliability, providing explainable matches to the customer.
- **Review Summarization:** LLM-generated insights summarizing common themes from a driver's past reviews, executed via Cloud Functions.

## Security & Trust Features
- **Strict Role-Based Access Control (RBAC):** Firestore security rules restrict data access exclusively to participants.
- **Backend Computed Fields:** Critical metrics (e.g., cancellation rate, reputation) are locked from client writes and computed securely on the server.
- **Driver Verification:** Manual document review system (KYC-ready architecture).
- **Silent Reporting:** Dedicated Trust & Safety reporting system separate from public reviews.

## Software Engineering Approach

The project adheres to a rigorous Agile development methodology:
1. Requirement Analysis (SRS)
2. UI/UX Design (Figma)
3. System Architecture & Database Design
4. Iterative Development (Sprints)
5. Testing
6. Real-World Feedback & Validation (Kolhapur initial test group)

---

## Current Project Status

✅ **Requirement Analysis and SRS Finalization:** COMPLETED.
⏳ **UI/UX and System Architecture/Design:** NEXT PHASE.
❌ **Application Implementation (Coding):** HAS NOT STARTED YET. 

*All technical details, business rules, and architectural decisions are documented in the `SRS_v1.1` and `plan.md` files.*
