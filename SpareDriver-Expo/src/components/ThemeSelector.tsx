import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Moon, Smartphone, Sun, type LucideIcon } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme, ThemeMode } from '../theme';

interface ThemeSelectorProps {
  /** Icon-only segments for tight headers. */
  compact?: boolean;
}

const OPTIONS: { mode: ThemeMode; labelKey: string; Icon: LucideIcon }[] = [
  { mode: 'light', labelKey: 'themeLight', Icon: Sun },
  { mode: 'dark', labelKey: 'themeDark', Icon: Moon },
  { mode: 'system', labelKey: 'themeSystem', Icon: Smartphone },
];

/** Segmented Light / Dark / System control. */
export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ compact }) => {
  const { themeMode, setThemeMode, colors } = useAppTheme();
  const { t } = useLanguage();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.track,
        compact ? styles.trackCompact : styles.trackFull,
        { backgroundColor: colors.surfaceSunken, borderColor: colors.border },
      ]}
    >
      {OPTIONS.map(({ mode, labelKey, Icon }) => {
        const selected = themeMode === mode;
        const label = t(labelKey);
        const fg = selected ? colors.textOnPrimary : colors.textSecondary;
        return (
          <Pressable
            key={mode}
            onPress={() => setThemeMode(mode)}
            hitSlop={compact ? theme.hitSlop : undefined}
            accessibilityRole="radio"
            accessibilityLabel={t('ds_themeOptionA11y', { mode: label })}
            accessibilityState={{ selected, checked: selected }}
            testID={`theme-option-${mode}`}
            style={({ pressed }) => [
              styles.segment,
              compact ? styles.segmentCompact : styles.segmentFull,
              {
                backgroundColor: selected ? colors.primary : 'transparent',
                opacity: pressed && !selected ? 0.7 : 1,
              },
            ]}
          >
            <Icon size={compact ? 16 : 18} color={fg} strokeWidth={2.25} />
            {!compact && (
              <Text
                style={[
                  styles.segmentText,
                  { color: selected ? colors.textOnPrimary : colors.textPrimary },
                ]}
              >
                {label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    padding: 3,
  },
  trackFull: {
    alignSelf: 'stretch',
    marginVertical: theme.spacing.sm,
  },
  trackCompact: {
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.pill,
    gap: 6,
  },
  segmentFull: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: theme.spacing.sm,
  },
  segmentCompact: {
    width: 36,
    height: 30,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
});
