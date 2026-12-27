import { formatIsoToDisplay, formatMinutesToTime } from './scheduleUtils';
import { IST_OFFSET_MS } from './tripDateGateUtils';

/** An instant as India sees it, e.g. "27 Dec 2026, 9:05 AM", whatever the phone's time zone is. */
export function formatIstDateTime(iso?: string | null): string {
  const ms = Date.parse(iso ?? '');
  if (Number.isNaN(ms)) return '';
  const ist = new Date(ms + IST_OFFSET_MS);
  return `${formatIsoToDisplay(ist.toISOString().slice(0, 10))}, ${formatMinutesToTime(
    ist.getUTCHours() * 60 + ist.getUTCMinutes(),
  )}`;
}

/** The Indian calendar day of an instant, e.g. "27 Dec 2026". Empty when there is no valid date. */
export const formatIstDate = (iso?: string | null): string => formatIstDateTime(iso).split(',')[0];

/** The Indian clock time of an instant, e.g. "9:05 AM". Empty when there is no valid date. */
export const formatIstTime = (iso?: string | null): string => formatIstDateTime(iso).split(', ')[1] ?? '';
