import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Compass, Lock } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import { formatCurrency } from '../utils/pricingUtils';
import { OutstationEligibility } from '../utils/outstationGateUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { OutstationClearedBadge } from './OutstationClearedBadge';

type TFn = (key: string, params?: Record<string, string | number>) => string;

/** Rounds down, so 4.29 never reads as the 4.3 that would have unlocked the driver. */
const floorRating = (rating: number): string => (Math.floor(rating * 10 + 1e-9) / 10).toFixed(1);

/** One line such as "3/5 local trips · 2/3 reviews · 4.6★". */
export const outstationProgressText = (e: OutstationEligibility, t: TFn): string =>
  [
    t('ogProgressTrips', { count: e.localTripsCount, required: e.localTripsRequired }),
    t('ogProgressReviews', { count: e.reviewCount, required: e.reviewsRequired }),
    e.rating > 0 ? `${floorRating(e.rating)}★` : t('ogNoRating'),
  ].join(' · ');

const outstandingNeeds = (e: OutstationEligibility, t: TFn): string => {
  const needs: string[] = [];
  if (e.remainingLocalTrips > 0) {
    needs.push(e.remainingLocalTrips === 1 ? t('ogNeedTrip') : t('ogNeedTrips', { count: e.remainingLocalTrips }));
  }
  if (e.remainingReviews > 0) {
    needs.push(e.remainingReviews === 1 ? t('ogNeedReview') : t('ogNeedReviews', { count: e.remainingReviews }));
  }
  if (!e.ratingMet) needs.push(t('ogNeedRating', { rating: e.ratingRequired }));
  return needs.join(', ');
};

interface OutstationUnlockCardProps {
  eligibility: OutstationEligibility;
  /** Admin's live minimum Outstation day rate. */
  minOutstationRate: number;
  style?: StyleProp<ViewStyle>;
}

/** Driver dashboard card: progress towards Outstation trips, or the cleared state. */
export const OutstationUnlockCard: React.FC<OutstationUnlockCardProps> = ({
  eligibility,
  minOutstationRate,
  style,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const rate = formatCurrency(minOutstationRate);

  if (eligibility.unlocked) {
    return (
      <AppCard variant="elevated" padding="md" style={style} testID="outstation-unlocked-card">
        <View style={styles.header}>
          <IconBadge icon={Compass} tone="success" size="md" />
          <View style={styles.flex}>
            <OutstationClearedBadge />
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              {t('ogClearedBody', { rate })}
              {eligibility.unlockedByFastTrack ? ` ${t('ogClearedFastTrack')}` : ''}
            </Text>
          </View>
        </View>
      </AppCard>
    );
  }

  const percent = Math.round(eligibility.progressFraction * 100);
  return (
    <AppCard variant="elevated" padding="md" style={style} testID="outstation-locked-card">
      <View style={styles.header}>
        <IconBadge icon={Lock} tone="warning" size="md" />
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('ogCardTitle')}</Text>
          <Text style={[styles.progressText, { color: colors.textPrimary }]}>
            {outstationProgressText(eligibility, t)}
          </Text>
        </View>
      </View>
      <View
        style={[styles.track, { backgroundColor: colors.surfaceSunken }]}
        accessibilityRole="progressbar"
        accessibilityLabel={t('ogCardTitle')}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
      >
        <View style={[styles.fill, { backgroundColor: colors.primary, width: `${percent}%` }]} />
      </View>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        {t('ogStillNeeded', { rate, needs: outstandingNeeds(eligibility, t) })} {t('ogShortTripNote')}
      </Text>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  flex: { flex: 1 },
  title: { ...theme.typography.subheading },
  progressText: { ...theme.typography.small, fontVariant: ['tabular-nums'], marginTop: theme.spacing.xxs },
  track: { height: 8, borderRadius: theme.radii.pill, overflow: 'hidden', marginTop: theme.spacing.md },
  fill: { height: '100%', borderRadius: theme.radii.pill },
  body: { ...theme.typography.small, marginTop: theme.spacing.sm },
});
