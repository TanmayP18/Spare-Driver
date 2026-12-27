import type { ReactNode } from 'react';
import type { TextStyle } from 'react-native';

export type FontPreset = 'modern' | 'editorial' | 'technical';
export type TextScale = 'compact' | 'standard' | 'comfortable';

export interface FontFamilies {
  regular: string;
  medium: string;
  bold: string;
}

export const DEFAULT_FONT_PRESET: FontPreset = 'modern';
export const DEFAULT_TEXT_SCALE: TextScale = 'standard';

export const FONT_PRESETS: readonly FontPreset[] = ['modern', 'editorial', 'technical'];
export const TEXT_SCALES: readonly TextScale[] = ['compact', 'standard', 'comfortable'];

export const TEXT_SCALE_FACTORS: Record<TextScale, number> = {
  compact: 0.94,
  standard: 1,
  comfortable: 1.08,
};

const same = (family: string): FontFamilies => ({ regular: family, medium: family, bold: family });

/** Families that ship with the OS, so no font files are bundled. fontWeight still picks the weight. */
const FAMILIES: Record<FontPreset, { android: FontFamilies; ios: FontFamilies }> = {
  modern: {
    android: { regular: 'sans-serif', medium: 'sans-serif-medium', bold: 'sans-serif' },
    ios: same('System'),
  },
  editorial: { android: same('serif'), ios: same('Georgia') },
  technical: { android: same('sans-serif-condensed'), ios: same('Avenir Next Condensed') },
};

/** Any unknown or corrupt stored value becomes the default. */
export const normalizeFontPreset = (value: unknown): FontPreset =>
  FONT_PRESETS.find((preset) => preset === value) ?? DEFAULT_FONT_PRESET;

export const normalizeTextScale = (value: unknown): TextScale =>
  TEXT_SCALES.find((scale) => scale === value) ?? DEFAULT_TEXT_SCALE;

export const getFontFamilies = (preset: unknown, platform: string): FontFamilies =>
  FAMILIES[normalizeFontPreset(preset)][platform === 'ios' ? 'ios' : 'android'];

/** Scales a font size or line height, to one decimal place. */
export const scaleFontSize = (size: number, scale: unknown): number =>
  Math.round(size * TEXT_SCALE_FACTORS[normalizeTextScale(scale)] * 10) / 10;

const familyForWeight = (families: FontFamilies, weight: TextStyle['fontWeight']): string => {
  if (weight === 'bold' || Number(weight) >= 700) return families.bold;
  return Number(weight) >= 500 ? families.medium : families.regular;
};

/**
 * The style overrides that apply the user's font and text size to an already flattened style.
 * Returns null when nothing changes. An explicit fontFamily in the style is kept, and a nested
 * Text without a fontSize keeps inheriting its parent's (already scaled) size.
 */
export function getTypographyOverrides(
  style: TextStyle | undefined,
  preset: unknown,
  scale: unknown,
  platform: string,
  devanagari = false,
): TextStyle | null {
  const fontPreset = normalizeFontPreset(preset);
  const textScale = normalizeTextScale(scale);
  const overrides: TextStyle = {};
  if (fontPreset !== DEFAULT_FONT_PRESET && !style?.fontFamily) {
    overrides.fontFamily = familyForWeight(getFontFamilies(fontPreset, platform), style?.fontWeight);
  }
  if (textScale !== DEFAULT_TEXT_SCALE) {
    if (typeof style?.fontSize === 'number') overrides.fontSize = scaleFontSize(style.fontSize, textScale);
    if (typeof style?.lineHeight === 'number') overrides.lineHeight = scaleFontSize(style.lineHeight, textScale);
  }
  // Android's Devanagari serif is taller than our line heights, which cut off the vowel signs on top.
  const lineHeight = overrides.lineHeight ?? style?.lineHeight;
  const fontSize = overrides.fontSize ?? style?.fontSize;
  if (devanagari && platform === 'android' && (overrides.fontFamily ?? style?.fontFamily) === 'serif' && lineHeight && fontSize) {
    overrides.lineHeight = Math.max(lineHeight, Math.ceil(fontSize * DEVANAGARI_SERIF_LINE_RATIO));
  }
  return Object.keys(overrides).length > 0 ? overrides : null;
}

const DEVANAGARI = /[\u0900-\u097F]/;
const THIN_SPACE = '\u2009';
const DEVANAGARI_SERIF_LINE_RATIO = 1.75;

/** Whether the text written directly in a Text (not in nested elements) contains Marathi or Hindi. */
export const hasDevanagari = (children: ReactNode): boolean =>
  (Array.isArray(children) ? children : [children]).some((part) => typeof part === 'string' && DEVANAGARI.test(part));

/**
 * Android can lay a Text out one pixel narrower than it measured it. In Marathi and Hindi labels
 * the last word then wraps out of sight ("कन्फ़र्म /" instead of "कन्फ़र्म / स्वीकृत"). A trailing thin
 * space is measured but ignored when lines are broken, so it absorbs the missing pixel.
 */
export function addDevanagariSlack(children: ReactNode, platform: string): ReactNode {
  if (platform !== 'android') return children;
  const parts = Array.isArray(children) ? children : [children];
  if (!parts.every((part) => typeof part === 'string' || typeof part === 'number')) return children;
  const text = parts.join('');
  return DEVANAGARI.test(text) && !/\s$/.test(text) ? `${text}${THIN_SPACE}` : children;
}
