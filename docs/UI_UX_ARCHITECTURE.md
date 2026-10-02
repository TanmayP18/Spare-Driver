# Spare Driver UI/UX Architecture

**Status:** APPROVED UI/UX ARCHITECTURE BASELINE
**Source of Truth:** SRS_v1.1
**Implementation Status:** Not Started
**D-3 Status:** TBD

---

## 1. Customer Screen Architecture
1. **Customer Home:** Dashboard entry point.
2. **Trip Requirements / Search:** Dedicated input screen (Date, Time, Duration, Location).
3. **Available Drivers:** List of drivers matching availability.
4. **Filter & Sort:** Refinement options.
5. **Driver Profile:** Detailed view, stats, Gemini summary.
6. **Booking Review:** Final confirmation combining trip intent with driver data.
7. **Booking Request Sent:** Success state.
8. **Booking Details / Status:** Active trip management/tracker.
9. **Replacement Driver Discovery:** Triggered on cancel, pre-fills trip requirements.
10. **Booking History:** Active, past, and cancelled bookings.
11. **Write Review:** Post-completion rating and text.
12. **Notifications:** FCM alerts sourced from Firestore.
13. **Customer Profile:** User details.
14. **Customer Reliability:** Computed stats (cancellation/completion rates).

## 2. Driver Screen Architecture
15. **Driver Home / Dashboard:** Quick stats and daily schedule.
16. **Booking Requests:** Queue of incoming work.
17. **Booking Request Details:** Customer evaluation before accept/reject.
18. **Booking Details / Status:** Active trip management.
19. **Availability Management:** Calendar and time-slot adder.
20. **Driver Profile:** Public appearance preview.
21. **Edit Driver Profile:** Bio, languages, vehicles.
22. **Rate Management:** Hourly, outstation, night rates.
23. **Reputation / XP:** Gamification stats and scores.
24. **Reviews:** List of received reviews.
25. **Verification:** Document upload (DL, Gov ID).
26. **Notifications:** FCM alerts sourced from Firestore.

## 3. Admin Screen Architecture
*   **A1. Admin Dashboard:** High-level metrics hub.
*   **A2. Driver Verification Queue:** List of pending documents.
*   **A3. Verification Details:** View and approve/reject documents.
*   **A4. Reports:** Moderation queue for flagged content.
*   **A5. Report Details:** Review specific flagged user/booking/review.
*   **A6. User Management:** Search and list all users.
*   **A7. User Details:** Apply moderation (suspend/deactivate).
*   **A8. Statistics / Platform Overview:** Detailed platform health metrics.

## 4. Shared / Auth Screens
27. **Splash:** App initialization.
28. **Login:** Email / Google OAuth.
29. **Registration:** Account creation.
30. **Role Selection:** Customer / Driver routing.
31. **Forgot Password:** Password reset flow.
32. **Edit Profile:** Base profile editing shared logic.
33. **Report User:** Trust & Safety silent reporting.

---

## 5. Customer Navigation Flow
```text
CustomerAppNavigator
├── Tab: Home
│   ├── Customer Home (1)
│   ├── Trip Requirements / Search (2)
│   ├── Available Drivers (3)
│   │   └── Filter & Sort Modal (4)
│   ├── Driver Profile (5)
│   │   └── Report Modal (33)
│   ├── Booking Review (6)
│   └── Request Sent Modal (7)
├── Tab: Bookings
│   ├── Booking History (10)
│   └── Booking Details / Status (8)
│       ├── Replace Flow (9)
│       └── Write Review Modal (11)
├── Tab: Notifications (12)
└── Tab: Profile (13, 14, 32)
```

## 6. Driver Navigation Flow
```text
DriverAppNavigator
├── Tab: Dashboard
│   ├── Driver Home (15)
│   └── Booking Request Details (17)
├── Tab: Availability (19)
├── Tab: Bookings
│   ├── Booking Requests (16)
│   └── Booking Details / Status (18)
│       └── Write Review Modal (11)
├── Tab: Notifications (26)
└── Tab: Profile
    ├── Driver Profile & Rep (20, 23, 24)
    ├── Edit Profile & Rates (21, 22)
    └── Verification (25)
```

## 7. Admin Navigation Flow
```text
AdminAppNavigator
├── Tab: Dashboard (A1)
├── Tab: Verification
│   ├── Verification Queue (A2)
│   └── Verification Details (A3)
├── Tab: Reports
│   ├── Reports List (A4)
│   └── Report Details (A5)
├── Tab: Users
│   ├── User Management (A6)
│   └── User Details (A7)
└── Tab: Statistics (A8)
```

---

## 8. Primary Customer Journey

The core search-first data flow for the Customer:

**Customer Home** 
→ **Trip Requirements** *(Enter Date, Time, Duration, Location)*
→ **Available Drivers** *(System filters by matching availabilitySlots)*
→ **Recommended / Filter / Sort** *(Intelligent ranking / manual refinement)*
→ **Driver Profile** *(Evaluate stats & reviews)*
→ **Booking Review** *(Confirm merged trip + driver details)*
→ **Booking Request** *(Write to Firestore)*
→ **Booking Lifecycle** *(Wait for Driver response)*

---

## 9. Unresolved TBD Items

*   **[Decision D-3]: "Can a customer request a driver not explicitly available?"**
    *   This remains strictly **TBD** for future phases. It will eventually dictate whether drivers without configured availability slots appear in the "Available Drivers" list with a fallback state (e.g., "Request to check availability"), or if they are completely hidden.

---

## 10. Identified [Interpretation] Items

The following items are UX/Layout choices that fulfill the SRS logically but adapt the requirements to mobile design best practices:

*   **[Interpretation] Modal Usage:** Using Bottom Sheets/Modals for Filters (4), Writing Reviews (11), Reporting Users (33), and Success states (7) to keep the user anchored in their current context rather than pushing full screens.
*   **[Interpretation] Merged Profile Stats:** Placing the Customer's computed "Reliability" stats directly inside their "Profile" tab (13 & 14 merged logically) rather than creating an isolated top-level screen.
*   **[Interpretation] Driver Notifications Tab:** Giving Drivers a dedicated "Notifications" tab (26) to mirror the Customer experience and surface important FCM alerts reliably in the bottom navigation.
*   **[Interpretation] "Recommended" Default:** Treating the AI Recommendation as the default intelligent ranking list view, rather than just a manual sort toggle.

---

## Before Implementation

The next phase of the Spare Driver project is visual UI/UX design in Figma. This UI/UX Architecture document will serve as the exact blueprint for the wireframes and high-fidelity mockups. 

React Native implementation will only begin after the visual designs have been finalized against this architecture.
