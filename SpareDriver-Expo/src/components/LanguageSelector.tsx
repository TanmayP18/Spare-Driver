import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, Languages } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';
import { LANGUAGE_OPTIONS, LanguagePickerSheet } from './LanguagePickerSheet';

interface LanguageSelectorProps {
  /** Compact pill for headers; otherwise a full-width settings row. */
  compact?: boolean;
}

/**
 * Shows the current language and opens the language bottom sheet.
 * Selecting a language in the sheet switches the whole app instantly.
 */
export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact }) => {
  const { language, t } = useLanguage();
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;

  const current =
    LANGUAGE_OPTIONS.find(o => o.code === language) ?? LANGUAGE_OPTIONS[0];
  const currentName = t(current.nameKey);

  const animateTo = (toValue: number, duration: number) =>
    Animated.timing(scale, { toValue, duration, useNativeDriver: true }).start();

  const pressHandlers = {
    onPress: () => setOpen(true),
    onPressIn: () => animateTo(theme.motion.pressScale, theme.motion.pressInMs),
    onPressOut: () => animateTo(1, theme.motion.pressOutMs),
    accessibilityRole: 'button' as const,
    accessibilityLabel: t('ds_changeLanguageA11y', { language: currentName }),
    testID: 'language-selector',
  };

  return (
    <>
      {compact ? (
        <Animated.View style={[styles.compactWrap, { transform: [{ scale }] }]}>
          <Pressable
            {...pressHandlers}
            hitSlop={theme.hitSlop}
            style={[
              styles.pill,
              {
                backgroundColor: colors.surfaceSunken,
                borderColor: colors.border,
              },
            ]}
          >
            <Languages size={16} color={colors.textPrimary} strokeWidth={2.25} />
            <Text
              style={[styles.pillText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {currentName}
            </Text>
            <ChevronDown size={16} color={colors.textSecondary} strokeWidth={2.25} />
          </Pressable>
        </Animated.View>
      ) : (
        <Animated.View style={{ transform: [{ scale }] }}>
          <Pressable
            {...pressHandlers}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed ? colors.surfaceSunken : colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.rowBadge, { backgroundColor: colors.primarySoft }]}>
              <Text
                style={[styles.rowBadgeText, { color: colors.primarySoftText }]}
                allowFontScaling={false}
              >
                {current.badge}
              </Text>
            </View>
            <View style={styles.rowText}>
              <Text
                style={[theme.typography.subheading, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {currentName}
              </Text>
              <Text
                style={[theme.typography.small, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {t(current.greetingKey)}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2.25} />
          </Pressable>
        </Animated.View>
      )}

      <LanguagePickerSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  compactWrap: {
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    maxWidth: 96,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.minTouch + 12,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    gap: theme.spacing.md,
    marginVertical: theme.spacing.sm,
  },
  rowBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowBadgeText: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
});
