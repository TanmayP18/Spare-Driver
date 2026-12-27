import type { TranslationKey } from '../i18n/translations';

/**
 * Service errors carry a stable `code` and an English message meant for logs. This maps each code
 * to a sentence the person can act on, in their own language.
 */
const KEY_BY_CODE: Record<string, TranslationKey> = {
  outstation_unlock_required: 'ogAcceptLocked',
  extension_pending_block: 'extBlockRequestCompletionDriver',
  extension_date_conflict: 'extDriverConflictErr',
  extension_expired: 's2ErrChanged',
  extension_not_pending: 's2ErrChanged',
  extension_ineligible_status: 's2ErrChanged',
  schedule_conflict: 's2ErrSchedule',
  overlapping_active_trip: 's2ErrTripRunning',
  trip_start_date_locked: 's2ErrStartDate',
  trip_end_date_locked: 's2ErrEndDate',
  invalid_status: 's2ErrChanged',
  invalid_transition: 's2ErrChanged',
  stale_offer: 's2ErrChanged',
  no_pending_offer: 's2ErrChanged',
  negotiation_closed: 's2ErrChanged',
  no_cancel_request: 's2ErrChanged',
  not_found: 's2ErrChanged',
  payment_window_expired: 's3PayWindowClosed',
  own_offer: 's2ErrOwnOffer',
  invalid_amount: 's2ErrAmount',
  invalid_extra_charges: 'invalidTollsError',
  no_standard_price: 's2ErrNoPrice',
  driver_suspended: 's2ErrSuspended',
  car_drop_verified_driver_only: 's2ErrCarDrop',
  car_drop_handover_invalid: 's2ErrCarDropProof',
  handover_incomplete: 's2ErrHandoverIncomplete',
  handover_locked: 's2ErrHandoverLocked',
  missing_odometer_photo: 'handoverErrPhotoRequired',
  invalid_odometer: 's2ErrOdometer',
  photo_budget_exceeded: 's2ErrPhotosLarge',
  fleet_vehicle_busy: 'fdCarBusyMessage',
};

/** The key for a failed action. Unknown errors use the screen's own `fallback`, never raw text. */
export function actionErrorKey(error: unknown, fallback: TranslationKey): TranslationKey {
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  if (/(^|\/)(unavailable|network-request-failed|deadline-exceeded)$/.test(code)) return 's2ErrNetwork';
  return KEY_BY_CODE[code] ?? fallback;
}
