import React, { useState } from 'react';
import { View, Pressable, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { AppText as Text } from './AppText';
import { Check, FileText } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { LegalTermsModal } from './LegalTermsModal';

interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Extra clause covered by the same tick, e.g. the commercial clause for travel companies. */
  addendum?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Mandatory consent checkbox for the Intermediary Terms & Liability Disclaimer.
 * "Read Full Terms" opens the full sheet; agreeing there ticks the box.
 */
export const TermsConsentRow: React.FC<Props> = ({ checked, onChange, addendum, style, testID }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [termsOpen, setTermsOpen] = useState(false);

  return (
    <View style={style}>
      <Pressable
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={[t('termsConsentLabel'), addendum].filter(Boolean).join(' ')}
        onPress={() => onChange(!checked)}
        style={({ pressed }) => [
          styles.row,
          {
            borderColor: checked ? colors.primary : colors.borderStrong,
            backgroundColor: checked ? colors.primarySoft : colors.inputBackground,
            transform: [{ scale: pressed ? theme.motion.pressScale : 1 }],
          },
        ]}
      >
        <View
          style={[
            styles.checkbox,
            {
              borderColor: checked ? colors.primary : colors.borderStrong,
              backgroundColor: checked ? colors.primary : colors.surface,
            },
          ]}
        >
          {checked ? <Check size={14} color={colors.textOnPrimary} strokeWidth={3} /> : null}
        </View>
        <View style={styles.copy}>
          <Text style={[theme.typography.label, { color: colors.textPrimary }]}>
            {t('termsConsentTitle')}
          </Text>
          <Text style={[theme.typography.small, styles.body, { color: colors.textSecondary }]}>
            {t('termsConsentLabel')}
          </Text>
          {addendum ? (
            <Text style={[theme.typography.small, styles.addendum, { color: colors.textPrimary }]}>{addendum}</Text>
          ) : null}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('termsConsentReadFull')}
        onPress={() => setTermsOpen(true)}
        hitSlop={theme.hitSlop}
        style={({ pressed }) => [styles.link, { opacity: pressed ? 0.7 : 1 }]}
      >
        <FileText size={16} color={colors.primary} strokeWidth={2.2} />
        <Text style={[theme.typography.label, styles.linkText, { color: colors.primary }]}>
          {t('termsConsentReadFull')}
        </Text>
      </Pressable>

      <LegalTermsModal
        visible={termsOpen}
        onClose={() => setTermsOpen(false)}
        onAgree={() => onChange(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1.5,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    minHeight: theme.minTouch,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm + 2,
    marginTop: 1,
    flexShrink: 0,
  },
  copy: {
    flex: 1,
  },
  addendum: {
    marginTop: theme.spacing.sm,
    fontWeight: '600',
  },
  body: {
    marginTop: theme.spacing.xxs,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: theme.minTouch,
    paddingHorizontal: theme.spacing.xs,
  },
  linkText: {
    marginLeft: theme.spacing.xs,
  },
});
