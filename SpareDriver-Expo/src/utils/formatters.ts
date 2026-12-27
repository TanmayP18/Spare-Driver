export const formatRating = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null) return '0.00';
  const num = Number(value);
  if (!isFinite(num)) return '0.00';
  return num.toFixed(2);
};

/** True when a name has at least one letter: English, accented Latin, or Devanagari (Marathi, Hindi). */
export const hasNameLetter = (name: unknown): boolean =>
  typeof name === 'string' && /[a-zA-Z\u00C0-\u017F\u0904-\u0939\u0958-\u0961\u0972-\u097F]/.test(name);

/** Trimmed text, or '' for anything that is not a string. */
export const toText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/**
 * `encodeURIComponent` that never throws. Cutting a name to a fixed length can split an emoji in
 * half, and the half that is left makes the built-in function throw a URIError.
 */
export const encodeUrlText = (value: unknown): string =>
  encodeURIComponent(
    String(value ?? '').replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (c) => (c.length === 2 ? c : '\uFFFD')),
  );

/** Text made safe for HTML templates such as the PDF report. */
export const escapeHtml = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** JSON that is safe inside an HTML `<script>` element: no value can close the tag. */
export const toInlineScriptJson = (value: unknown): string =>
  (JSON.stringify(value) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
