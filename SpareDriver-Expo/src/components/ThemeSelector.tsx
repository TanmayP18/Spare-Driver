import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { ThemeMode } from '../theme';

interface ThemeSelectorProps {
  compact?: boolean;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ compact }) => {
  const { themeMode, setThemeMode, colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const options: { mode: ThemeMode; label: string; icon: string }[] = [
    { mode: 'light', label: t('themeLight'), icon: '☀️' },
    { mode: 'dark', label: t('themeDark'), icon: '🌙' },
    { mode: 'system', label: t('themeSystem'), icon: '⚙️' },
  ];

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      {options.map((opt) => {
        const isSelected = themeMode === opt.mode;
        return (
          <TouchableOpacity
            key={opt.mode}
            onPress={() => setThemeMode(opt.mode)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`${opt.label} theme`}
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.pill,
              compact && styles.compactPill,
              {
                backgroundColor: isSelected
                  ? colors.primary
                  : isDark
                  ? colors.surfaceVariant
                  : '#F1F5F9',
                borderColor: isSelected
                  ? colors.primary
                  : isDark
                  ? colors.border
                  : '#CBD5E1',
              },
            ]}
          >
            <View style={styles.pillContent}>
              <Text style={[styles.pillIcon, compact && styles.compactPillIcon]}>{opt.icon}</Text>
              <Text
                style={[
                  styles.pillText,
                  compact && styles.compactPillText,
                  {
                    color: isSelected ? '#FFFFFF' : colors.textPrimary,
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {opt.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  compactContainer: {
    gap: 4,
    marginVertical: 0,
  },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 14,
  },
  pillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillIcon: {
    fontSize: 14,
  },
  compactPillIcon: {
    fontSize: 11,
  },
  pillText: {
    fontSize: 13,
  },
  compactPillText: {
    fontSize: 11,
  },
});
