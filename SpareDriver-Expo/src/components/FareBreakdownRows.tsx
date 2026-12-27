import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { TranslationKey } from '../i18n/translations';
import { VehicleType } from '../types';
import { Gift } from 'lucide-react-native';
import { PLATFORM_FEE, formatCurrency } from '../utils/pricingUtils';
import { useAppTheme } from '../context/ThemeContext';
import { theme } from '../theme';

export function getVehicleLabelKey(vehicleType?: VehicleType): TranslationKey {
  switch (vehicleType) {
    case 'hatchback':
      return 'vehicleHatchback';
    case 'suv_muv':
      return 'vehicleSuvMuv';
    case 'luxury':
      return 'vehicleLuxury';
    case 'sedan':
    default:
      return 'vehicleSedan';
  }
}

export interface FareBreakdownRowsProps {
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  colors: {
    textPrimary: string;
    textSecondary: string;
    primary: string;
    border: string;
  };
  baseDriverWage?: number;
  agreedDriverWage?: number;
  vehicleType?: VehicleType;
  vehicleMultiplier?: number;
  overtimeHours?: number;
  overtimeAmount?: number;
  extraHourRate?: number;
  /** @deprecated Night allowance is no longer charged; accepted for compatibility and never rendered. */
  nightCount?: number;
  /** @deprecated Night allowance is no longer charged; accepted for compatibility and never rendered. */
  nightAllowanceAmount?: number;
  returnTransitAmount?: number;
  distanceSurchargeAmount?: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  foodAllowanceAmount?: number;
  extensionExtraAmount?: number;
  extensionAddedDays?: number;
  /** Tighter rows and no heading, for use inside cards and accordions. */
  compact?: boolean;
  /** When provided, a divider and a bold total row are rendered after the items. */
  totalAmount?: number;
  /** Already-translated label for the total row. Defaults to t('totalLabel'). */
  totalLabel?: string;
}

interface RowProps {
  label: string;
  subLabel?: string;
  subLabelColor?: string;
  value: string;
  valueColor?: string;
  compact: boolean;
  labelColor: string;
  defaultValueColor: string;
  dividerColor: string;
  last?: boolean;
}

const Row: React.FC<RowProps> = ({
  label,
  subLabel,
  subLabelColor,
  value,
  valueColor,
  compact,
  labelColor,
  defaultValueColor,
  dividerColor,
  last,
}) => (
  <View
    style={[
      styles.row,
      compact ? styles.rowCompact : null,
      { borderBottomColor: last ? 'transparent' : dividerColor },
    ]}
  >
    <View style={styles.labelCol}>
      <Text style={[compact ? styles.labelCompact : styles.label, { color: labelColor }]}>
        {label}
      </Text>
      {subLabel ? (
        <Text style={[styles.subLabel, { color: subLabelColor || labelColor }]}>{subLabel}</Text>
      ) : null}
    </View>
    <Text
      style={[
        compact ? styles.valueCompact : styles.value,
        theme.tabularNums,
        { color: valueColor || defaultValueColor },
      ]}
    >
      {value}
    </Text>
  </View>
);

export const FareBreakdownRows: React.FC<FareBreakdownRowsProps> = ({
  t,
  colors,
  baseDriverWage,
  agreedDriverWage,
  vehicleType,
  vehicleMultiplier,
  overtimeHours,
  overtimeAmount,
  extraHourRate,
  returnTransitAmount,
  distanceSurchargeAmount,
  foodArrangement,
  foodAllowanceAmount,
  extensionExtraAmount,
  extensionAddedDays,
  compact = false,
  totalAmount,
  totalLabel,
}) => {
  const { colors: palette } = useAppTheme();

  const showWageRow = agreedDriverWage !== undefined || baseDriverWage !== undefined;
  const resolvedWage = agreedDriverWage !== undefined ? agreedDriverWage : baseDriverWage;
  const wageLabel = agreedDriverWage !== undefined ? t('agreedDriverWageLabel') : t('baseDriverWageLabel');

  const hasOvertime = overtimeAmount !== undefined && overtimeAmount > 0;
  const hasReturn = returnTransitAmount !== undefined && returnTransitAmount > 0;
  const hasFatigue = distanceSurchargeAmount !== undefined && distanceSurchargeAmount > 0;
  const hasFood =
    foodArrangement === 'provided_by_customer' ||
    foodArrangement === 'driver_self' ||
    (foodAllowanceAmount !== undefined && foodAllowanceAmount > 0);
  const hasExtension = extensionExtraAmount !== undefined && extensionExtraAmount > 0;

  if (!showWageRow && !hasOvertime && !hasReturn && !hasFatigue && !hasFood && !hasExtension) {
    return null;
  }

  let wageSubLabel: string | undefined;
  let wageSubLabelColor: string | undefined;
  if (agreedDriverWage === undefined) {
    if (vehicleMultiplier !== undefined && vehicleMultiplier > 1) {
      wageSubLabel = t('vehicleMultiplierApplied', { mult: vehicleMultiplier });
      wageSubLabelColor = colors.primary;
    } else if (vehicleType) {
      wageSubLabel = t(getVehicleLabelKey(vehicleType));
      wageSubLabelColor = colors.textSecondary;
    }
  }

  const rows: Omit<RowProps, 'compact' | 'labelColor' | 'defaultValueColor' | 'dividerColor'>[] = [];

  if (showWageRow && resolvedWage !== undefined) {
    rows.push({
      label: wageLabel,
      subLabel: wageSubLabel,
      subLabelColor: wageSubLabelColor,
      value: formatCurrency(resolvedWage),
    });
  }
  if (hasOvertime) {
    rows.push({
      label:
        overtimeHours && overtimeHours > 0
          ? t('overtimeChargeLabel', { hours: overtimeHours, rate: extraHourRate || Math.round(overtimeAmount! / overtimeHours) })
          : t('overtimeSimpleLabel'),
      value: formatCurrency(overtimeAmount!),
    });
  }
  if (hasReturn) {
    rows.push({ label: t('returnTransitFeeLabel'), value: formatCurrency(returnTransitAmount!) });
  }
  if (hasFatigue) {
    rows.push({ label: t('distanceFatigueLabel'), value: formatCurrency(distanceSurchargeAmount!) });
  }
  if (hasFood) {
    rows.push({
      label: t('foodAllowance'),
      value:
        foodArrangement === 'provided_by_customer'
          ? t('foodIncludedZero')
          : foodArrangement === 'driver_self' && (!foodAllowanceAmount || foodAllowanceAmount <= 0)
          ? t('foodSelf')
          : formatCurrency(foodAllowanceAmount || 0),
      valueColor: foodArrangement === 'provided_by_customer' ? palette.success : undefined,
    });
  }
  if (hasExtension) {
    rows.push({
      label:
        extensionAddedDays && extensionAddedDays > 0
          ? t('extBreakdownRowDays', { count: extensionAddedDays })
          : t('extBreakdownRow'),
      value: `+${formatCurrency(extensionExtraAmount!)}`,
      valueColor: palette.success,
    });
  }

  const hasTotal = totalAmount !== undefined;

  return (
    <View
      style={[
        compact ? styles.containerCompact : styles.container,
        compact ? null : { borderTopColor: colors.border },
      ]}
    >
      {!compact && (
        <Text style={[styles.heading, { color: colors.textSecondary }]}>
          {t('fareBreakdownTitle')}
        </Text>
      )}

      {rows.map((row, idx) => (
        <Row
          key={`fare-row-${idx}`}
          {...row}
          compact={compact}
          labelColor={colors.textSecondary}
          defaultValueColor={colors.textPrimary}
          dividerColor={palette.borderSubtle}
          last={idx === rows.length - 1}
        />
      ))}

      {hasTotal && (
        <>
          <View style={[styles.totalDivider, { backgroundColor: colors.border }]} />
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>
              {totalLabel || t('totalLabel')}
            </Text>
            <Text style={[styles.totalValue, theme.tabularNums, { color: colors.textPrimary }]}>
              {formatCurrency(totalAmount!)}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};

export interface UpfrontPaymentBreakdownProps {
  t: FareBreakdownRowsProps['t'];
  /** `customer` shows what is due and when; `driver` shows what the driver receives. */
  audience: 'customer' | 'driver';
  tripFare: number;
  driverSettlementAdvance: number;
  platformFee: number;
  totalDeposit: number;
  balanceToDriver: number;
  /** The platform fee was waived as the every-5th-trip loyalty reward. */
  loyaltyFeeWaived?: boolean;
  /** The waiver is a travel company's monthly volume perk, not the 5th-trip reward. */
  isVolumeWaiver?: boolean;
}

/**
 * Upfront disclosure of the confirmation deposit, with the platform fee listed on its own line
 * before any payment is taken (CCPA Dark Patterns Guidelines 2023: no drip pricing).
 */
export const UpfrontPaymentBreakdown: React.FC<UpfrontPaymentBreakdownProps> = ({
  t,
  audience,
  tripFare,
  driverSettlementAdvance,
  platformFee,
  totalDeposit,
  balanceToDriver,
  loyaltyFeeWaived = false,
  isVolumeWaiver = false,
}) => {
  const { colors } = useAppTheme();
  const isCustomer = audience === 'customer';

  const rows: { label: string; hint?: string; value: string; strong?: boolean }[] = isCustomer
    ? [
        { label: t('tripFareLabel'), value: formatCurrency(tripFare) },
        {
          label: t('driverSettlementAdvanceLabel'),
          hint: t('driverSettlementAdvanceHint'),
          value: formatCurrency(driverSettlementAdvance),
        },
        {
          label: t('platformConvenienceFeeLabel'),
          hint: platformFee > 0 ? t('platformConvenienceFeeHint') : undefined,
          value: formatCurrency(platformFee),
        },
        { label: t('totalDueNowLabel'), value: formatCurrency(totalDeposit), strong: true },
        { label: t('remainingBalanceAfterTripLabel'), value: formatCurrency(balanceToDriver) },
        { label: t('customerTotalOutlayLabel'), value: formatCurrency(tripFare + platformFee) },
      ]
    : [
        { label: t('driverAdvanceSecuredLabel'), value: formatCurrency(driverSettlementAdvance) },
        { label: t('driverDirectBalanceLabel'), value: formatCurrency(balanceToDriver) },
        { label: t('driverCommissionLabel'), value: formatCurrency(0) },
        {
          label: t('driverTotalReceivedLabel'),
          value: formatCurrency(driverSettlementAdvance + balanceToDriver),
          strong: true,
        },
      ];

  return (
    <View
      style={[
        styles.upfrontBox,
        { backgroundColor: colors.surfaceTinted, borderColor: colors.borderSubtle },
      ]}
    >
      <Text style={[styles.upfrontTitle, { color: colors.textPrimary }]}>
        {t(isCustomer ? 'upfrontPaymentTitle' : 'driverEarningsSplitTitle')}
      </Text>
      {rows.map((row) => (
        <Row
          key={row.label}
          label={row.label}
          subLabel={row.hint}
          value={row.value}
          valueColor={row.strong ? colors.primary : undefined}
          compact={!row.strong}
          labelColor={row.strong ? colors.textPrimary : colors.textSecondary}
          defaultValueColor={colors.textPrimary}
          dividerColor={colors.borderSubtle}
        />
      ))}
      {isCustomer && loyaltyFeeWaived ? (
        <View style={[styles.rewardRow, { backgroundColor: colors.success }]} testID="loyalty-reward-row">
          <Gift size={18} color={colors.textOnSuccess} />
          <Text style={[styles.rewardText, { color: colors.textOnSuccess }]}>
            {t(isVolumeWaiver ? 'tvRewardRow' : 'loyaltyRewardRow', { fee: formatCurrency(PLATFORM_FEE), advance: formatCurrency(driverSettlementAdvance) })}
          </Text>
        </View>
      ) : null}
      <View style={[styles.commissionNote, { backgroundColor: colors.successSoft }]}>
        <Text style={[styles.commissionTitle, { color: colors.successSoftText }]}>
          {t('zeroCommissionTitle')}
        </Text>
        <Text style={[styles.commissionBody, { color: colors.successSoftText }]}>
          {t('zeroCommissionNote', {
            advance: formatCurrency(driverSettlementAdvance),
            balance: formatCurrency(balanceToDriver),
            total: formatCurrency(driverSettlementAdvance + balanceToDriver),
          })}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  upfrontBox: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  upfrontTitle: {
    ...theme.typography.label,
    marginBottom: theme.spacing.xs,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  rewardText: {
    ...theme.typography.small,
    fontWeight: '700',
    flex: 1,
  },
  commissionNote: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  commissionTitle: {
    ...theme.typography.small,
    fontWeight: '700',
  },
  commissionBody: {
    ...theme.typography.small,
    marginTop: 2,
  },
  container: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  containerCompact: {
    marginTop: theme.spacing.xs,
  },
  heading: {
    ...theme.typography.small,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowCompact: {
    paddingVertical: 6,
  },
  labelCol: {
    flex: 1,
    flexShrink: 1,
    marginRight: theme.spacing.md,
  },
  label: {
    ...theme.typography.bodyMd,
    flexShrink: 1,
  },
  labelCompact: {
    ...theme.typography.small,
    flexShrink: 1,
  },
  subLabel: {
    ...theme.typography.micro,
    fontWeight: '500',
    marginTop: 1,
  },
  value: {
    ...theme.typography.label,
    ...theme.tabularNums,
    flexShrink: 0,
    maxWidth: '48%',
    textAlign: 'right',
  },
  valueCompact: {
    ...theme.typography.small,
    ...theme.tabularNums,
    fontWeight: '600',
    flexShrink: 0,
    maxWidth: '48%',
    textAlign: 'right',
  },
  totalDivider: {
    height: 1,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  totalLabel: {
    ...theme.typography.subheading,
    flex: 1,
  },
  totalValue: {
    ...theme.typography.heading,
    flexShrink: 0,
    textAlign: 'right',
  },
});
