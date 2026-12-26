import { PostTripHandover } from '../types';

/** 2-hour window after handover submission before deterministic auto-close on Spark free tier. */
export const HANDOVER_AUTO_CLOSE_MS = 2 * 60 * 60 * 1000;

/**
 * Per-photo decoded cap for post-trip photos (end odometer, 3 exterior, parking proof, issue photo).
 * Base64 adds a third, so 6 of these plus 3 pre-trip photos at 75 KB store under 650 KB in one booking.
 */
export const MAX_HANDOVER_PHOTO_BYTES = 43 * 1024;
export const MAX_EXTERIOR_PHOTOS = 3;

export type EndOdometerValidationResult =
  | { ok: true; value: number; distanceDrivenKm: number | null }
  | { ok: false; errorKey: 'handoverErrOdoRequired' | 'handoverErrOdoInvalid' | 'handoverErrOdoLessThanStart' };

export function validateEndOdometer(
  rawInput: string | number | null | undefined,
  startOdometerKm?: number | null
): EndOdometerValidationResult {
  if (rawInput === null || rawInput === undefined) {
    return { ok: false, errorKey: 'handoverErrOdoRequired' };
  }
  const str = String(rawInput).trim();
  if (!str) {
    return { ok: false, errorKey: 'handoverErrOdoRequired' };
  }
  if (!/^\d+$/.test(str)) {
    return { ok: false, errorKey: 'handoverErrOdoInvalid' };
  }
  const value = Number(str);
  if (!Number.isSafeInteger(value) || value < 0 || value > 9999999) {
    return { ok: false, errorKey: 'handoverErrOdoInvalid' };
  }
  const hasStart =
    typeof startOdometerKm === 'number' && Number.isFinite(startOdometerKm) && startOdometerKm >= 0;
  if (hasStart && value < Math.round(startOdometerKm!)) {
    return { ok: false, errorKey: 'handoverErrOdoLessThanStart' };
  }
  return {
    ok: true,
    value,
    distanceDrivenKm: hasStart ? value - Math.round(startOdometerKm!) : null,
  };
}

export type HandoverResolvedStatus = 'pending' | 'confirmed_ok' | 'issue_reported' | 'auto_closed_ok';

export interface ResolvedPostTripHandoverState {
  status: HandoverResolvedStatus;
  remainingMinutes: number;
  autoCloseAtIso: string | null;
}

/**
 * Pure deterministic resolver for the 2-hour post-trip car handover sign-off window.
 * Works entirely client-side on Spark free tier — zero Cloud Functions cron required.
 */
export function resolvePostTripHandoverState(
  handover: Pick<PostTripHandover, 'customerSignOffStatus' | 'submittedAt'> | null | undefined,
  now: Date = new Date()
): ResolvedPostTripHandoverState {
  if (!handover) {
    return { status: 'pending', remainingMinutes: 0, autoCloseAtIso: null };
  }
  if (handover.customerSignOffStatus === 'confirmed_ok') {
    return { status: 'confirmed_ok', remainingMinutes: 0, autoCloseAtIso: null };
  }
  if (handover.customerSignOffStatus === 'issue_reported') {
    return { status: 'issue_reported', remainingMinutes: 0, autoCloseAtIso: null };
  }

  const submittedMs = Date.parse(handover.submittedAt);
  if (Number.isNaN(submittedMs)) {
    return { status: 'pending', remainingMinutes: 120, autoCloseAtIso: null };
  }

  const autoCloseMs = submittedMs + HANDOVER_AUTO_CLOSE_MS;
  const remainingMs = autoCloseMs - now.getTime();
  if (remainingMs <= 0) {
    return {
      status: 'auto_closed_ok',
      remainingMinutes: 0,
      autoCloseAtIso: new Date(autoCloseMs).toISOString(),
    };
  }

  return {
    status: 'pending',
    remainingMinutes: Math.max(1, Math.ceil(remainingMs / 60000)),
    autoCloseAtIso: new Date(autoCloseMs).toISOString(),
  };
}
