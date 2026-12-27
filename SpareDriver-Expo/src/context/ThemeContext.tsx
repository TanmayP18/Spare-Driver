import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeMode, getTheme, lightColors, ColorPalette } from '../theme';
import {
  DEFAULT_FONT_PRESET,
  DEFAULT_TEXT_SCALE,
  FontFamilies,
  FontPreset,
  TextScale,
  getFontFamilies,
  normalizeFontPreset,
  normalizeTextScale,
  scaleFontSize,
} from '../utils/typographyUtils';

const THEME_STORAGE_KEY = '@sparedriver_theme_mode';
const FONT_STORAGE_KEY = '@sparedriver_font_preset';
const TEXT_SCALE_STORAGE_KEY = '@sparedriver_text_scale';

interface ThemeContextType {
  themeMode: ThemeMode;
  isDark: boolean;
  theme: ReturnType<typeof getTheme>;
  colors: ColorPalette;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  fontPreset: FontPreset;
  setFontPreset: (preset: FontPreset) => Promise<void>;
  textScale: TextScale;
  setTextScale: (scale: TextScale) => Promise<void>;
  /** Font families of the selected preset on this platform. */
  fontFamilies: FontFamilies;
  /** Applies the selected text size to a base font size. */
  scaledFontSize: (size: number) => number;
}

const defaultTheme = getTheme(false);

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'system',
  isDark: false,
  theme: defaultTheme,
  colors: lightColors,
  setThemeMode: async () => {},
  fontPreset: DEFAULT_FONT_PRESET,
  setFontPreset: async () => {},
  textScale: DEFAULT_TEXT_SCALE,
  setTextScale: async () => {},
  fontFamilies: getFontFamilies(DEFAULT_FONT_PRESET, Platform.OS),
  scaledFontSize: (size) => size,
});

const persist = async (key: string, value: string) => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch (e) {
    console.warn('Failed to persist appearance preference:', e);
  }
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [fontPreset, setFontPresetState] = useState<FontPreset>(DEFAULT_FONT_PRESET);
  const [textScale, setTextScaleState] = useState<TextScale>(DEFAULT_TEXT_SCALE);

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const [storedMode, storedFont, storedScale] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(FONT_STORAGE_KEY),
          AsyncStorage.getItem(TEXT_SCALE_STORAGE_KEY),
        ]);
        if (storedMode === 'light' || storedMode === 'dark' || storedMode === 'system') {
          setThemeModeState(storedMode);
        }
        setFontPresetState(normalizeFontPreset(storedFont));
        setTextScaleState(normalizeTextScale(storedScale));
      } catch (e) {
        console.warn('Failed to load appearance preferences:', e);
      }
    };
    loadPreferences();
  }, []);

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && systemColorScheme === 'dark');

  const value = useMemo<ThemeContextType>(() => {
    const theme = getTheme(isDark);
    return {
      themeMode,
      isDark,
      theme,
      colors: theme.colors,
      setThemeMode: (mode) => {
        setThemeModeState(mode);
        return persist(THEME_STORAGE_KEY, mode);
      },
      fontPreset,
      setFontPreset: (preset) => {
        setFontPresetState(preset);
        return persist(FONT_STORAGE_KEY, preset);
      },
      textScale,
      setTextScale: (scale) => {
        setTextScaleState(scale);
        return persist(TEXT_SCALE_STORAGE_KEY, scale);
      },
      fontFamilies: getFontFamilies(fontPreset, Platform.OS),
      scaledFontSize: (size) => scaleFontSize(size, textScale),
    };
  }, [themeMode, isDark, fontPreset, textScale]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useAppTheme = () => useContext(ThemeContext);
