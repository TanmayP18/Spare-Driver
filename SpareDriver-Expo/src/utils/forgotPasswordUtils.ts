/**
 * Pure helpers for the Forgot Password flow.
 *
 * Kept framework-free so they can be unit tested and shared by the screen and AuthService.
 * Error mapping returns translation keys only — raw Firebase messages are never shown to users.
 */

/** Minimum wait between two reset-link sends from the same screen session. */
export const RESET_RESEND_COOLDOWN_MS = 30 * 1000;

/**
 * Strict-enough email shape check: one "@", a non-empty local part without spaces,
 * and a dotted domain whose TLD is at least 2 letters.
 */
const RESET_EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;

/** Trims surrounding whitespace and lowercases the address before it is sent to Firebase. */
export function normalizeResetEmail(raw: string | null | undefined): string {
  return String(raw ?? '').trim().toLowerCase();
}

/** Validates an already-normalized (or raw) email address. */
export function isValidResetEmail(raw: string | null | undefined): boolean {
  const email = normalizeResetEmail(raw);
  if (!email || email.length > 254) {
    return false;
  }
  if (email.includes('..')) {
    return false;
  }
  return RESET_EMAIL_PATTERN.test(email);
}

/**
 * Returns the translation key for inline validation feedback, or null when the email is valid.
 * Empty input → `forgotErrorMissingEmail`; malformed → `forgotErrorInvalidEmail`.
 */
export function getResetEmailValidationKey(raw: string | null | undefined): string | null {
  const email = normalizeResetEmail(raw);
  if (!email) {
    return 'forgotErrorMissingEmail';
  }
  return isValidResetEmail(email) ? null : 'forgotErrorInvalidEmail';
}

/**
 * Maps a Firebase Auth error (or its code) to a localized translation key.
 *
 * `auth/user-not-found` intentionally returns null: the UI treats it as a success so the
 * screen never reveals whether an account exists for an email (enumeration safety).
 */
export function mapPasswordResetError(errOrCode: unknown): string | null {
  const code =
    typeof errOrCode === 'string'
      ? errOrCode
      : String((errOrCode as { code?: unknown } | null | undefined)?.code ?? '');

  switch (code) {
    case 'auth/user-not-found':
      return null;
    case 'auth/invalid-email':
      return 'forgotErrorInvalidEmail';
    case 'auth/missing-email':
      return 'forgotErrorMissingEmail';
    case 'auth/too-many-requests':
      return 'forgotErrorTooManyRequests';
    case 'auth/network-request-failed':
      return 'forgotErrorNetwork';
    default:
      return 'forgotErrorGeneric';
  }
}

/** Whole seconds left before another reset link may be sent (0 when allowed). */
export function getResendSecondsLeft(lastSentAt: number | null, now: number = Date.now()): number {
  if (!lastSentAt) {
    return 0;
  }
  const remaining = RESET_RESEND_COOLDOWN_MS - (now - lastSentAt);
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}
