import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import { LanguageCode } from '../i18n/translations';

interface LanguageSelectorProps {
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact }) => {
  const { language, setLanguage } = useLanguage();
  const { colors, isDark } = useAppTheme();

  const options: { code: LanguageCode; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'mr', label: 'मराठी' },
    { code: 'hi', label: 'हिंदी' },
  ];

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      {options.map((opt) => {
        const isSelected = language === opt.code;
        return (
          <TouchableOpacity
            key={opt.code}
            onPress={() => setLanguage(opt.code)}
            style={[
              styles.pill,
              compact && styles.compactPill,
              {
                backgroundColor: isSelected
                  ? colors.primary
                  : isDark
                  ? colors.surfaceVariant
                  : '#E2E8F0',
              },
            ]}
          >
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
    paddingHorizontal: 14,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 14,
  },
  pillText: {
    fontSize: 13,
  },
  compactPillText: {
    fontSize: 11,
  },
});
