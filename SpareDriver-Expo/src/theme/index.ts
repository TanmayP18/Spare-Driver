export type ThemeMode = 'light' | 'dark' | 'system';

export interface ColorPalette {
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
  textMuted: '#64748B',
  danger: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#3B82F6',
  border: '#E2E8F0',
  inputBackground: '#FFFFFF',
  inputText: '#111827',
  inputPlaceholder: '#64748B',
};

export const darkColors: ColorPalette = {
  primary: '#3B82F6',
  primaryLight: '#1E293B',
  secondary: '#FBBF24',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceVariant: '#334155',
  card: '#1E293B',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  danger: '#F87171',
  success: '#34D399',
  warning: '#FBBF24',
  info: '#60A5FA',
  border: '#334155',
  inputBackground: '#1E293B',
  inputText: '#F8FAFC',
  inputPlaceholder: '#94A3B8',
};

const sharedThemeMetrics = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radii: {
    standard: 12,
    pill: 9999,
  },
  typography: {
    h1: { fontSize: 24, fontWeight: '700' as const },
    h2: { fontSize: 18, fontWeight: '600' as const },
    body: { fontSize: 14, fontWeight: '400' as const },
    caption: { fontSize: 12, fontWeight: '500' as const },
  },
};

export const getTheme = (isDark: boolean) => ({
  colors: isDark ? darkColors : lightColors,
  ...sharedThemeMetrics,
  isDark,
});

// Default static export for backward compatibility
export const theme = {
  colors: lightColors,
  ...sharedThemeMetrics,
  isDark: false,
};
