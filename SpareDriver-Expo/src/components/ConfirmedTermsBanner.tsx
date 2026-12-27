import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { ArrowRight, ChevronDown, ChevronUp, Lock } from 'lucide-react-native';
import { theme } from '../theme';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/pricingUtils';
import type { ConfirmedTermsSummary } from '../utils/chatModeUtils';

interface ConfirmedTermsBannerProps {
  summary: ConfirmedTermsSummary;
  /** Keeps the banner to its header row, e.g. while the keyboard is open. */
  compact?: boolean;
  /** Opens the booking's Trip Extension / Live Trip Meter controls. */
  onOpenTripControls: () => void;
}

/** Read-only agreed terms pinned above the chat once the driver has accepted. */
export const ConfirmedTermsBanner: React.FC<ConfirmedTermsBannerProps> = ({
  summary,
  compact = false,
  onOpenTripControls,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(true);
  const isOpen = expanded && !compact;
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  const toggle = () => {
    if (compact) {
      Keyboard.dismiss();
      setExpanded(true);
      return;
    }
    setExpanded((prev) => !prev);
  };

  const renderRow = (label: string, value: string) => (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}>
      <View style={[styles.card, { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle }]}>
        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          accessibilityLabel={`${t('chatTermsTitle')}, ${formatCurrency(summary.confirmedFare)}`}
          hitSlop={theme.hitSlop}
          style={({ pressed }) => [styles.header, pressed && styles.pressed]}
        >
          <Lock size={18} color={colors.primary} strokeWidth={2.2} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('chatTermsTitle')}</Text>
          {isOpen ? null : (
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
              {formatCurrency(summary.confirmedFare)}
            </Text>
          )}
          <Chevron size={18} color={colors.textSecondary} strokeWidth={2.2} />
        </Pressable>

        {isOpen ? (
          <View style={styles.body}>
            {renderRow(
              summary.isExtended ? t('chatTermsFareExtended') : t('chatTermsFare'),
              formatCurrency(summary.confirmedFare),
            )}
            {summary.showPaymentSplit && summary.advancePaid > 0
              ? renderRow(
                  summary.isAdvancePaid ? t('chatTermsAdvancePaid') : t('chatTermsAdvanceDue'),
                  formatCurrency(summary.advancePaid),
                )
              : null}
            {summary.showPaymentSplit
              ? renderRow(t('chatTermsBalance'), formatCurrency(summary.remainingBalance))
              : null}
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {`${summary.formattedDateRange} • ${t(summary.tripTypeLabel)}`}
            </Text>
          </View>
        ) : null}

        {isOpen && summary.canExtendTrip ? (
          <Pressable
            onPress={onOpenTripControls}
            accessibilityRole="button"
            accessibilityLabel={t('chatTermsExtendLink')}
            style={({ pressed }) => [
              styles.link,
              { backgroundColor: colors.primarySoft },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.linkText, { color: colors.primarySoftText }]}>
              {t('chatTermsExtendLink')}
            </Text>
            <ArrowRight size={16} color={colors.primarySoftText} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  card: {
    borderRadius: theme.radii.md,
    borderWidth: 1,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 32 },
  title: { ...theme.typography.label, flex: 1 },
  body: { marginTop: theme.spacing.xs, gap: theme.spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  rowLabel: { ...theme.typography.small, flex: 1 },
  rowValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0 },
  meta: { ...theme.typography.small, ...theme.tabularNums },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 40,
    marginTop: theme.spacing.sm,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs,
  },
  linkText: { ...theme.typography.small, fontWeight: '600', flex: 1 },
  pressed: { opacity: 0.85 },
});
