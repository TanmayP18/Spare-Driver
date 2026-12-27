/**
 * Safety Task 3 — 4-digit start-trip handover OTP + late-night / overtime safety check-in.
 *
 * The OTP is derived client-side (no Firestore write), so it needs no rules change. A stored
 * `startOtp` on the booking is honoured when present. The customer screen displays the PIN;
 * the driver screen only verifies what the customer reads out and never renders the value.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { calculateDaysCount } from './pricingUtils';
import { normalizeDateToIso } from './scheduleUtils';

export const LATE_NIGHT_START_HOUR = 22;
export const LATE_NIGHT_END_HOUR = 5;
export const CHECK_IN_SNOOZE_MS = 60 * 60 * 1000;
export const OVERTIME_GRACE_MS = 60 * 60 * 1000;

export interface StartOtpBookingLike {
  id: string;
  customerId?: string;
  driverId?: string;
  startDate?: string;
  date?: string;
  startOtp?: string | number | null;
}

const OTP_PATTERN = /^\d{4}$/;

/** FNV-1a 32-bit hash, deterministic across platforms. */
const fnv1a = (input: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};

export const getExpectedStartTripOtp = (booking: StartOtpBookingLike): string => {
  const stored = booking.startOtp != null ? String(booking.startOtp).trim() : '';
  if (OTP_PATTERN.test(stored)) return stored;
  const seed = [
    booking.id || '',
    booking.customerId || '',
    booking.driverId || '',
    booking.startDate || booking.date || '',
  ].join('|');
  return String(1000 + (fnv1a(seed) % 9000));
};

export const verifyStartTripOtp = (entered: string, expected: string): boolean => {
  const value = String(entered ?? '').trim();
  const target = String(expected ?? '').trim();
  return OTP_PATTERN.test(value) && OTP_PATTERN.test(target) && value === target;
};

export interface StartOtpVisibilityLike {
  status?: string;
  escrowStatus?: string;
  startConfirmation?: { status?: string } | null;
}

/**
 * The customer needs the PIN once the booking is confirmed (escrow paid → `accepted`) and the
 * trip has not started yet. Hidden for pending, in-progress, finished and cancelled bookings,
 * and while a safety concern is open on the start request.
 */
export const shouldShowCustomerStartOtp = (booking: StartOtpVisibilityLike | null | undefined): boolean => {
  if (!booking) return false;
  if (booking.status !== 'accepted' && booking.status !== 'confirmed') return false;
  if (booking.startConfirmation?.status === 'safety_concern') return false;
  return true;
};

// --- Check-in ----------------------------------------------------------------------------

export const isLateNightHour = (date: Date): boolean => {
  const hour = date.getHours();
  return hour >= LATE_NIGHT_START_HOUR || hour < LATE_NIGHT_END_HOUR;
};

export type SafetyCheckInReason = 'late_night' | 'overtime' | null;

export interface SafetyCheckInInput {
  status?: string;
  now: number;
  expectedEndTime?: number | null;
  lastCheckInAt?: number | null;
}

export interface SafetyCheckInResult {
  shouldPrompt: boolean;
  reason: SafetyCheckInReason;
  recentlyCheckedIn: boolean;
}

export const evaluateSafetyCheckIn = ({
  status,
  now,
  expectedEndTime,
  lastCheckInAt,
}: SafetyCheckInInput): SafetyCheckInResult => {
  const recentlyCheckedIn = Boolean(lastCheckInAt && now - lastCheckInAt < CHECK_IN_SNOOZE_MS);
  if (status !== 'in_progress') {
    return { shouldPrompt: false, reason: null, recentlyCheckedIn };
  }
  const isLateNight = isLateNightHour(new Date(now));
  const isOvertime = Boolean(expectedEndTime && now > expectedEndTime + OVERTIME_GRACE_MS);
  const reason: SafetyCheckInReason = isOvertime ? 'overtime' : isLateNight ? 'late_night' : null;
  return {
    shouldPrompt: reason !== null && !recentlyCheckedIn,
    reason,
    recentlyCheckedIn,
  };
};

export interface TripEndBookingLike {
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  durationHours?: number;
  startConfirmation?: { confirmedAt?: string | null } | null;
}

const DEFAULT_TRIP_HOURS = 4;
const DAILY_DUTY_HOURS = 8;

/**
 * Real epoch ms at which the trip is expected to end. Prefers the actual confirmed start
 * time; otherwise uses the scheduled local date/time. Returns null when it cannot be derived.
 */
export const getExpectedTripEndTime = (booking: TripEndBookingLike | null | undefined): number | null => {
  if (!booking) return null;
  const firstDay = booking.startDate || booking.date;
  const days = firstDay ? calculateDaysCount(firstDay, booking.endDate) : 1;
  const dutyHours = booking.durationHours && booking.durationHours > 0 ? booking.durationHours : DEFAULT_TRIP_HOURS;
  // `durationHours` of a multi-day trip is the total duty over all days; the trip ends after the last day's duty.
  const lastDayHours = days > 1 ? DAILY_DUTY_HOURS : dutyHours;
  const hours = (days - 1) * 24 + lastDayHours;
  const confirmedAt = booking.startConfirmation?.confirmedAt;
  if (confirmedAt) {
    const start = Date.parse(confirmedAt);
    if (!Number.isNaN(start)) return start + hours * 3600000;
  }
  const day = booking.endDate || booking.startDate || booking.date;
  const dateMatch = day ? /^(\d{4})-(\d{2})-(\d{2})/.exec(normalizeDateToIso(day)) : null;
  if (!dateMatch) return null;
  const timeMatch = booking.startTime ? /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(booking.startTime) : null;
  let h = timeMatch ? Number(timeMatch[1]) : 0;
  const m = timeMatch ? Number(timeMatch[2]) : 0;
  const meridiem = timeMatch?.[3]?.toUpperCase();
  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  const start = new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]), h, m);
  return start.getTime() + lastDayHours * 3600000;
};

// --- Persistence -------------------------------------------------------------------------

export const safetyCheckInCacheKey = (bookingId: string) => `@spare_driver/safety_checkin/${bookingId}`;

export const loadLastCheckInTimestamp = async (bookingId: string): Promise<number | null> => {
  if (!bookingId) return null;
  try {
    const raw = await AsyncStorage.getItem(safetyCheckInCacheKey(bookingId));
    if (!raw) return null;
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  } catch {
    return null;
  }
};

export const saveLastCheckInTimestamp = async (bookingId: string, ts: number): Promise<void> => {
  if (!bookingId) return;
  try {
    await AsyncStorage.setItem(safetyCheckInCacheKey(bookingId), String(ts));
  } catch {
    // Best effort: a failed write only means the banner may prompt again.
  }
};
