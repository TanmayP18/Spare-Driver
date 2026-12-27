import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { BedDouble, Lock, Repeat, Utensils } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/pricingUtils';
import { FOOD_ALLOWANCE_PER_DAY } from '../utils/rateCardUtils';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { OutstationHaltAgreement } from '../types';
import { HALT_NOTE_MAX_LENGTH } from '../utils/haltAgreementUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';

interface OutstationHaltCardProps {
  mode: 'edit' | 'readonly';
  agreement: OutstationHaltAgreement;
  isMultiDay: boolean;
  locked?: boolean;
  /** Per-day food allowance from the live rate card or the booking's rate snapshot. */
  foodAllowancePerDay?: number;
  onChange?: (next: OutstationHaltAgreement) => void;
  style?: object;
}

export const OutstationHaltCard: React.FC<OutstationHaltCardProps> = ({
  mode,
  agreement,
  isMultiDay,
  locked = false,
  foodAllowancePerDay = FOOD_ALLOWANCE_PER_DAY,
  onChange,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const isEditable = mode === 'edit' && !locked && typeof onChange === 'function';

  const update = (patch: Partial<OutstationHaltAgreement>) => {
    if (!onChange) return;
    onChange({ ...agreement, ...patch });
  };

  const renderPill = (
    active: boolean,
    label: string,
    onPress: () => void,
    testID: string
  ) => (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.pill,
        {
          backgroundColor: active ? colors.primarySoft : colors.surfaceTinted,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.pillText,
          { color: active ? colors.primarySoftText : colors.textSecondary },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const allowanceLabel = t('haltMealsAllowance', { rate: formatCurrency(foodAllowancePerDay) });
  const mealsSummary =
    agreement.mealsArrangement === 'customer_provides'
      ? t('haltMealsCustomer')
      : allowanceLabel;

  const staySummary =
    agreement.overnightStay === 'driver_arranges'
      ? t('haltStayDriver')
      : t('haltStayCustomer');

  const returnSummary =
    agreement.returnType === 'one_way_drop'
      ? t('haltReturnOneWay')
      : t('haltReturnRound');

  return (
    <AppCard variant="elevated" padding="md" style={[styles.card, style]}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <IconBadge icon={BedDouble} tone="primary" size="sm" />
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('haltCardTitle')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {isEditable ? t('haltCardSubtitleEdit') : t('haltCardSubtitleReadonly')}
            </Text>
          </View>
        </View>
        {locked || mode === 'readonly' ? (
          <View
            style={[
              styles.lockPill,
              {
                backgroundColor: locked ? colors.successSoft : colors.surfaceTinted,
                borderColor: locked ? colors.success : colors.border,
              },
            ]}
          >
            <Lock size={12} color={locked ? colors.successSoftText : colors.textSecondary} />
            <Text
              style={[
                styles.lockPillText,
                { color: locked ? colors.successSoftText : colors.textSecondary },
              ]}
            >
              {locked ? t('haltLockedBadge') : t('haltUpfrontBadge')}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 1. Driver Meals */}
      <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
        <View style={styles.sectionHeader}>
          <Utensils size={15} color={colors.textSecondary} />
          <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
            {t('haltMealsLabel')}
          </Text>
        </View>
        {isEditable ? (
          <View style={styles.pillRow}>
            {renderPill(
              agreement.mealsArrangement === 'customer_provides',
              t('haltMealsCustomer'),
              () => update({ mealsArrangement: 'customer_provides' }),
              'halt-meals-customer'
            )}
            {renderPill(
              agreement.mealsArrangement === 'allowance_500',
              allowanceLabel,
              () => update({ mealsArrangement: 'allowance_500' }),
              'halt-meals-allowance'
            )}
          </View>
        ) : (
          <Text
            style={[
              styles.readonlyValue,
              {
                color:
                  agreement.mealsArrangement === 'customer_provides'
                    ? colors.successSoftText
                    : colors.textPrimary,
              },
            ]}
          >
            {mealsSummary}
          </Text>
        )}
      </View>

      {/* 2. Overnight Stay (multi-day only or when set) */}
      {(isMultiDay || agreement.overnightStay) && (
        <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
          <View style={styles.sectionHeader}>
            <BedDouble size={15} color={colors.textSecondary} />
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              {t('haltStayLabel')}
            </Text>
          </View>
          {isEditable ? (
            <>
              <View style={styles.pillRow}>
                {renderPill(
                  (agreement.overnightStay || 'customer_arranges') === 'customer_arranges',
                  t('haltStayCustomer'),
                  () => update({ overnightStay: 'customer_arranges' }),
                  'halt-stay-customer'
                )}
                {renderPill(
                  agreement.overnightStay === 'driver_arranges',
                  t('haltStayDriver'),
                  () => update({ overnightStay: 'driver_arranges' }),
                  'halt-stay-driver'
                )}
              </View>
              <TextInput
                testID="halt-stay-note"
                value={agreement.overnightHaltNote || ''}
                onChangeText={(txt) => update({ overnightHaltNote: txt.slice(0, HALT_NOTE_MAX_LENGTH) })}
                placeholder={t('haltStayNotePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                maxLength={HALT_NOTE_MAX_LENGTH}
                style={[
                  styles.input,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceTinted,
                    borderColor: colors.border,
                  },
                ]}
              />
            </>
          ) : (
            <>
              <Text style={[styles.readonlyValue, { color: colors.textPrimary }]}>
                {staySummary}
              </Text>
              {agreement.overnightHaltNote ? (
                <Text style={[styles.noteText, { color: colors.textSecondary }]}>
                  {agreement.overnightHaltNote}
                </Text>
              ) : null}
            </>
          )}
        </View>
      )}

      {/* 3. Return Type */}
      <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
        <View style={styles.sectionHeader}>
          <Repeat size={15} color={colors.textSecondary} />
          <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
            {t('haltReturnLabel')}
          </Text>
        </View>
        {isEditable ? (
          <>
            <View style={styles.pillRow}>
              {renderPill(
                agreement.returnType === 'round_trip',
                t('haltReturnRound'),
                () => update({ returnType: 'round_trip', returnTravelNote: undefined }),
                'halt-return-round'
              )}
              {renderPill(
                agreement.returnType === 'one_way_drop',
                t('haltReturnOneWay'),
                () => update({ returnType: 'one_way_drop' }),
                'halt-return-oneway'
              )}
            </View>
            {agreement.returnType === 'one_way_drop' && (
              <TextInput
                testID="halt-return-note"
                value={agreement.returnTravelNote || ''}
                onChangeText={(txt) => update({ returnTravelNote: txt.slice(0, HALT_NOTE_MAX_LENGTH) })}
                placeholder={t('haltReturnNotePlaceholder')}
                placeholderTextColor={colors.textSecondary}
                maxLength={HALT_NOTE_MAX_LENGTH}
                style={[
                  styles.input,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surfaceTinted,
                    borderColor: colors.border,
                  },
                ]}
              />
            )}
          </>
        ) : (
          <>
            <Text style={[styles.readonlyValue, { color: colors.textPrimary }]}>
              {returnSummary}
            </Text>
            {agreement.returnType === 'one_way_drop' && agreement.returnTravelNote ? (
              <Text style={[styles.noteText, { color: colors.textSecondary }]}>
                {agreement.returnTravelNote}
              </Text>
            ) : null}
          </>
        )}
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
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  lockPillText: { ...theme.typography.micro, fontWeight: '600' },
  section: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  sectionLabel: { ...theme.typography.small, fontWeight: '600', flexShrink: 1 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  pill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    flexShrink: 1,
  },
  pillText: { ...theme.typography.small, fontWeight: '600' },
  input: {
    marginTop: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    ...theme.typography.small,
  },
  readonlyValue: { ...theme.typography.body, fontWeight: '600' },
  noteText: { ...theme.typography.small, marginTop: 2 },
});
