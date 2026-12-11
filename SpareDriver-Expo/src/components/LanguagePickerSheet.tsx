import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageCode, TranslationKey } from '../i18n/translations';
import { theme } from '../theme';
import { BottomSheetModal } from './BottomSheetModal';

/**
 * Each language is presented in its own script (endonym), whatever the
 * current UI language. `badge` is the script glyph shown in the circle.
 * The name and greeting come from translation keys whose values are the
 * same in en/mr/hi.
 */
export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  badge: string;
  nameKey: TranslationKey;
  greetingKey: TranslationKey;
}[] = [
  { code: 'en', badge: 'En', nameKey: 'ds_langNameEn', greetingKey: 'ds_langGreetingEn' },
  { code: 'mr', badge: 'म', nameKey: 'ds_langNameMr', greetingKey: 'ds_langGreetingMr' },
  { code: 'hi', badge: 'हिं', nameKey: 'ds_langNameHi', greetingKey: 'ds_langGreetingHi' },
];

/** Time the check mark stays visible before the sheet closes. */
const CLOSE_DELAY_MS = 180;

interface LanguagePickerSheetProps {
  visible: boolean;
  onClose: () => void;
}

export const LanguagePickerSheet: React.FC<LanguagePickerSheetProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useAppTheme();
  const { language, setLanguage, t } = useLanguage();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    },
    [],
  );

  const handleSelect = (code: LanguageCode) => {
    if (code !== language) {
      // Switch instantly; persistence happens inside the context.
      setLanguage(code).catch(() => {});
    }
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
    closeTimer.current = setTimeout(onClose, CLOSE_DELAY_MS);
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title={t('ds_chooseLanguageTitle')}
      subtitle={t('ds_chooseLanguageSubtitle')}
      testID="language-picker-sheet"
    >
      <View style={styles.list}>
        {LANGUAGE_OPTIONS.map(opt => {
          const selected = opt.code === language;
          const name = t(opt.nameKey);
          return (
            <Pressable
              key={opt.code}
              onPress={() => handleSelect(opt.code)}
              accessibilityRole="radio"
              accessibilityState={{ selected, checked: selected }}
              accessibilityLabel={
                selected ? `${name}, ${t('ds_selectedA11y')}` : name
              }
              testID={`language-option-${opt.code}`}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected
                    ? colors.primarySoft
                    : pressed
                    ? colors.surfaceSunken
                    : colors.surface,
                  borderColor: selected ? colors.primary : colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: selected ? colors.primary : colors.neutralSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: selected
                        ? colors.textOnPrimary
                        : colors.neutralSoftText,
                    },
                  ]}
                  allowFontScaling={false}
                >
                  {opt.badge}
                </Text>
              </View>

              <View style={styles.rowText}>
                <Text
                  style={[
                    theme.typography.subheading,
                    {
                      color: selected ? colors.primarySoftText : colors.textPrimary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {name}
                </Text>
                <Text
                  style={[
                    theme.typography.bodyMd,
                    {
                      color: selected
                        ? colors.primarySoftText
                        : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t(opt.greetingKey)}
                </Text>
              </View>

              <View style={styles.trailing}>
                {selected && (
                  <Check size={22} color={colors.primary} strokeWidth={2.5} />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.radii.lg,
    borderWidth: 1.5,
    gap: theme.spacing.md,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 16,
    fontWeight: '700',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  trailing: {
    width: 24,
    alignItems: 'center',
    flexShrink: 0,
  },
});
