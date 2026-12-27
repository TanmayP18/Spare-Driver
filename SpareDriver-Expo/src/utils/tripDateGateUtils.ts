import { Booking } from '../types';
import { formatIsoToDisplay, parseDateToParts } from './scheduleUtils';

/** India Standard Time offset (UTC+05:30) in milliseconds. */
export const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export interface StartDateGateResult {
  allowed: boolean;
  reason?: 'before_start_date' | 'after_start_date' | 'invalid_date';
  startDate: string;
  startDateDisplay: string;
  todayIST: string;
}

export interface EndDateGateResult {
  allowed: boolean;
  reason?: 'before_start_date' | 'before_end_date' | 'invalid_date';
  effectiveEndDate: string;
  effectiveEndDateDisplay: string;
  isMultiDay: boolean;
  todayIST: string;
}

/**
 * Returns the current calendar date (`YYYY-MM-DD`) strictly in IST (UTC+05:30).
 * Never uses raw UTC `.toISOString().slice(0, 10)` so 00:00–05:29 IST never shifts to yesterday.
 */
export function getTodayIST(now: Date = new Date()): string {
  // An unreadable date means "now", so 'NaN-NaN-NaN' can never reach a date comparison.
  const time = now instanceof Date && Number.isFinite(now.getTime()) ? now.getTime() : Date.now();
  const istMs = time + IST_OFFSET_MS;
  const ist = new Date(istMs);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a booking date string (`YYYY-MM-DD`, `"24 Dec 2026"`, `"Dec 24, 2026"`)
 * into strict ISO `YYYY-MM-DD`, or `null` if invalid.
 */
export function normalizeBookingDateToIso(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const parts = parseDateToParts(raw);
  if (!parts) return null;
  if (parts.month < 1 || parts.month > 12 || parts.day < 1 || parts.day > 31) return null;
  const mm = String(parts.month).padStart(2, '0');
  const dd = String(parts.day).padStart(2, '0');
  // Reject overflow calendar dates like 2026-02-31
  const probe = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  if (
    probe.getUTCFullYear() !== parts.year ||
    probe.getUTCMonth() !== parts.month - 1 ||
    probe.getUTCDate() !== parts.day
  ) {
    return null;
  }
  return `${parts.year}-${mm}-${dd}`;
}

/** Pure UTC calendar addition on a `YYYY-MM-DD` string. */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = parseDateToParts(isoDate);
  if (!parts) return isoDate;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  if (!Number.isFinite(dt.getTime())) return isoDate;
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Pure calendar day difference (`endIso - startIso`). */
export function diffCalendarDaysIso(startIso: string, endIso: string): number {
  const s = parseDateToParts(startIso);
  const e = parseDateToParts(endIso);
  if (!s || !e) return 0;
  const sUtc = Date.UTC(s.year, s.month - 1, s.day);
  const eUtc = Date.UTC(e.year, e.month - 1, e.day);
  return Math.round((eUtc - sUtc) / (24 * 60 * 60 * 1000));
}

/**
 * Strict Start-Trip gate: a trip may ONLY start on its scheduled `startDate` (IST).
 */
export function canStartTripToday(
  booking: Pick<Booking, 'startDate' | 'date'> | null | undefined,
  now: Date = new Date()
): StartDateGateResult {
  const todayIST = getTodayIST(now);
  const startIso =
    normalizeBookingDateToIso(booking?.startDate) ??
    normalizeBookingDateToIso(booking?.date);

  if (!startIso) {
    return {
      allowed: false,
      reason: 'invalid_date',
      startDate: '',
      startDateDisplay: '',
      todayIST,
    };
  }

  const startDateDisplay = formatIsoToDisplay(startIso);

  if (todayIST < startIso) {
    return { allowed: false, reason: 'before_start_date', startDate: startIso, startDateDisplay, todayIST };
  }
  if (todayIST > startIso) {
    return { allowed: false, reason: 'after_start_date', startDate: startIso, startDateDisplay, todayIST };
  }
  return { allowed: true, startDate: startIso, startDateDisplay, todayIST };
}

/**
 * Strict End-Trip gate (IST):
 * - 1-day trip (`effectiveEndDate === startDate`): allowed on `startDate` or any day after
 *   (covers `startDate + 1` late-night returns & overdue trips without trapping); blocked before `startDate`.
 * - Multi-day trip (`effectiveEndDate > startDate`): strictly blocked before `effectiveEndDate`;
 *   allowed on or after `effectiveEndDate`.
 */
export function canEndTripToday(
  booking: Pick<Booking, 'startDate' | 'endDate' | 'date'> | null | undefined,
  now: Date = new Date()
): EndDateGateResult {
  const todayIST = getTodayIST(now);
  const startIso =
    normalizeBookingDateToIso(booking?.startDate) ??
    normalizeBookingDateToIso(booking?.date);

  if (!startIso) {
    return {
      allowed: false,
      reason: 'invalid_date',
      effectiveEndDate: '',
      effectiveEndDateDisplay: '',
      isMultiDay: false,
      todayIST,
    };
  }

  const rawEndIso = normalizeBookingDateToIso(booking?.endDate);
  const effectiveEndDate = rawEndIso && rawEndIso >= startIso ? rawEndIso : startIso;
  const effectiveEndDateDisplay = formatIsoToDisplay(effectiveEndDate);
  const isMultiDay = effectiveEndDate > startIso;

  if (!isMultiDay) {
    if (todayIST < startIso) {
      return {
        allowed: false,
        reason: 'before_start_date',
        effectiveEndDate,
        effectiveEndDateDisplay,
        isMultiDay,
        todayIST,
      };
    }
    return {
      allowed: true,
      effectiveEndDate,
      effectiveEndDateDisplay,
      isMultiDay,
      todayIST,
    };
  }

  if (todayIST < effectiveEndDate) {
    return {
      allowed: false,
      reason: 'before_end_date',
      effectiveEndDate,
      effectiveEndDateDisplay,
      isMultiDay,
      todayIST,
    };
  }

  return {
    allowed: true,
    effectiveEndDate,
    effectiveEndDateDisplay,
    isMultiDay,
    todayIST,
  };
}
