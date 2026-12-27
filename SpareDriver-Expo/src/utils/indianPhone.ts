/** Indian phone helpers with no storage or Firebase imports, so pure rule modules can use them. */
import { encodeUrlText } from './formatters';

/**
 * Accepts a 10-digit Indian mobile number, optionally prefixed with `+91`, `91` or `0`,
 * with spaces / dashes / parentheses. Returns `91XXXXXXXXXX` or `null`.
 */
export const normalizeIndianPhone = (raw: string | null | undefined): string | null => {
  if (!raw) {
    return null;
  }
  const trimmed = String(raw).trim();
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    return null;
  }
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return `91${digits}`;
};

export const buildWhatsAppUrl = (phone: string, message: string): string | null => {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) {
    return null;
  }
  return `https://wa.me/${normalized}?text=${encodeUrlText(message)}`;
};
