export interface AvailabilitySlot {
  id: string;
  driverId: string;
  date: string;
  startTime: string;
  endTime: string;
}

// Updating index.ts to export this new type (I'll do that by updating types/index.ts).
