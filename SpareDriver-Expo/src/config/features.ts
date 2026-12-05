/**
 * Feature flags for functionality that depends on backend configuration or rules.
 * privateTripDetails stays false until the matching proposed Firestore rules
 * for bookings/{id}/private/trip are deployed.
 */
export const FEATURES = {
  /**
   * Store the exact pickup/destination in bookings/{id}/private/trip,
   * shared with the driver only after acceptance (SRS section 15).
   * Enabled alongside client-to-firestore.rules Spark-plan alignment.
   */
  privateTripDetails: true,
};
