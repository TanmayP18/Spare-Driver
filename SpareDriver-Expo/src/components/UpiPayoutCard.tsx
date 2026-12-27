import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { CheckCircle2, ChevronRight, IndianRupee, Lock } from 'lucide-react-native';
import { theme } from '../theme';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { isDriverVerifiedForPayouts, isValidIndianUpiId, maskUpiId } from '../utils/upiUtils';

interface Props {
  driver: { verificationStatus?: string | null; isVerified?: boolean | null; upiId?: string | null };
  onVerify: () => void;
  onEdit: () => void;
}

/**
 * Payout UPI row. Unverified drivers see a locked state that routes to verification;
 * verified drivers see their masked UPI ID (or an add CTA) and a payout-ready pill.
 */
export const UpiPayoutCard = ({ driver, onVerify, onEdit }: Props) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const verified = isDriverVerifiedForPayouts(driver);
  const hasUpi = verified && isValidIndianUpiId(driver.upiId || '');

  if (!verified) {
    return (
      <AppCard variant="elevated" padding="none">
        <Pressable
          onPress={onVerify}
          accessibilityRole="button"
          accessibilityLabel={t('upiLockedMessage')}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSunken }]}
        >
          <View style={[styles.lockBadge, { backgroundColor: colors.surfaceSunken }]}>
            <Lock size={18} color={colors.textSecondary} />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('upiPayoutTitle')}</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>{t('upiLockedMessage')}</Text>
            <Text style={[styles.cta, { color: colors.primary }]}>{t('upiVerifyCta')}</Text>
          </View>
          <ChevronRight size={20} color={colors.textMuted} />
        </Pressable>
      </AppCard>
    );
  }

  return (
    <AppCard variant="elevated" padding="none">
      <Pressable
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={t('upiPayoutTitle')}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceSunken }]}
      >
        <IconBadge icon={IndianRupee} tone="success" size="sm" />
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('upiPayoutTitle')}</Text>
          <Text style={[styles.sub, theme.tabularNums, { color: colors.textSecondary }]}>
            {hasUpi ? maskUpiId(driver.upiId || '') : t('upiAddCta')}
          </Text>
          {hasUpi ? (
            <View style={[styles.pill, { backgroundColor: colors.successSoft }]}>
              <CheckCircle2 size={12} color={colors.successSoftText} />
              <Text style={[styles.pillText, { color: colors.successSoftText }]}>
                {t('upiPayoutReady')}
              </Text>
            </View>
          ) : null}
        </View>
        <ChevronRight size={20} color={colors.textMuted} />
      </Pressable>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    minHeight: theme.minTouch,
  },
  lockBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: { flex: 1, minWidth: 0 },
  title: { ...theme.typography.subheading },
  sub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  cta: { ...theme.typography.label, marginTop: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  pillText: { ...theme.typography.micro },
});
