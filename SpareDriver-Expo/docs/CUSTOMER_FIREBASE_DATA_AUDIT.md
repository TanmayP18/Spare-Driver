# Customer Firebase Data Audit

| Screen | Current data source | Expected Firebase source | Status |
|--------|---------------------|--------------------------|--------|
| CustomerHome | Hardcoded `MOCK_CUSTOMER` | `users/{uid}` | MOCK |
| CustomerProfile | Hardcoded `MOCK_CUSTOMER` | `users/{uid}` | MOCK |
| BookingHistory | `MOCK_BOOKINGS` via mock `bookingService` | `bookings` collection | MOCK |
| BookingDetails | `MOCK_BOOKINGS` via mock `bookingService` | `bookings/{id}` | MOCK |
| Notifications | `MOCK_NOTIFICATIONS` via mock `interactionService` | `notifications` collection | MOCK |
| TripRequirements | Form input state (transient) | N/A (State passed to search) | NOT IMPLEMENTED (Firebase wise) |
| AvailableDrivers | `driverService.getAvailableDrivers()` | `users` + `blocks` collection | PARTIALLY FUNCTIONAL (Drivers are from Firebase, availability is mock) |
| DriverProfile | `driverService.getDriverById()` | `users/{id}` | FULLY FUNCTIONAL |
| ReplacementDriverDiscovery| Hardcoded list | `users` + `blocks` collection | MOCK |
| WriteReview | Local state, mock service | `reviews` collection | MOCK |

## Conclusion
The majority of the Customer UI remains mocked. We will progressively replace this with Firestore data starting with the Profile and Home screens.
