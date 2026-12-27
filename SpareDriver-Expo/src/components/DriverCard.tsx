import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { AppText as Text } from './AppText';
import {
  BadgeCheck,
  Briefcase,
  ChevronDown,
  ChevronUp,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react-native';
import { theme } from '../theme';
import { DriverSummary } from '../types';
import { Avatar } from './Avatar';
import { AppCard } from './AppCard';
import { PrimaryButton } from './PrimaryButton';
import { FareBreakdownRows } from './FareBreakdownRows';
import { getRatingLabel } from '../utils/driverReviewRatings';
import { formatCurrency } from '../utils/pricingUtils';
import { RateCardService } from '../services/rateCardService';
import { getAdminMinRates, resolveDriverRateCard } from '../utils/rateCardUtils';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { TripEstimate, estimateSubLabel } from '../utils/tripEstimate';
import { TierPill, AiRecommendedPill } from './ReputationCard';
import { DriverSkillBadgesRow } from './DriverSkillBadgesRow';
import { TrustPassportChip } from './DriverTrustPassportModal';
import { OutstationClearedBadge } from './OutstationClearedBadge';
import { buildReputationInput, computeReputation } from '../utils/reputationEngine';
import { TransmissionType, VehicleType } from '../types';

interface DriverCardProps {
  driver: DriverSummary;
  /** Live estimate for the customer's TripRequirements. Falls back to the per-day rate when absent. */
  estimate?: TripEstimate;
  /** Overtime rate from the active rate card, shown in the overtime row label. */
  extraHourRate?: number;
  /** Opens the driver's profile. Also used as the select action when onSelect is not given. */
  onPress?: () => void;
  /** Selects this driver for booking. */
  onSelect?: () => void;
  /** Optional customer vehicle context for smart skill matching highlights. */
  carContext?: {
    carModel?: string | null;
    transmission?: TransmissionType | null;
    vehicleType?: VehicleType | string | null;
  };
}

export const getDisplayDailyRate = (driver: DriverSummary): number => {
  const adminFloors = getAdminMinRates(RateCardService.getCachedRateCard());
  return resolveDriverRateCard(driver, adminFloors).local;
};

export const DriverCard: React.FC<DriverCardProps> = ({
  driver,
  estimate,
  extraHourRate,
  onPress,
  onSelect,
  carContext,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [fareOpen, setFareOpen] = useState(false);

  const isVerified = driver.verificationStatus === 'verified';
  const dailyRate = getDisplayDailyRate(driver);
  const subLabel = estimate ? estimateSubLabel(estimate) : null;
  const priceValue = estimate ? estimate.total : dailyRate;
  const priceUnit = subLabel ? t(subLabel.key as any, subLabel.params) : t('perDay');
  const area = driver.baseLocation?.area || driver.serviceArea || '';

  const reasonChips: string[] = driver.recommendationReasonDescriptors?.length
    ? driver.recommendationReasonDescriptors.slice(0, 3).map(d => t(d.key as any, d.params))
    : (driver.recommendationReasons || []).slice(0, 3);

  const selectAction = onSelect ?? onPress;
  const reputationTier = computeReputation(buildReputationInput(driver)).tier;
  const aiReason = driver.isAiRecommended && driver.aiReasonKey
    ? t(driver.aiReasonKey as any, driver.aiReasonParams)
    : '';

  return (
    <AppCard variant="elevated" padding="md" style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.avatarWrap}>
          <View
            style={[
              styles.avatarRing,
              { borderColor: isVerified ? colors.success : colors.borderSubtle },
            ]}
          >
            <Avatar initials={driver.initials} name={driver.name} photoUrl={driver.photoUrl} size={52} />
          </View>
          {isVerified && (
            <View
              style={[
                styles.avatarBadge,
                { backgroundColor: colors.success, borderColor: colors.surfaceElevated },
              ]}
            >
              <BadgeCheck size={12} color={colors.textOnSuccess} strokeWidth={2.5} />
            </View>
          )}
        </View>

        <View style={styles.headerInfo}>
          <Text
            style={[styles.name, { color: colors.textPrimary }]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {driver.name}
          </Text>
          <View style={styles.pillRow}>
            {isVerified && (
              <View style={[styles.smallPill, { backgroundColor: colors.successSoft }]}>
                <ShieldCheck size={12} color={colors.successSoftText} />
                <Text style={[styles.smallPillText, { color: colors.successSoftText }]}>
                  {t('verified')}
                </Text>
              </View>
            )}
            <TierPill tier={reputationTier} />
            {driver.outstationCleared ? <OutstationClearedBadge /> : null}
            <View style={[styles.smallPill, { backgroundColor: colors.surfaceSunken }]}>
              <View style={[styles.availDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.smallPillText, { color: colors.textSecondary }]}>
                {t('availableStatus')}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.pricePill, { backgroundColor: colors.primarySoft }]}>
          <Text style={[styles.priceValue, theme.tabularNums, { color: colors.primarySoftText }]}>
            {formatCurrency(priceValue)}
          </Text>
          <Text style={[styles.priceUnit, { color: colors.primarySoftText }]}>
            {priceUnit}
          </Text>
        </View>
      </View>

      {/* AI recommendation (max 2 per list) */}
      {driver.isAiRecommended ? (
        <View style={styles.aiRow}>
          <AiRecommendedPill />
          {aiReason ? (
            <Text style={[styles.aiReason, { color: colors.textSecondary }]}>
              {aiReason}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Match reasons */}
      {reasonChips.length > 0 && (
        <View style={styles.reasonsRow}>
          <View style={[styles.reasonChip, { backgroundColor: colors.primarySoft }]}>
            <Sparkles size={12} color={colors.primarySoftText} />
          </View>
          {reasonChips.map((reason, idx) => (
            <View
              key={`${driver.id}-reason-${idx}`}
              style={[styles.reasonChip, { backgroundColor: colors.primarySoft }]}
            >
              <Text
                style={[styles.reasonChipText, { color: colors.primarySoftText }]}
              >
                {reason}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Metric tiles */}
      <DriverSkillBadgesRow
        skillProfile={driver.skillProfile}
        endorsedBadges={driver.endorsedBadges}
        carContext={carContext}
        maxVisible={4}
      />
      <TrustPassportChip driverId={driver.id} driverName={driver.name} style={styles.passport} />
      <View style={styles.metricsRow}>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceSunken }]}>
          <MapPin size={16} color={colors.primary} />
          <Text style={[styles.metricValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {driver.distanceKm !== undefined
              ? t('drv4_kmValue', { km: driver.distanceKm })
              : t('drv4_notAvailableShort')}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
            {t('drv4_distance')}
          </Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceSunken }]}>
          <Star size={16} color={colors.starActive} fill={colors.starActive} />
          <Text style={[styles.metricValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {getRatingLabel(driver, t('ratingNewLabel'))}
            {(driver.reviewCount || 0) > 0 && (
              <Text style={[styles.metricSub, { color: colors.textSecondary }]}>
                {` (${driver.reviewCount})`}
              </Text>
            )}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
            {(driver.reviewCount || 0) > 0 ? t('rating') : t('noReviewsYet')}
          </Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: colors.surfaceSunken }]}>
          <Briefcase size={16} color={colors.primary} />
          <Text style={[styles.metricValue, theme.tabularNums, { color: colors.textPrimary }]}>
            {t('drv4_yearsValue', { years: driver.experienceYears || 0 })}
          </Text>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
            {t('drv4_experience')}
          </Text>
        </View>
      </View>

      {area ? (
        <View style={styles.areaRow}>
          <MapPin size={12} color={colors.textSecondary} />
          <Text style={[styles.areaText, { color: colors.textSecondary }]}>
            {driver.distanceKm !== undefined
              ? `${t('approxStraightLineDist', { km: driver.distanceKm })} · ${area}`
              : area}
          </Text>
        </View>
      ) : null}

      {/* Fare accordion */}
      <Pressable
        onPress={() => setFareOpen(o => !o)}
        hitSlop={theme.hitSlop}
        accessibilityRole="button"
        accessibilityState={{ expanded: fareOpen }}
        style={[styles.accordionHeader, { borderTopColor: colors.borderSubtle }]}
      >
        <Text style={[styles.accordionTitle, { color: colors.textPrimary }]}>
          {t('fareBreakdownTitle')}
        </Text>
        {fareOpen ? (
          <ChevronUp size={18} color={colors.textSecondary} />
        ) : (
          <ChevronDown size={18} color={colors.textSecondary} />
        )}
      </Pressable>
      {fareOpen && (
        <View style={styles.accordionBody}>
          {estimate ? (
            <FareBreakdownRows
              t={t}
              colors={colors}
              baseDriverWage={estimate.breakdown.baseDriverWage}
              vehicleType={estimate.vehicleType}
              vehicleMultiplier={estimate.breakdown.vehicleMultiplier}
              overtimeHours={estimate.breakdown.overtimeHours}
              overtimeAmount={estimate.breakdown.overtimeAmount}
              extraHourRate={extraHourRate}
              returnTransitAmount={estimate.breakdown.returnTransitAmount}
              distanceSurchargeAmount={estimate.breakdown.distanceSurchargeAmount}
              foodArrangement={estimate.foodArrangement}
              foodAllowanceAmount={estimate.breakdown.foodAllowanceAmount}
              totalAmount={estimate.total}
              totalLabel={priceUnit}
              compact
            />
          ) : (
            <FareBreakdownRows t={t} colors={colors} baseDriverWage={dailyRate} compact />
          )}
          <Text style={[styles.fareNote, { color: colors.textSecondary }]}>
            {t('drv4_fareEstimateNote')}
          </Text>
        </View>
      )}

      {/* Actions */}
      {(onPress || selectAction) && (
        <View style={styles.actionsRow}>
          {onPress && (
            <PrimaryButton
              title={t('drv4_viewProfile')}
              onPress={onPress}
              variant="outline"
              size="sm"
              style={styles.actionBtn}
            />
          )}
          {selectAction && (
            <PrimaryButton
              title={t('drv4_selectDriver')}
              onPress={selectAction}
              variant="primary"
              size="sm"
              style={styles.actionBtn}
            />
          )}
        </View>
      )}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarRing: {
    borderWidth: 2,
    borderRadius: 999,
    padding: 2,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    ...theme.typography.subheading,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  smallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  smallPillText: {
    ...theme.typography.micro,
  },
  availDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pricePill: {
    flexShrink: 1,
    maxWidth: '42%',
    alignItems: 'flex-end',
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  priceValue: {
    ...theme.typography.subheading,
    fontWeight: '700',
  },
  priceUnit: {
    ...theme.typography.micro,
    textAlign: 'right',
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  aiReason: {
    ...theme.typography.small,
    flex: 1,
    minWidth: 0,
  },
  reasonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  reasonChipText: {
    ...theme.typography.micro,
  },
  passport: {
    marginTop: theme.spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  metricTile: {
    flex: 1,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    gap: 2,
  },
  metricValue: {
    ...theme.typography.label,
    marginTop: 2,
  },
  metricSub: {
    ...theme.typography.small,
  },
  metricLabel: {
    ...theme.typography.micro,
    fontWeight: '500',
  },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: theme.spacing.sm,
  },
  areaText: {
    ...theme.typography.small,
    flex: 1,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 32,
  },
  accordionTitle: {
    ...theme.typography.label,
  },
  accordionBody: {
    marginTop: theme.spacing.xs,
  },
  fareNote: {
    ...theme.typography.small,
    marginTop: theme.spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  actionBtn: {
    flexGrow: 1,
    flexBasis: 130,
  },
});
