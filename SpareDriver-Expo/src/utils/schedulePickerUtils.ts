import { parseDateToParts, parseTimeToMinutes } from './scheduleUtils';
import { addDaysToIsoDate, diffCalendarDaysIso, getTodayIST } from './tripDateGateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SATURDAY = 6;

/** Common pickup times. Each one parses with parseTimeToMinutes, like every other time in the app. */
export const QUICK_TIME_SLOTS = ['06:00 AM', '08:00 AM', '10:00 AM', '02:00 PM', '06:00 PM', '09:00 PM'] as const;

export interface ScheduleCardDate {
  weekday: string;
  dayMonth: string;
  year: string;
}

/** Splits YYYY-MM-DD into display parts, or null when it is not a real calendar date. */
export function formatScheduleCardDate(isoDate: string): ScheduleCardDate | null {
  const parts = parseDateToParts(isoDate);
  if (!parts) return null;
  const utc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  if (utc.getUTCMonth() !== parts.month - 1 || utc.getUTCDate() !== parts.day) return null;
  return {
    weekday: WEEKDAYS[utc.getUTCDay()],
    dayMonth: `${parts.day} ${MONTHS[parts.month - 1]}`,
    year: String(parts.year),
  };
}

export interface QuickDateOption {
  key: 'today' | 'tomorrow' | 'weekend';
  iso: string;
  /** Short date, e.g. "28 Dec". */
  label: string;
}

/** Today, tomorrow and the next Saturday after today, as India (IST) calendar dates. */
export function getQuickDateOptions(now: Date = new Date()): QuickDateOption[] {
  const today = getTodayIST(now);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const option = (key: QuickDateOption['key'], days: number): QuickDateOption => {
    const iso = addDaysToIsoDate(today, days);
    return { key, iso, label: formatScheduleCardDate(iso)?.dayMonth ?? '' };
  };
  return [option('today', 0), option('tomorrow', 1), option('weekend', (SATURDAY - weekday + 7) % 7 || 7)];
}

/** Calendar days covered by a trip, counting both ends. Never below 1. */
export const getTripDurationDays = (startIso: string, endIso?: string | null): number =>
  endIso && endIso > startIso ? diffCalendarDaysIso(startIso, endIso) + 1 : 1;

/** YYYY-MM-DD as local midnight, the value the native date picker works with. */
export function isoToPickerDate(isoDate: string): Date {
  const parts = parseDateToParts(isoDate);
  return parts ? new Date(parts.year, parts.month - 1, parts.day) : new Date();
}

/** The calendar day shown by the native date picker, as YYYY-MM-DD. */
export const pickerDateToIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Today's date with the given "hh:mm AM/PM" time, the value the native time picker works with. */
export function timeSlotToDate(slot: string): Date {
  const minutes = parseTimeToMinutes(slot);
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

export const isTimeSlotSelected = (slot: string, time: Date | null | undefined): boolean =>
  !!time && time.getHours() * 60 + time.getMinutes() === parseTimeToMinutes(slot);
