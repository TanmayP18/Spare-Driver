/**
 * Slide-to-SOS helpers: emergency dialer URL, SOS alert message for trusted
 * contacts, and the admin `reports` payload / writer.
 *
 * Builders are pure (testable without React Native). `submitSosReport` is the
 * only I/O function; unlike `reportService.submitReport` it surfaces failures
 * so the UI can show an honest "admin alert failed / offline" notice.
 */
import { getAuth } from '@react-native-firebase/auth';
import { collection, doc, getFirestore, setDoc } from '@react-native-firebase/firestore';

import { buildMapsPinUrl, ShareTranslate } from './safetyShareUtils';
import { IST_OFFSET_MS } from './tripDateGateUtils';

export const EMERGENCY_HELPLINE_NUMBER = '112';
export const SOS_REPORT_CATEGORY = 'sos_emergency';
export const SOS_DESCRIPTION_PREFIX = '[SOS]';

export type SosRole = 'customer' | 'driver';

export const buildEmergencyDialUrl = (): string => `tel:${EMERGENCY_HELPLINE_NUMBER}`;

const interpolate = (text: string, params?: Record<string, string | number>): string => {
  let out = text;
  if (params) {
    Object.keys(params).forEach(k => {
      out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(params[k]));
    });
  }
  return out;
};

const englishTranslate: ShareTranslate = (_key, params, fallback) => interpolate(fallback || '', params);

export const hasSosCoords = (lat?: number | null, lng?: number | null): boolean =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  !(lat === 0 && lng === 0);

const clean = (v?: string | null): string => (typeof v === 'string' ? v.trim() : '');

export interface SosAlertParams {
  role: SosRole;
  senderName?: string | null;
  counterpartyName?: string | null;
  counterpartyPhone?: string | null;
  bookingId?: string | null;
  pickup?: string | null;
  destination?: string | null;
  lat?: number | null;
  lng?: number | null;
  timestamp?: Date;
}

/** Always Indian time, so the person who gets the alert reads the right hour. */
const formatTimestamp = (d: Date): string => {
  const [date, time] = new Date(d.getTime() + IST_OFFSET_MS).toISOString().split('T');
  return `${date.split('-').reverse().join('/')} ${time.slice(0, 5)}`;
};

export const buildSosAlertMessage = (
  params: SosAlertParams,
  translate: ShareTranslate = englishTranslate,
): string => {
  const roleLabel =
    params.role === 'driver'
      ? translate('safety_roleDriver', undefined, 'Driver')
      : translate('safety_roleCustomer', undefined, 'Customer');
  const someone = translate('safety_someone', undefined, 'Someone');
  const sender = clean(params.senderName) || someone;
  const counterparty = clean(params.counterpartyName) || someone;
  const phone = clean(params.counterpartyPhone);
  const pickup = clean(params.pickup) || '-';
  const destination = clean(params.destination) || '-';

  const lines: string[] = [];
  lines.push(translate('sos_msgHeader', undefined, 'SPARE DRIVER SOS - EMERGENCY ALERT'));
  lines.push(
    translate('sos_msgFrom', { role: roleLabel, name: sender }, '{role} {name} needs urgent help.'),
  );
  lines.push(
    phone
      ? translate('sos_msgWithPhone', { name: counterparty, phone }, 'With: {name} ({phone})')
      : translate('sos_msgWith', { name: counterparty }, 'With: {name}'),
  );
  if (clean(params.bookingId)) {
    lines.push(translate('sos_msgBooking', { id: clean(params.bookingId) }, 'Booking ID: {id}'));
  }
  lines.push(
    translate('sos_msgRoute', { pickup, destination }, 'Route: {pickup} -> {destination}'),
  );
  if (hasSosCoords(params.lat, params.lng)) {
    lines.push(
      translate(
        'sos_msgLocation',
        { url: buildMapsPinUrl(params.lat as number, params.lng as number) },
        'Live location: {url}',
      ),
    );
  } else {
    lines.push(
      translate('sos_msgNoGps', undefined, 'Live GPS unavailable - use the trip route above.'),
    );
  }
  lines.push(
    translate(
      'sos_msgTime',
      { time: formatTimestamp(params.timestamp || new Date()) },
      'Time: {time}',
    ),
  );
  lines.push(
    translate('sos_msgCall112', undefined, 'Please call me now or dial 112 if you cannot reach me.'),
  );
  return lines.join('\n');
};

export interface SosReportParams {
  reporterUid: string;
  role: SosRole;
  reporterName?: string | null;
  counterpartyId?: string | null;
  counterpartyName?: string | null;
  bookingId?: string | null;
  pickup?: string | null;
  destination?: string | null;
  lat?: number | null;
  lng?: number | null;
  timestamp?: Date;
}

export interface SosReportPayload {
  reporterUid: string;
  reporterId: string;
  reporterName: string;
  reporterRole: SosRole;
  reportedUserId: string;
  reportedUserName: string;
  counterpartyName: string;
  category: typeof SOS_REPORT_CATEGORY;
  description: string;
  status: 'open';
  severity: 'critical';
  safetyEscalation: true;
  bookingId?: string;
  lat?: number;
  lng?: number;
  mapsUrl?: string;
  date: string;
  createdAt: string;
}

/**
 * Admin report payload. Satisfies `firestore.rules` reports/create:
 * reporterUid == auth uid, status 'open', non-empty category, description >= 5
 * chars, bookingId string, safetyEscalation bool. Undefined fields are omitted.
 */
export const buildAdminSosReportPayload = (params: SosReportParams): SosReportPayload => {
  const iso = (params.timestamp || new Date()).toISOString();
  const reporterName = clean(params.reporterName) || 'Unknown';
  const counterpartyName = clean(params.counterpartyName) || 'Unknown';
  const bookingId = clean(params.bookingId);
  const gps = hasSosCoords(params.lat, params.lng);
  const mapsUrl = gps ? buildMapsPinUrl(params.lat as number, params.lng as number) : undefined;
  const route = `${clean(params.pickup) || '-'} -> ${clean(params.destination) || '-'}`;

  const descParts = [
    `${SOS_DESCRIPTION_PREFIX} Emergency SOS triggered by ${params.role} ${reporterName}.`,
    `Counterparty: ${counterpartyName}.`,
    bookingId ? `Booking: ${bookingId}.` : '',
    `Route: ${route}.`,
    gps
      ? `GPS: ${params.lat}, ${params.lng} (${mapsUrl}).`
      : 'GPS: unavailable (route only).',
  ].filter(Boolean);

  const payload: SosReportPayload = {
    reporterUid: params.reporterUid,
    reporterId: params.reporterUid,
    reporterName,
    reporterRole: params.role,
    reportedUserId: clean(params.counterpartyId) || 'unknown',
    reportedUserName: counterpartyName,
    counterpartyName,
    category: SOS_REPORT_CATEGORY,
    description: descParts.join(' '),
    status: 'open',
    severity: 'critical',
    safetyEscalation: true,
    date: iso,
    createdAt: iso,
  };
  if (bookingId) payload.bookingId = bookingId;
  if (gps && mapsUrl) {
    payload.lat = params.lat as number;
    payload.lng = params.lng as number;
    payload.mapsUrl = mapsUrl;
  }
  return payload;
};

export const isSosReportLike = (report: {
  category?: string | null;
  description?: string | null;
}): boolean =>
  report.category === SOS_REPORT_CATEGORY ||
  (typeof report.description === 'string' && report.description.startsWith(SOS_DESCRIPTION_PREFIX));

export type SosReportResult = 'sent' | 'failed' | 'skipped';

/** Writes the SOS report. Never throws; the UI never awaits this before showing 112 / contacts. */
export const submitSosReport = async (
  params: Omit<SosReportParams, 'reporterUid'>,
): Promise<SosReportResult> => {
  const uid = getAuth().currentUser?.uid;
  if (!uid) return 'skipped';
  try {
    const payload = buildAdminSosReportPayload({ ...params, reporterUid: uid });
    const ref = doc(collection(getFirestore(), 'reports'));
    await setDoc(ref, { id: ref.id, ...payload });
    return 'sent';
  } catch (e) {
    console.warn('[SOS] admin report failed', e);
    return 'failed';
  }
};
