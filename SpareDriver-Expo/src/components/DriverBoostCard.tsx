import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Building2, CheckCircle2, Compass, LucideIcon, Sparkles, TrendingUp } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { theme } from '../theme';
import {
  AI_SPOTLIGHT_MIN_RATING,
  DriverBoostStatus,
  SpotlightGap,
  TRAVEL_POOL_MIN_COMPLETION_RATE,
} from '../utils/driverBoostUtils';
import { OutstationEligibility } from '../utils/outstationGateUtils';
import { outstationNeedsText, outstationProgressText } from '../utils/outstationProgressText';
import { formatCurrency } from '../utils/pricingUtils';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';

interface DriverBoostCardProps {
  status: DriverBoostStatus;
  outstation: OutstationEligibility;
  /** Admin's live minimum Outstation day rate. */
  minOutstationRate: number;
  style?: StyleProp<ViewStyle>;
}

const GAP_KEYS: Record<SpotlightGap, string> = {
  verification: 'bdGapVerification',
  rating: 'bdGapRating',
  unique_customers: 'bdGapCustomers',
  availability: 'bdGapAvailability',
  score: 'bdGapScore',
};

interface GoalProps {
  icon: LucideIcon;
  title: string;
  detail: string;
  done: boolean;
  fraction: number;
}

const Goal: React.FC<GoalProps> = ({ icon, title, detail, done, fraction }) => {
  const { colors } = useAppTheme();
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <View style={styles.goal}>
      <View style={styles.goalHead}>
        <IconBadge icon={icon} tone={done ? 'success' : 'neutral'} size="sm" />
        <Text style={[styles.goalTitle, { color: colors.textPrimary }]}>{title}</Text>
        {done ? <CheckCircle2 size={18} color={colors.success} /> : null}
      </View>
      {done ? null : (
        <View
          style={[styles.track, { backgroundColor: colors.surfaceSunken }]}
          accessibilityRole="progressbar"
          accessibilityLabel={title}
          accessibilityValue={{ min: 0, max: 100, now: percent }}
        >
          <View style={[styles.fill, { backgroundColor: colors.primary, width: `${percent}%` }]} />
        </View>
      )}
      <Text style={[styles.detail, { color: done ? colors.successSoftText : colors.textSecondary }]}>{detail}</Text>
    </View>
  );
};

/** Driver dashboard: 0% commission and live progress towards the three earning milestones. */
export const DriverBoostCard: React.FC<DriverBoostCardProps> = ({ status, outstation, minOutstationRate, style }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const rate = formatCurrency(minOutstationRate);
  const { aiSpotlight, travelAgencyPool: pool } = status;

  const outstationDetail = outstation.unlocked
    ? `${t('ogClearedBody', { rate })}${outstation.unlockedByFastTrack ? ` ${t('ogClearedFastTrack')}` : ''}`
    : `${outstationProgressText(outstation, t)}\n${t('ogStillNeeded', { rate, needs: outstationNeedsText(outstation, t) })} ${t('ogShortTripNote')}`;

  const spotlightDetail = aiSpotlight.eligible
    ? t('bdSpotlightReady')
    : t('bdStillNeeded', {
        needs: aiSpotlight.gapReasons
          .map((gap) => t(GAP_KEYS[gap], { rating: AI_SPOTLIGHT_MIN_RATING.toFixed(1) }))
          .join(', '),
      });

  const poolNeeds = [
    pool.verifiedMet ? null : t('bdGapVerification'),
    pool.outstationMet ? null : t('ogClearedBadge'),
    pool.reliabilityMet
      ? null
      : t('bdGapReliability', { rate: pool.completionRatePercent, required: TRAVEL_POOL_MIN_COMPLETION_RATE }),
  ].filter(Boolean);
  const poolDetail = pool.eligible
    ? t('bdPoolReady', { rate: pool.completionRatePercent })
    : t('bdStillNeeded', { needs: poolNeeds.join(', ') });

  return (
    <AppCard variant="elevated" padding="md" style={style} testID="driver-boost-card">
      <View style={styles.header}>
        <IconBadge icon={TrendingUp} tone="success" size="md" />
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('bdTitle')}</Text>
      </View>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{t('bdBody', { zero: formatCurrency(0) })}</Text>
      <View style={[styles.activity, { backgroundColor: colors.successSoft }]}>
        <Text style={[styles.activityText, { color: colors.successSoftText }]}>
          {t('bdRecentTrips', { count: status.recentTripsLast30Days })}
        </Text>
      </View>
      <Goal
        icon={Compass}
        title={t(outstation.unlocked ? 'ogClearedBadge' : 'ogCardTitle')}
        detail={outstationDetail}
        done={outstation.unlocked}
        fraction={status.outstation.progressFraction}
      />
      <Goal
        icon={Sparkles}
        title={t('bdSpotlightTitle')}
        detail={spotlightDetail}
        done={aiSpotlight.eligible}
        fraction={aiSpotlight.progressFraction}
      />
      <Goal
        icon={Building2}
        title={t('bdPoolTitle')}
        detail={poolDetail}
        done={pool.eligible}
        fraction={pool.progressFraction}
      />
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  title: { ...theme.typography.subheading, flex: 1 },
  body: { ...theme.typography.small, marginTop: theme.spacing.sm },
  activity: { borderRadius: theme.radii.md, padding: theme.spacing.sm, marginTop: theme.spacing.sm },
  activityText: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '600' },
  goal: { marginTop: theme.spacing.md },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  goalTitle: { ...theme.typography.label, flex: 1 },
  track: { height: 6, borderRadius: theme.radii.pill, overflow: 'hidden', marginTop: theme.spacing.sm },
  fill: { height: '100%', borderRadius: theme.radii.pill },
  detail: { ...theme.typography.small, ...theme.tabularNums, marginTop: theme.spacing.xs },
});
