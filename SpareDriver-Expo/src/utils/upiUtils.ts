/**
 * UPI payout helpers. A driver may only attach a payout UPI ID once verified.
 */

const UPI_REGEX = /^[a-z0-9._-]{2,256}@[a-z]{2,64}$/;

export function normalizeUpiId(value?: string | null): string {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase();
}

export function isValidIndianUpiId(value?: string | null): boolean {
  if (typeof value !== 'string') return false;
  if (/\s/.test(value.trim())) return false;
  const v = normalizeUpiId(value);
  if (!v) return false;
  if (v.includes('..')) return false;
  return UPI_REGEX.test(v);
}

export function isDriverVerifiedForPayouts(
  driver?: { verificationStatus?: string | null; isVerified?: boolean | null } | null
): boolean {
  if (!driver) return false;
  return driver.verificationStatus === 'verified' || driver.isVerified === true;
}

/** ramesh.p@okaxis -> ra*****@okaxis */
export function maskUpiId(value?: string | null): string {
  const v = normalizeUpiId(value);
  if (!v) return '';
  const at = v.indexOf('@');
  if (at <= 0) return v.length <= 2 ? v : `${v.slice(0, 2)}${'*'.repeat(Math.min(v.length - 2, 6))}`;
  const handle = v.slice(0, at);
  const bank = v.slice(at);
  const visible = handle.length <= 2 ? handle.slice(0, 1) : handle.slice(0, 2);
  const hidden = Math.max(1, Math.min(handle.length - visible.length, 6));
  return `${visible}${'*'.repeat(hidden)}${bank}`;
}
