# Firebase Integration Map

This map outlines the transition from the current mock services to the future Firebase architecture.

## 1. authService.ts
*   **Current:** Mock timeouts (`setTimeout`) resolving void promises.
*   **Future:** Firebase Authentication (Email/Password).
*   **Collection:** N/A (Uses Firebase Auth internal system).
*   **Reads/Writes:** `signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`.
*   **Security:** Users must be authenticated to access any other collections.

## 2. driverService.ts & adminService.ts (User Data)
*   **Current:** In-memory `MOCK_USERS` and `MOCK_DRIVERS` arrays.
*   **Future:** Firestore `users` collection.
*   **Document Structure:**
    *   `users/{userId}` (Fields: role, name, status, rating, completedTrips, verificationStatus)
*   **Reads:** Customers reading available drivers. Admins reading all users.
*   **Writes:** Drivers updating profiles. Admins updating verification statuses.
*   **Security:** Users can read/write their own document. Customers can read driver profiles. Admins can read/write all.

## 3. bookingService.ts
*   **Current:** In-memory `MOCK_BOOKINGS` array.
*   **Future:** Firestore `bookings` collection.
*   **Document Structure:**
    *   `bookings/{bookingId}` (Fields: customerId, driverId, date, time, status, rate, pickupLocation)
*   **Reads:** Customer reads where `customerId == uid`. Driver reads where `driverId == uid`.
*   **Writes:** Customers create bookings. Drivers update status (`accepted`, `in_progress`, `completed`).
*   **Security:** Strictly limited to the participants (Customer/Driver) of that specific booking ID.

## 4. availabilityService.ts
*   **Current:** In-memory `MOCK_AVAILABILITY` array.
*   **Future:** Firestore `availabilitySlots` collection.
*   **Document Structure:**
    *   `availabilitySlots/{slotId}` (Fields: driverId, date, startTime, endTime)
*   **Reads:** Customers searching for drivers matching their `TripRequirements`.
*   **Writes:** Drivers creating/deleting their own slots.
*   **Security:** Public read. Write restricted to `driverId == uid`.

## 5. notificationService.ts
*   **Current:** In-memory `MOCK_NOTIFICATIONS`.
*   **Future:** Firestore `notifications` collection + FCM (Firebase Cloud Messaging).
*   **Reads:** User reads where `userId == uid`.
*   **Writes:** Cloud Functions trigger writes based on booking updates.
*   **Security:** Read restricted to owner. Write restricted to Admin/Cloud Functions.

## 6. interactionService.ts (Reports & Reviews)
*   **Current:** Mock functions returning objects.
*   **Future:** Firestore `reviews` and `reports` collections.
*   **Reads:** Reviews are public. Reports are Admin-only.
*   **Writes:** Authenticated customers/drivers can create.
*   **Security:** Reports strictly blocked from being read by the `reportedUserId`.
