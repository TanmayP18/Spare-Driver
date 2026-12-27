import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { Clock, Gauge, Info, Lock, Receipt } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatIstDateTime } from '../utils/istFormat';
import { theme } from '../theme';
import { Booking } from '../types';
import { formatCurrency } from '../utils/pricingUtils';
import {
  calculateLiveTripMeter,
  formatElapsedDuration,
} from '../utils/liveTripMeterUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';

interface LiveTripMeterCardProps {
  booking: Booking;
  role: 'customer' | 'driver';
  style?: object;
}

const formatStartClock = (iso: string | null): string => formatIstDateTime(iso) || '—';

export const LiveTripMeterCard: React.FC<LiveTripMeterCardProps> = ({
  booking,
  role,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const isCompleted = booking.status === 'completed';
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (isCompleted || booking.status !== 'in_progress') return undefined;
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, [booking.status, isCompleted]);

  if (booking.status !== 'in_progress' && booking.status !== 'completed') {
    return null;
  }

  // Use locked Final Settlement Receipt on completed trips if present
  const locked = isCompleted ? booking.finalSettlement : null;
  const computed = calculateLiveTripMeter(booking, now);
  const meter = locked
    ? {
        ...computed,
        ...locked,
        graceMinutes: computed.graceMinutes,
        daysCount: computed.daysCount,
      }
    : computed;

  // Tolls the driver paid are not part of the stored settlement, but the customer pays them back in the same cash.
  const tolls = booking.completionConfirmation?.tollOrExtraCharges || 0;

  const isLive = booking.status === 'in_progress';
  const rowColor = colors.textSecondary;
  const valColor = colors.textPrimary;

  return (
    <AppCard variant="elevated" padding="md" style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <IconBadge
            icon={isLive ? Gauge : Receipt}
            tone={isLive ? 'primary' : 'success'}
            size="sm"
          />
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {isLive ? t('meterTitleLive') : t('meterTitleFinal')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {meter.startedAt
                ? t('meterStartedAt', { time: formatStartClock(meter.startedAt) })
                : t('meterStartTimePending')}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor: isLive ? colors.primarySoft : colors.successSoft,
            },
          ]}
        >
          {isLive ? (
            <Clock size={12} color={colors.primarySoftText} />
          ) : (
            <Lock size={12} color={colors.successSoftText} />
          )}
          <Text
            style={[
              styles.statusPillText,
              { color: isLive ? colors.primarySoftText : colors.successSoftText },
            ]}
          >
            {isLive ? t('meterBadgeLive') : t('meterBadgeLocked')}
          </Text>
        </View>
      </View>

      {/* Elapsed duty timer banner */}
      <View
        style={[
          styles.timerBox,
          { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.timerCol}>
          <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
            {t('meterElapsedDutyLabel')}
          </Text>
          <Text style={[styles.timerValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {formatElapsedDuration(meter.elapsedMinutes)}
          </Text>
        </View>
        <View style={[styles.timerDivider, { backgroundColor: colors.borderSubtle }]} />
        <View style={styles.timerCol}>
          <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
            {t('meterDutyLimitLabel')}
          </Text>
          <Text style={[styles.timerSubValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {`${Math.round(meter.dutyThresholdMinutes / 60)}h + ${meter.graceMinutes}m`}
          </Text>
        </View>
      </View>

      {/* Line items — anti-double-counting: baseWageExcludingFood + foodAllowanceAmount === baseTripTotal */}
      <View style={styles.rowsWrap}>
        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: rowColor }]}>
            {meter.extensionExtraTotal > 0
              ? t('meterBaseAndExtLabel', { days: meter.extensionAddedDays })
              : t('meterBaseTripLabel')}
          </Text>
          <Text style={[styles.rowValue, theme.tabularNums, { color: valColor }]}>
            {formatCurrency(meter.baseWageExcludingFood)}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: rowColor }]}>
            {meter.mealsProvidedByCustomer
              ? t('meterFoodProvidedLabel')
              : t('meterFoodAllowanceLabel', { days: meter.daysCount })}
          </Text>
          <Text
            style={[
              styles.rowValue,
              theme.tabularNums,
              {
                color: meter.mealsProvidedByCustomer
                  ? colors.successSoftText
                  : valColor,
              },
            ]}
          >
            {meter.mealsProvidedByCustomer
              ? formatCurrency(0)
              : formatCurrency(meter.foodAllowanceAmount)}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: rowColor }]}>
            {meter.overtimeHours > 0
              ? t('meterOvertimeChargedLabel', {
                  hours: meter.overtimeHours,
                  rate: formatCurrency(Math.round(meter.overtimeAmount / meter.overtimeHours)),
                })
              : t('meterOvertimeGraceLabel')}
          </Text>
          <Text
            style={[
              styles.rowValue,
              theme.tabularNums,
              { color: meter.overtimeAmount > 0 ? colors.warningSoftText : valColor },
            ]}
          >
            {meter.overtimeAmount > 0
              ? `+${formatCurrency(meter.overtimeAmount)}`
              : formatCurrency(0)}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: rowColor }]}>{t('meterNightLabel')}</Text>
          <Text style={[styles.rowValue, theme.tabularNums, { color: colors.successSoftText }]}>
            {formatCurrency(0)}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: rowColor }]}>
            {meter.totalDistanceDrivenKm !== null
              ? t('meterExtraKmWithDistLabel', { km: meter.totalDistanceDrivenKm })
              : t('meterExtraKmLabel')}
          </Text>
          <Text style={[styles.rowValue, theme.tabularNums, { color: colors.successSoftText }]}>
            {formatCurrency(0)}
          </Text>
        </View>

        {tolls > 0 && (
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: rowColor }]}>{t('tollsAndParkingLabel').replace(/:$/, '')}</Text>
            <Text style={[styles.rowValue, theme.tabularNums, { color: valColor }]}>{`+${formatCurrency(tolls)}`}</Text>
          </View>
        )}

        {meter.driverDepositAdvance > 0 && (
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: rowColor }]}>
              {t('meterAdvancePaidLabel')}
            </Text>
            <Text style={[styles.rowValue, theme.tabularNums, { color: colors.primary }]}>
              {`−${formatCurrency(meter.driverDepositAdvance)}`}
            </Text>
          </View>
        )}

        {meter.platformFeePaid > 0 && (
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: rowColor }]}>
              {t('meterPlatformFeeLabel', { fee: formatCurrency(meter.platformFeePaid) })}
            </Text>
            <Text style={[styles.rowValue, { color: rowColor }]}>{t('meterNotDeducted')}</Text>
          </View>
        )}
      </View>

      <View style={[styles.totalBox, { borderTopColor: colors.border }]}>
        <View style={styles.totalLabelCol}>
          <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>
            {role === 'driver' ? t('meterBalanceCollectDriver') : t('meterBalancePayCustomer')}
          </Text>
          <Text style={[styles.totalHint, { color: colors.textSecondary }]}>
            {t('meterGrossTotalHint', { amount: formatCurrency(meter.grossTotal + tolls) })}
          </Text>
        </View>
        <Text style={[styles.totalValue, theme.tabularNums, { color: colors.primary }]}>
          {formatCurrency(meter.balancePayableToDriver + tolls)}
        </Text>
      </View>

      <View style={styles.disclaimerRow}>
        <Info size={13} color={colors.textSecondary} />
        <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
          {t('meterIntermediaryDisclaimer')}
        </Text>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: theme.spacing.lg },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 },
  headerTextCol: { flex: 1 },
  title: { ...theme.typography.subheading },
  subtitle: { ...theme.typography.micro, marginTop: 2 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
  },
  statusPillText: { ...theme.typography.micro, fontWeight: '700' },
  timerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  timerCol: { flex: 1 },
  timerDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
    marginHorizontal: theme.spacing.sm,
  },
  timerLabel: { ...theme.typography.micro },
  timerValue: { ...theme.typography.subheading, marginTop: 2 },
  timerSubValue: { ...theme.typography.body, fontWeight: '700', marginTop: 2 },
  rowsWrap: { gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingVertical: 2,
  },
  rowLabel: { ...theme.typography.small, flex: 1 },
  rowValue: { ...theme.typography.small, fontWeight: '600' },
  totalBox: {
    borderTopWidth: 1,
    paddingTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  totalLabelCol: { flex: 1 },
  totalLabel: { ...theme.typography.body, fontWeight: '700' },
  totalHint: { ...theme.typography.micro, marginTop: 2 },
  totalValue: { ...theme.typography.heading },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  disclaimerText: { ...theme.typography.micro, flex: 1, lineHeight: 16 },
});
