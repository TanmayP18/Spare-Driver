# Driver Schedule Model

## The Old Model (Availability Slots)
Previously, drivers were assumed UNAVAILABLE by default. They had to manually input specific time ranges when they *were* available. This was cumbersome and did not align with typical on-demand driver behavior.

## The New Model (Block-based Unavailability)
Drivers are now considered **AVAILABLE BY DEFAULT**. 
The calendar only tracks blocks of time when the driver is NOT available.

### Block Types
1. **UNAVAILABLE**: Driver-generated blocks. A driver explicitly selects a date, start time, and end time to mark themselves as busy (e.g., for personal work).
2. **BOOKED**: System-generated blocks. When a driver *accepts* a booking request, the system automatically creates a BOOKED block for that booking's duration. 

### Overlap & Conflict Logic
- If a customer requests a booking that overlaps with an active UNAVAILABLE or BOOKED block, the driver will **not** appear in search results.
- Overlap formula: `requestedStart < blockEnd AND requestedEnd > blockStart`
- Completed bookings become historical and no longer act as active blocks (though they are in the past anyway).
- Cancelled bookings have their BOOKED block removed or ignored, freeing up the driver's schedule again.

### Benefits
- Vastly reduced friction for drivers.
- Prevents double-booking automatically.
- Matches industry standards for on-demand platforms.
