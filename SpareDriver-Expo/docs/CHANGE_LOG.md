# Change Log

## Date: 2026-10-03
### Changed
- **Driver Schedule Model**: Changed business logic for driver availability. Drivers are now AVAILABLE by default. They no longer manually enter availability slots. Instead, they can explicitly mark themselves as UNAVAILABLE for certain periods. 
- **Automatic Booking Blocks**: When a booking is accepted, the system automatically creates a `BOOKED` block in the driver's schedule to prevent double-booking.
- **Driver Search Logic**: Customer driver discovery now filters out drivers who have an active `BOOKED` or `UNAVAILABLE` block that overlaps with the requested date and time.
