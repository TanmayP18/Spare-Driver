import { FONT_LABELS } from '../components/AppearanceCustomizationCard';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const THEME_LABELS = { light: 'themeLight', dark: 'themeDark', system: 'themeSystem' } as const;

/** Current theme, language and font for the "App appearance" row, e.g. "Light · EN · Modern". */
export const useAppearanceSummary = (): string => {
  const { themeMode, fontPreset } = useAppTheme();
  const { t, language } = useLanguage();
  return [t(THEME_LABELS[themeMode]), language.toUpperCase(), t(FONT_LABELS[fontPreset])].join(' · ');
};
