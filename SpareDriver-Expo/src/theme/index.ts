export type ThemeMode = 'light' | 'dark' | 'system';

/** Ordered colour stops, drawn top-left to bottom-right by GradientSurface. */
export type GradientStops = readonly [string, string, ...string[]];

/**
 * Executive gradients. Text on them uses the paired token, which meets
 * WCAG AA (>= 4.5:1) against every stop:
 *   hero         -> textOnHero / textOnHeroMuted
 *   primaryCta   -> textOnPrimary
 *   emeraldTrust -> textOnTrust
 *   goldPartner  -> textOnGold
 *   cardSubtle   -> textPrimary / textSecondary
 */
export interface GradientPalette {
  hero: GradientStops;
  primaryCta: GradientStops;
  emeraldTrust: GradientStops;
  goldPartner: GradientStops;
  cardSubtle: GradientStops;
}

export type GradientPreset = keyof GradientPalette;

/**
 * Spare Driver colour contract.
 *
 * Every filled surface token has a paired foreground token that meets
 * WCAG AA (>= 4.5:1) in both palettes. Pair them, never mix:
 *   primary      -> textOnPrimary
 *   accent       -> textOnAccent      (secondary is the legacy alias of accent)
 *   danger       -> textOnDanger
 *   warning      -> textOnWarning
 *   success      -> textOnSuccess
 *   surface/card -> textOnSurface (== textPrimary)
 *   *Soft        -> *SoftText
 * See DESIGN_SYSTEM.md for the measured ratios.
 */
export interface ColorPalette {
  // ---- Legacy keys (kept for backward compatibility) ----
  primary: string;
  primaryLight: string;
  secondary: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  card: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  danger: string;
  success: string;
  warning: string;
  info: string;
  border: string;
  inputBackground: string;
  inputText: string;
  inputPlaceholder: string;

  // ---- Paired foregrounds ----
  textOnPrimary: string;
  textOnAccent: string;
  textOnDanger: string;
  textOnWarning: string;
  textOnSuccess: string;
  textOnSurface: string;

  // ---- Brand accent (saffron) ----
  accent: string;
  accentSoft: string;
  accentSoftText: string;

  // ---- Tonal primary ----
  primarySoft: string;
  primarySoftText: string;

  // ---- Surfaces ----
  surfaceElevated: string;
  surfaceTinted: string;
  surfaceSunken: string;

  // ---- Borders ----
  borderSubtle: string;
  borderStrong: string;

  // ---- Status tints (background + paired text) ----
  successSoft: string;
  successSoftText: string;
  dangerSoft: string;
  dangerSoftText: string;
  warningSoft: string;
  warningSoftText: string;
  infoSoft: string;
  infoSoftText: string;
  neutralSoft: string;
  neutralSoftText: string;

  // ---- Misc ----
  starActive: string;
  starInactive: string;
  overlay: string;
  tabBar: string;
  tabIndicator: string;
  tabActive: string;
  tabInactive: string;
  shadow: string;

  // ---- Gradients + their paired foregrounds ----
  gradients: GradientPalette;
  textOnHero: string;
  textOnHeroMuted: string;
  textOnTrust: string;
  textOnGold: string;
  /** Translucent chip fill and outline for pills and icons that sit on a gradient. */
  gradientChip: string;
  gradientChipBorder: string;
}

export const lightColors: ColorPalette = {
  primary: '#1E3A8A',
  primaryLight: '#EFF6FF',
  secondary: '#F59E0B',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceVariant: '#F1F5F9',
  card: '#FFFFFF',
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#475569',
  danger: '#DC2626',
  success: '#047857',
  warning: '#B45309',
  info: '#1D4ED8',
  border: '#E2E8F0',
  inputBackground: '#FFFFFF',
  inputText: '#111827',
  inputPlaceholder: '#64748B',

  textOnPrimary: '#FFFFFF',
  textOnAccent: '#1C1917',
  textOnDanger: '#FFFFFF',
  textOnWarning: '#FFFFFF',
  textOnSuccess: '#FFFFFF',
  textOnSurface: '#111827',

  accent: '#F59E0B',
  accentSoft: '#FEF3C7',
  accentSoftText: '#92400E',

  primarySoft: '#EFF6FF',
  primarySoftText: '#1E3A8A',

  surfaceElevated: '#FFFFFF',
  surfaceTinted: '#EFF6FF',
  surfaceSunken: '#F1F5F9',

  borderSubtle: '#EEF2F6',
  borderStrong: '#CBD5E1',

  successSoft: '#ECFDF5',
  successSoftText: '#047857',
  dangerSoft: '#FEF2F2',
  dangerSoftText: '#B91C1C',
  warningSoft: '#FFF7ED',
  warningSoftText: '#9A3412',
  infoSoft: '#EFF6FF',
  infoSoftText: '#1D4ED8',
  neutralSoft: '#F1F5F9',
  neutralSoftText: '#334155',

  starActive: '#B45309',
  starInactive: '#CBD5E1',
  overlay: 'rgba(15, 23, 42, 0.48)',
  tabBar: '#FFFFFF',
  tabIndicator: '#E0E9FF',
  tabActive: '#1E3A8A',
  tabInactive: '#475569',
  shadow: '#0F172A',

  gradients: {
    hero: ['#172554', '#1E3A8A', '#1D4ED8'],
    primaryCta: ['#1E3A8A', '#1D4ED8', '#4338CA'],
    emeraldTrust: ['#064E3B', '#047857', '#0F766E'],
    goldPartner: ['#FCD34D', '#F59E0B', '#E08E0B'],
    cardSubtle: ['#FFFFFF', '#F8FAFF', '#EDF3FF'],
  },
  textOnHero: '#FFFFFF',
  textOnHeroMuted: '#DBEAFE',
  textOnTrust: '#FFFFFF',
  textOnGold: '#1C1917',
  gradientChip: 'rgba(255, 255, 255, 0.14)',
  gradientChipBorder: 'rgba(255, 255, 255, 0.24)',
};

export const darkColors: ColorPalette = {
  primary: '#60A5FA',
  primaryLight: '#172554',
  secondary: '#FBBF24',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceVariant: '#334155',
  card: '#1E293B',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#8B9AB0',
  danger: '#F87171',
  success: '#34D399',
  warning: '#FBBF24',
  info: '#60A5FA',
  border: '#334155',
  inputBackground: '#1E293B',
  inputText: '#F8FAFC',
  inputPlaceholder: '#94A3B8',

  textOnPrimary: '#0B1220',
  textOnAccent: '#1C1917',
  textOnDanger: '#1C0A0A',
  textOnWarning: '#1C1917',
  textOnSuccess: '#052E1C',
  textOnSurface: '#F8FAFC',

  accent: '#FBBF24',
  accentSoft: '#3A2A0A',
  accentSoftText: '#FCD34D',

  primarySoft: '#172554',
  primarySoftText: '#93C5FD',

  surfaceElevated: '#273449',
  surfaceTinted: '#172554',
  surfaceSunken: '#0B1220',

  borderSubtle: '#273449',
  borderStrong: '#475569',

  successSoft: '#0B3B2E',
  successSoftText: '#6EE7B7',
  dangerSoft: '#3F1515',
  dangerSoftText: '#FCA5A5',
  warningSoft: '#3A2A0A',
  warningSoftText: '#FCD34D',
  infoSoft: '#172554',
  infoSoftText: '#93C5FD',
  neutralSoft: '#273449',
  neutralSoftText: '#CBD5E1',

  starActive: '#FBBF24',
  starInactive: '#475569',
  overlay: 'rgba(2, 6, 23, 0.64)',
  tabBar: '#111A2E',
  tabIndicator: '#1E3A6E',
  tabActive: '#93C5FD',
  tabInactive: '#94A3B8',
  shadow: '#000000',

  gradients: {
    hero: ['#0B1530', '#16295A', '#1E40AF'],
    primaryCta: ['#93C5FD', '#60A5FA', '#818CF8'],
    emeraldTrust: ['#053B2D', '#065F46', '#115E59'],
    goldPartner: ['#FBBF24', '#F59E0B', '#D97706'],
    cardSubtle: ['#273449', '#1E293B', '#1A2338'],
  },
  textOnHero: '#FFFFFF',
  textOnHeroMuted: '#DBEAFE',
  textOnTrust: '#FFFFFF',
  textOnGold: '#1C1917',
  gradientChip: 'rgba(255, 255, 255, 0.12)',
  gradientChipBorder: 'rgba(255, 255, 255, 0.2)',
};

const sharedThemeMetrics = {
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radii: {
    sm: 8,
    md: 12,
    standard: 12,
    lg: 16,
    xl: 20,
    sheet: 24,
    pill: 9999,
  },
  typography: {
    // Legacy scale (kept)
    h1: { fontSize: 24, fontWeight: '700' as const },
    h2: { fontSize: 18, fontWeight: '600' as const },
    body: { fontSize: 14, fontWeight: '400' as const },
    caption: { fontSize: 12, fontWeight: '500' as const },
    // Extended scale with line heights (Devanagari-safe: >= 1.35x)
    display: { fontSize: 30, lineHeight: 38, fontWeight: '800' as const },
    title: { fontSize: 22, lineHeight: 30, fontWeight: '700' as const },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
    subheading: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
    bodyLg: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
    bodyMd: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
    label: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
    small: { fontSize: 12, lineHeight: 17, fontWeight: '500' as const },
    micro: { fontSize: 11, lineHeight: 15, fontWeight: '600' as const },
  },
  /** Apply to every ₹ amount, count, time or KPI value. */
  tabularNums: { fontVariant: ['tabular-nums' as const] },
  motion: {
    pressScale: 0.98,
    pressInMs: 90,
    pressOutMs: 160,
    sheetMs: 260,
    backdropMs: 200,
  },
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
  minTouch: 48,
};

/** Shadow recipes. Pass the theme's `colors.shadow` as the colour. */
export const makeShadow = (level: 0 | 1 | 2 | 3, shadowColor: string) => {
  if (level === 0) {
    return {};
  }
  const map = {
    1: { y: 1, r: 3, o: 0.08, e: 1 },
    2: { y: 4, r: 10, o: 0.1, e: 3 },
    3: { y: 10, r: 24, o: 0.16, e: 8 },
  } as const;
  const s = map[level];
  return {
    shadowColor,
    shadowOffset: { width: 0, height: s.y },
    shadowRadius: s.r,
    shadowOpacity: s.o,
    elevation: s.e,
  };
};

export const getTheme = (isDark: boolean) => ({
  colors: isDark ? darkColors : lightColors,
  ...sharedThemeMetrics,
  isDark,
});

// Default static export for backward compatibility.
// Use it for metrics only; colours must come from useAppTheme().
export const theme = {
  colors: lightColors,
  ...sharedThemeMetrics,
  isDark: false,
};
