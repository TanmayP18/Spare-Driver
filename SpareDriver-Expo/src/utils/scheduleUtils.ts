import { Booking, ScheduleBlock } from '../types';

const MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Null for dates that do not exist, such as 30 February or month 13. */
function realDateParts(yearText: string, month: number, dayText: string) {
  const year = Number(yearText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? { year, month, day } : null;
}

/**
 * Deterministically parses a date string into { year, month, day } (1-indexed month)
 * without timezone drift or local-time distortion.
 * Supported formats:
 * - "2026-10-21" (ISO YYYY-MM-DD)
 * - "21 Oct 2026", "21 October 2026", "21-Oct-2026" (DD MMM YYYY)
 * - "Oct 21, 2026", "October 21 2026" (MMM DD, YYYY)
 */
export function parseDateToParts(dateStr: string): { year: number; month: number; day: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = dateStr.trim();

  // Format 1: YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return realDateParts(isoMatch[1], Number(isoMatch[2]), isoMatch[3]);
  }

  // Format 2: "21 Oct 2026" or "21-Oct-2026"
  const dmyMatch = clean.match(/^(\d{1,2})[\s\-]+([A-Za-z]+)[\s\-]+(\d{4})$/);
  if (dmyMatch) {
    const monthKey = dmyMatch[2].toLowerCase();
    const monthNum = MONTH_MAP[monthKey] || MONTH_MAP[monthKey.substring(0, 3)];
    if (monthNum) {
      return realDateParts(dmyMatch[3], monthNum, dmyMatch[1]);
    }
  }

  // Format 3: "Oct 21, 2026"
  const mdyMatch = clean.match(/^([A-Za-z]+)[\s\-]+(\d{1,2}),?[\s\-]+(\d{4})$/);
  if (mdyMatch) {
    const monthKey = mdyMatch[1].toLowerCase();
    const monthNum = MONTH_MAP[monthKey] || MONTH_MAP[monthKey.substring(0, 3)];
    if (monthNum) {
      return realDateParts(mdyMatch[3], monthNum, mdyMatch[2]);
    }
  }

  return null;
}

/**
 * Converts any supported date format into standardized ISO string: "YYYY-MM-DD".
 * Falls back to original string if unable to parse.
 */
export function normalizeDateToIso(dateStr: string): string {
  const parts = parseDateToParts(dateStr);
  if (!parts) return dateStr;
  const mm = String(parts.month).padStart(2, '0');
  const dd = String(parts.day).padStart(2, '0');
  return `${parts.year}-${mm}-${dd}`;
}

/**
 * Converts an ISO date "YYYY-MM-DD" into human-friendly display format "21 Oct 2026".
 */
export function formatIsoToDisplay(dateStr: string): string {
  const parts = parseDateToParts(dateStr);
  if (!parts) return dateStr;
  const monthName = MONTH_NAMES[parts.month - 1] || 'Jan';
  return `${parts.day} ${monthName} ${parts.year}`;
}

/**
 * Parses time string (either 12-hour AM/PM or 24-hour) into minutes from midnight (0..1439).
 * Handles: "03:30 PM", "3:30 pm", "12:00 AM", "12:00 PM", "15:30", "09:00", etc.
 */
export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const clean = timeStr.trim();

  // 12-hour format with AM/PM
  const ampmMatch = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const mod = ampmMatch[3].toUpperCase();
    if (h > 23 || m > 59) return 0;
    if (h === 12) {
      h = mod === 'PM' ? 12 : 0;
    } else if (mod === 'PM' && h < 12) {
      h += 12;
    }
    return h * 60 + m;
  }

  // 24-hour format: "14:30"
  const h24Match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const h = parseInt(h24Match[1], 10);
    const m = parseInt(h24Match[2], 10);
    return h > 23 || m > 59 ? 0 : h * 60 + m;
  }

  return 0;
}

/**
 * Formats minutes from midnight into 12-hour "hh:mm AM/PM" or 24-hour "HH:mm".
 */
export function formatMinutesToTime(totalMins: number, use24Hour: boolean = false): string {
  const normalizedMins = Number.isFinite(totalMins) ? Math.round(totalMins) % 1440 : 0;
  const safeMins = normalizedMins < 0 ? normalizedMins + 1440 : normalizedMins;
  const h24 = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  const mm = String(m).padStart(2, '0');

  if (use24Hour) {
    return `${String(h24).padStart(2, '0')}:${mm}`;
  }

  const modifier = h24 >= 12 ? 'PM' : 'AM';
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${mm} ${modifier}`;
}

const HOUR_MS = 60 * 60 * 1000;
/** Duty hours a driver works on each day of a multi-day trip. */
const DAILY_DUTY_HOURS = 8;

export interface TimeInterval {
  startMs: number;
  endMs: number;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string;   // ISO YYYY-MM-DD
  startTime: string;
  endTime: string;
}

/**
 * Universal time interval builder.
 * Resolves dates, times, durations, overnight spans, and multi-day spans into UTC epoch timestamps.
 */
export function createTimeInterval(params: {
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime: string;
  endTime?: string;
  durationHours?: number;
}): TimeInterval {
  const rawStartDate = params.startDate || params.date || '';
  const startParts = parseDateToParts(rawStartDate) || { year: 2026, month: 1, day: 1 };
  const startMins = parseTimeToMinutes(params.startTime);

  const startYear = startParts.year;
  const startMonth = startParts.month;
  const startDay = startParts.day;
  const startHour = Math.floor(startMins / 60);
  const startMinute = startMins % 60;

  const startMs = Date.UTC(startYear, startMonth - 1, startDay, startHour, startMinute, 0);

  let endMs: number;
  let endIsoDate: string;
  let computedEndTimeStr: string;

  if (params.durationHours !== undefined && Number.isFinite(params.durationHours) && params.durationHours > 0) {
    // End time computed from start time + duration
    endMs = startMs + Math.round(params.durationHours * 60) * 60 * 1000;
    // A multi-day trip stores its total duty hours (5 days = 40h), so start + duration would free
    // the driver on day 2. It really lasts until the end of duty on the last day. A single duty
    // that only runs past midnight already reaches its end date and stays as it is.
    const lastDay = parseDateToParts(params.endDate || '');
    if (lastDay) {
      const lastDayStartMs = Date.UTC(lastDay.year, lastDay.month - 1, lastDay.day);
      const lastsSeveralDays = lastDayStartMs > startMs && (endMs < lastDayStartMs || params.durationHours >= 2 * DAILY_DUTY_HOURS);
      if (lastsSeveralDays) {
        endMs = Math.max(endMs, lastDayStartMs + startMins * 60 * 1000 + DAILY_DUTY_HOURS * HOUR_MS);
      }
    }
    const endDateObj = new Date(endMs);
    endIsoDate = `${endDateObj.getUTCFullYear()}-${String(endDateObj.getUTCMonth() + 1).padStart(2, '0')}-${String(endDateObj.getUTCDate()).padStart(2, '0')}`;
    const endMinutesFromMidnight = endDateObj.getUTCHours() * 60 + endDateObj.getUTCMinutes();
    computedEndTimeStr = formatMinutesToTime(endMinutesFromMidnight);
  } else if (params.endDate && params.endTime) {
    // Explicit multi-day end date and end time
    const endParts = parseDateToParts(params.endDate) || startParts;
    const endMins = parseTimeToMinutes(params.endTime);
    endMs = Date.UTC(endParts.year, endParts.month - 1, endParts.day, Math.floor(endMins / 60), endMins % 60, 0);
    // An overnight slot saved with its start day as end day (22:00 to 02:00) ends the next day.
    // Without this the interval is negative and never conflicts with any booking.
    if (endMs <= startMs) {
      const dayMs = 24 * 60 * 60 * 1000;
      endMs += Math.ceil((startMs - endMs + 1) / dayMs) * dayMs;
    }
    const endDateObj = new Date(endMs);
    endIsoDate = `${endDateObj.getUTCFullYear()}-${String(endDateObj.getUTCMonth() + 1).padStart(2, '0')}-${String(endDateObj.getUTCDate()).padStart(2, '0')}`;
    computedEndTimeStr = params.endTime;
  } else if (params.endTime) {
    // Only endTime given (single day or overnight cross-midnight)
    const endMins = parseTimeToMinutes(params.endTime);
    if (endMins <= startMins) {
      // Crosses midnight into next calendar day
      endMs = Date.UTC(startYear, startMonth - 1, startDay + 1, Math.floor(endMins / 60), endMins % 60, 0);
    } else {
      // Same day
      endMs = Date.UTC(startYear, startMonth - 1, startDay, Math.floor(endMins / 60), endMins % 60, 0);
    }
    const endDateObj = new Date(endMs);
    endIsoDate = `${endDateObj.getUTCFullYear()}-${String(endDateObj.getUTCMonth() + 1).padStart(2, '0')}-${String(endDateObj.getUTCDate()).padStart(2, '0')}`;
    computedEndTimeStr = params.endTime;
  } else {
    // Default 4 hours if nothing specified
    endMs = startMs + 4 * 60 * 60 * 1000;
    const endDateObj = new Date(endMs);
    endIsoDate = `${endDateObj.getUTCFullYear()}-${String(endDateObj.getUTCMonth() + 1).padStart(2, '0')}-${String(endDateObj.getUTCDate()).padStart(2, '0')}`;
    computedEndTimeStr = formatMinutesToTime((startMins + 240) % 1440);
  }

  const startIsoDate = `${startYear}-${String(startMonth).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;

  return {
    startMs,
    endMs,
    startDate: startIsoDate,
    endDate: endIsoDate,
    startTime: params.startTime,
    endTime: computedEndTimeStr,
  };
}

/**
 * Standard interval overlap detector.
 * Two time intervals [A_start, A_end] and [B_start, B_end] overlap
 * if and only if: (A_start < B_end && A_end > B_start).
 * Note: abutting intervals (e.g. 10:00-12:00 and 12:00-14:00) do NOT overlap.
 */
export function hasIntervalOverlap(
  a: { startMs: number; endMs: number },
  b: { startMs: number; endMs: number }
): boolean {
  return a.startMs < b.endMs && a.endMs > b.startMs;
}

/**
 * Converts a ScheduleBlock into a standardized TimeInterval.
 */
export function blockToInterval(block: ScheduleBlock): TimeInterval {
  return createTimeInterval({
    startDate: block.startDate,
    endDate: block.endDate,
    date: block.date,
    startTime: block.startTime,
    endTime: block.endTime,
  });
}

/**
 * Converts a Booking (legacy or multi-day) into a standardized TimeInterval.
 */
export function bookingToInterval(booking: Partial<Booking>): TimeInterval {
  return createTimeInterval({
    startDate: booking.startDate,
    endDate: booking.endDate,
    date: booking.date,
    startTime: booking.startTime || '09:00 AM',
    durationHours: booking.durationHours,
  });
}

/**
 * Checks if a requested booking conflicts with any active schedule block for a driver.
 */
export function checkBookingConflict(
  reqBooking: {
    startDate?: string;
    endDate?: string;
    date?: string;
    startTime: string;
    durationHours?: number;
    endTime?: string;
  },
  driverBlocks: ScheduleBlock[]
): boolean {
  const reqInterval = createTimeInterval(reqBooking);

  for (const block of driverBlocks) {
    const blockInterval = blockToInterval(block);
    if (hasIntervalOverlap(reqInterval, blockInterval)) {
      return true;
    }
  }
  return false;
}

/**
 * Sorts schedule blocks by start date/time ascending (earliest upcoming first).
 */
export function sortBlocksAscending(blocks: ScheduleBlock[]): ScheduleBlock[] {
  return [...blocks].sort((a, b) => {
    const intA = blockToInterval(a);
    const intB = blockToInterval(b);
    return intA.startMs - intB.startMs;
  });
}

/**
 * Sorts bookings by scheduled start date/time ascending (earliest upcoming first).
 */
export function sortBookingsAscending(bookings: Booking[]): Booking[] {
  return [...bookings].sort((a, b) => {
    const intA = bookingToInterval(a);
    const intB = bookingToInterval(b);
    return intA.startMs - intB.startMs;
  });
}

/**
 * Sorts bookings by scheduled start date/time descending (most recent first, for history).
 */
export function sortBookingsDescending(bookings: Booking[]): Booking[] {
  return [...bookings].sort((a, b) => {
    const intA = bookingToInterval(a);
    const intB = bookingToInterval(b);
    return intB.startMs - intA.startMs;
  });
}

/**
 * Determines whether a booking is active.
 * Active: accepted, in_progress, negotiating.
 */
export function isBookingActive(status: string): boolean {
  return status === 'accepted' || status === 'in_progress' || status === 'negotiating';
}

/**
 * Determines whether a booking belongs in Completed / History.
 */
export function isBookingHistory(status: string): boolean {
  return (
    status === 'completed' ||
    status === 'cancelled_by_customer' ||
    status === 'cancelled_by_driver' ||
    status === 'rejected'
  );
}

