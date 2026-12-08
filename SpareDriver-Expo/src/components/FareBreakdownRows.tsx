import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TranslationKey } from '../i18n/translations';
import { VehicleType } from '../types';
import { formatCurrency } from '../utils/pricingUtils';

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
  nightCount?: number;
  nightAllowanceAmount?: number;
  returnTransitAmount?: number;
  distanceSurchargeAmount?: number;
  foodArrangement?: 'driver_self' | 'provided_by_customer' | 'allowance';
  foodAllowanceAmount?: number;
}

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
  nightCount,
  nightAllowanceAmount,
  returnTransitAmount,
  distanceSurchargeAmount,
  foodArrangement,
  foodAllowanceAmount,
}) => {
  const showWageRow = agreedDriverWage !== undefined || baseDriverWage !== undefined;
  const resolvedWage = agreedDriverWage !== undefined ? agreedDriverWage : baseDriverWage;
  const wageLabel = agreedDriverWage !== undefined ? t('agreedDriverWageLabel') : t('baseDriverWageLabel');

  const hasOvertime = overtimeAmount !== undefined && overtimeAmount > 0;
  const hasNight = nightAllowanceAmount !== undefined && nightAllowanceAmount > 0;
  const hasReturn = returnTransitAmount !== undefined && returnTransitAmount > 0;
  const hasFatigue = distanceSurchargeAmount !== undefined && distanceSurchargeAmount > 0;
  const hasFood =
    foodArrangement === 'provided_by_customer' ||
    foodArrangement === 'driver_self' ||
    (foodAllowanceAmount !== undefined && foodAllowanceAmount > 0);

  if (!showWageRow && !hasOvertime && !hasNight && !hasReturn && !hasFatigue && !hasFood) {
    return null;
  }

  return (
    <View style={[styles.container, { borderTopColor: colors.border }]}>
      <Text style={[styles.heading, { color: colors.textSecondary }]}>
        {t('fareBreakdownTitle')}
      </Text>

      {showWageRow && resolvedWage !== undefined && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <View style={styles.labelCol}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{wageLabel}</Text>
            {agreedDriverWage === undefined &&
              vehicleMultiplier !== undefined &&
              vehicleMultiplier > 1 && (
                <Text style={[styles.subLabel, { color: colors.primary }]}>
                  {t('vehicleMultiplierApplied', { mult: vehicleMultiplier })}
                </Text>
              )}
            {agreedDriverWage === undefined &&
              (!vehicleMultiplier || vehicleMultiplier <= 1) &&
              vehicleType && (
                <Text style={[styles.subLabel, { color: colors.textSecondary }]}>
                  {t(getVehicleLabelKey(vehicleType))}
                </Text>
              )}
          </View>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatCurrency(resolvedWage)}
          </Text>
        </View>
      )}

      {hasOvertime && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {overtimeHours && overtimeHours > 0
              ? t('overtimeChargeLabel', {
                  hours: overtimeHours,
                  rate: extraHourRate || 100,
                })
              : t('overtimeSimpleLabel')}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatCurrency(overtimeAmount!)}
          </Text>
        </View>
      )}

      {hasNight && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {nightCount && nightCount > 0
              ? t('nightAllowanceLabel', { count: nightCount })
              : t('nightAllowanceSimpleLabel')}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatCurrency(nightAllowanceAmount!)}
          </Text>
        </View>
      )}

      {hasReturn && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t('returnTransitFeeLabel')}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatCurrency(returnTransitAmount!)}
          </Text>
        </View>
      )}

      {hasFatigue && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t('distanceFatigueLabel')}
          </Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>
            {formatCurrency(distanceSurchargeAmount!)}
          </Text>
        </View>
      )}

      {hasFood && (
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t('foodAllowance')}
          </Text>
          <Text
            style={[
              styles.value,
              {
                color:
                  foodArrangement === 'provided_by_customer'
                    ? '#059669'
                    : colors.textPrimary,
              },
            ]}
          >
            {foodArrangement === 'provided_by_customer'
              ? t('foodIncludedZero')
              : foodArrangement === 'driver_self' && (!foodAllowanceAmount || foodAllowanceAmount <= 0)
              ? t('foodSelf')
              : formatCurrency(foodAllowanceAmount || 0)}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  heading: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  labelCol: {
    flex: 1,
    paddingRight: 8,
  },
  label: {
    fontSize: 12,
    flexShrink: 1,
  },
  subLabel: {
    fontSize: 10,
    marginTop: 1,
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
  },
});
