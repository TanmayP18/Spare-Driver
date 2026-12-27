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
