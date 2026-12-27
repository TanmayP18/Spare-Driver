import { toText } from './formatters';

export type GovIdType = 'pan' | 'voter_id' | 'passport';

export const DL_MAX_LENGTH = 18;
export const DL_VEHICLE_CLASSES = ['LMV', 'LMV-TR', 'MCWG', 'HMV'] as const;
export type DlVehicleClass = (typeof DL_VEHICLE_CLASSES)[number];

/** Maximum decoded byte size (~250 KB) permitted for Spark-plan base64 fallback payloads. */
export const MAX_SPARK_BASE64_BYTES = 250 * 1024;

export interface GovIdRule {
  maxLength: number;
  regex: RegExp;
  placeholder: string;
  keyboardType: 'default';
  autoCapitalize: 'characters';
}

export const GOV_ID_RULES: Record<GovIdType, GovIdRule> = {
  pan: {
    maxLength: 10,
    regex: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    placeholder: 'e.g. ABCDE1234F',
    keyboardType: 'default',
    autoCapitalize: 'characters',
  },
  voter_id: {
    maxLength: 10,
    regex: /^[A-Z]{3}[0-9]{7}$/,
    placeholder: 'e.g. ABC1234567',
    keyboardType: 'default',
    autoCapitalize: 'characters',
  },
  passport: {
    maxLength: 8,
    regex: /^[A-Z][0-9]{7}$/,
    placeholder: 'e.g. J1234567',
    keyboardType: 'default',
    autoCapitalize: 'characters',
  },
};

/** Normalizes Driving Licence input to uppercase alphanumeric characters plus optional space/hyphen. */
export function normalizeIndianDLInput(raw: string): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, '')
    .slice(0, DL_MAX_LENGTH);
}

/** Status label key, so a driver who has submitted nothing is not shown as pending review. */
export function driverVerificationLabelKey(status?: string | null) {
  if (status === 'verified') return 'verified' as const;
  if (status === 'pending') return 'pendingVerification' as const;
  if (status === 'rejected') return 'd6b_statusRejected' as const;
  return 'd6b_statusNotStarted' as const;
}

/** Validates an Indian commercial/personal Driving Licence number. */
export function validateIndianDL(dl: string): boolean {
  const cleaned = toText(dl).replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z]{2}[0-9]{2}[0-9A-Z]{7,12}$/.test(cleaned);
}

/** Normalizes PAN / Voter ID / Passport input and clamps to strict max length. */
export function normalizeGovIdInput(type: GovIdType, raw: string): string {
  const rule = GOV_ID_RULES[type];
  if (!rule) return '';
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, rule.maxLength);
}

/** Explicitly rejects Aadhaar card numbers or type references (forbidden policy). */
export function containsForbiddenAadhaarInput(type: string, idNum?: string): boolean {
  const lowerType = toText(type).toLowerCase();
  if (lowerType.includes('aadhaar') || lowerType.includes('aadhar') || lowerType.includes('uidai')) {
    return true;
  }
  if (idNum) {
    const digitsOnly = String(idNum).replace(/[\s-]/g, '');
    if (/^\d{12}$/.test(digitsOnly)) {
      return true;
    }
  }
  return false;
}

/** Validates an alternative Government Photo ID number (PAN, Voter ID, or Indian Passport). */
export function validateGovId(type: GovIdType, idNum: string): boolean {
  if (containsForbiddenAadhaarInput(type, idNum)) {
    return false;
  }
  const cleaned = toText(idNum).replace(/[\s-]/g, '').toUpperCase();
  return GOV_ID_RULES[type]?.regex?.test(cleaned) ?? false;
}

export interface DlExpiryValidationResult {
  valid: boolean;
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysRemaining?: number;
  errorReason?: 'missing' | 'format' | 'expired';
}

function formatLocalDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export { formatLocalDateYmd };

/**
 * Validates DL expiry date in YYYY-MM-DD format against today (or referenceDate).
 * Rejects already-expired licences and flags licences expiring within 30 days.
 */
export function validateDlExpiryDate(
  expiryDate?: string | null,
  referenceDate: Date = new Date()
): DlExpiryValidationResult {
  const trimmed = toText(expiryDate);
  if (!trimmed) {
    return { valid: false, isExpired: false, isExpiringSoon: false, errorReason: 'missing' };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return { valid: false, isExpired: false, isExpiringSoon: false, errorReason: 'format' };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return { valid: false, isExpired: false, isExpiringSoon: false, errorReason: 'format' };
  }

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = parsed.getTime() - refMidnight.getTime();
  const daysRemaining = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (daysRemaining < 0) {
    return {
      valid: false,
      isExpired: true,
      isExpiringSoon: false,
      daysRemaining,
      errorReason: 'expired',
    };
  }

  return {
    valid: true,
    isExpired: false,
    isExpiringSoon: daysRemaining <= 30,
    daysRemaining,
  };
}

/** Validates selected commercial Driving Licence vehicle classes. */
export function validateDlVehicleClasses(classes?: string[] | null): boolean {
  if (!Array.isArray(classes) || classes.length === 0) {
    return false;
  }
  const allowed = new Set<string>(DL_VEHICLE_CLASSES);
  return classes.every((c) => allowed.has(c));
}

/** Computes decoded byte length of a data URI or raw base64 string. */
export function getBase64PayloadBytes(imageData: string): number {
  if (!imageData || typeof imageData !== 'string') return 0;
  const rawBase64 = imageData.includes(',') ? imageData.split(',')[1] || '' : imageData;
  const clean = rawBase64.replace(/\s+/g, '');
  if (!clean) return 0;
  const paddingMatch = clean.match(/=+$/);
  const padding = paddingMatch ? paddingMatch[0].length : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

/** Enforces the 250 KB payload budget for Spark-plan direct base64 fallbacks. */
export function validateSparkBase64Size(
  imageData: string,
  maxBytes: number = MAX_SPARK_BASE64_BYTES
): { valid: boolean; sizeBytes: number; maxBytes: number } {
  if (typeof imageData !== 'string' || !imageData.startsWith('data:')) {
    return { valid: true, sizeBytes: 0, maxBytes };
  }
  const sizeBytes = getBase64PayloadBytes(imageData);
  return {
    valid: sizeBytes <= maxBytes,
    sizeBytes,
    maxBytes,
  };
}
