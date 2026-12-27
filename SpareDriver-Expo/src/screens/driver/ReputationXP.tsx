import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuth } from '@react-native-firebase/auth';
import {
  Award,
  Trophy,
  ShieldCheck,
  TrendingUp,
  CircleCheck,
  Lock,
  Star,
  TrendingDown,
  TriangleAlert,
  Info,
  Lightbulb,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { TierPill, tierColors } from '../../components/ReputationCard';
import { LoadState } from '../../components/SettingsPage';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
import { DriverSummary } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';
import { REPUTATION_WEIGHTS, buildReputationInput, computeReputation } from '../../utils/reputationEngine';

const TAB_BAR_CLEARANCE = 96;

export const ReputationXP = ({ navigation }: any) => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [metrics, setMetrics] = useState({
    totalTrips: 0,
    completedTrips: 0,
    activeTrips: 0,
    completionRate: 100,
    cancelledByDriver: 0,
    recentCompletedLast30Days: 0,
  });

  // Same live sources as DriverHome / DriverProfile, so the numbers always match.
  const load = useCallback(async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return;
    setFailed(false);
    try {
      const [activeProfile, liveMetrics] = await Promise.all([
        DriverService.getDriverById(uid),
        BookingService.getDriverLiveMetrics(uid),
      ]);
      if (activeProfile) setProfile(activeProfile);
      else setFailed(true);
      if (liveMetrics) setMetrics(liveMetrics);
    } catch (e) {
      console.warn('Reputation not loaded:', e);
      setFailed(true);
    }
  }, []);

  useEffect(() => navigation.addListener('focus', load), [navigation, load]);

  if (!profile) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        {failed ? (
          <LoadState failed onRetry={load} />
        ) : (
          <>
            <ActivityIndicator color={colors.primary} />
            <Text style={[theme.typography.small, styles.loadingText, { color: colors.textSecondary }]}>
              {t('loading')}
            </Text>
          </>
        )}
      </View>
    );
  }

  const rep = computeReputation(buildReputationInput(profile, metrics));
  const tierTone = tierColors(colors, rep.tier);
  const progressPct = Math.round(rep.progressToNextTier * 100);
  const goal = rep.nextTierGoal;
  const goalText = t(goal.key as any, {
    ...(goal.params || {}),
    tier: goal.tierLabelKey ? t(goal.tierLabelKey as any) : '',
  });

  const standingKey =
    rep.tier === 'elite'
      ? 'reputationStandingGood'
      : rep.tier === 'rising'
        ? 'reputationStandingBuilding'
        : 'reputationStandingSolid';
  const scoreColor = rep.tier === 'rising' ? colors.warning : colors.success;

  const breakdown = [
    { key: 'trips', label: t('repBreakdownTrips'), pts: rep.breakdown.trips, max: REPUTATION_WEIGHTS.trips },
    { key: 'rating', label: t('repBreakdownRating'), pts: rep.breakdown.rating, max: REPUTATION_WEIGHTS.rating },
    { key: 'recent', label: t('repBreakdownRecent'), pts: rep.breakdown.recent, max: REPUTATION_WEIGHTS.recent },
    {
      key: 'reliability',
      label: t('repBreakdownReliability'),
      pts: rep.breakdown.reliability,
      max: REPUTATION_WEIGHTS.reliability,
    },
    { key: 'verified', label: t('repBreakdownVerified'), pts: rep.breakdown.verified, max: REPUTATION_WEIGHTS.verified },
  ];

  const milestones = [
    { key: 'first', label: t('d6b_milestoneFirstTrip'), unlocked: rep.completedTrips >= 1 },
    { key: 'ten', label: t('d6b_milestoneTenTrips'), unlocked: rep.completedTrips >= 10 },
    {
      key: 'top',
      label: t('d6b_milestoneTopRated'),
      unlocked: rep.displayRating !== null && rep.displayRating >= 4.5 && rep.reviewCount >= 5,
    },
    { key: 'elite', label: t('repMilestoneElite'), unlocked: rep.tier === 'elite' },
  ];

  const rules = [
    { key: 'five', icon: Star, tone: 'success' as const, text: t('repRuleFiveStar') },
    { key: 'cancel', icon: TrendingDown, tone: 'danger' as const, text: t('repRuleDriverCancel') },
    { key: 'noshow', icon: TriangleAlert, tone: 'warning' as const, text: t('repRuleNoShow') },
    { key: 'cust', icon: Info, tone: 'info' as const, text: t('repRuleCustCancel') },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + TAB_BAR_CLEARANCE }]}
    >
      {/* TIER HERO */}
      <AppCard variant="elevated" padding="lg" style={styles.hero}>
        <View style={[styles.levelBadge, { backgroundColor: tierTone.bg }]}>
          <Trophy size={36} color={tierTone.fg} />
        </View>
        <View style={styles.tierPillWrap}>
          <TierPill tier={rep.tier} />
        </View>
        <Text style={[theme.typography.title, styles.heroTitle, { color: colors.textPrimary }]}>
          {t(rep.tierLabelKey as any)}
        </Text>
        <Text style={[theme.typography.small, styles.heroSub, { color: colors.textSecondary }]}>
          {t('reputationPerformanceTitle')}
        </Text>
      </AppCard>

      {/* REPUTATION SCORE */}
      <AppCard variant="elevated" padding="lg" style={styles.card}>
        <View style={styles.cardHeader}>
          <IconBadge icon={ShieldCheck} tone="success" size="sm" />
          <Text style={[theme.typography.subheading, styles.cardLabel, { color: colors.textSecondary }]}>
            {t('reputationScoreLabel')}
          </Text>
        </View>
        <Text style={[theme.typography.display, theme.tabularNums, styles.value, { color: colors.textPrimary }]}>
          {t('d6b_scoreOutOf', { score: rep.score })}
        </Text>
        <View
          style={[styles.track, { backgroundColor: colors.surfaceSunken }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: rep.score }}
        >
          <View style={[styles.fill, { width: `${rep.score}%`, backgroundColor: scoreColor }]} />
        </View>
        <Text style={[theme.typography.small, { color: colors.textSecondary }]}>{t(standingKey)}</Text>
      </AppCard>

      {/* PROGRESS TO NEXT TIER */}
      <AppCard variant="elevated" padding="lg" style={styles.card}>
        <View style={styles.cardHeader}>
          <IconBadge icon={TrendingUp} tone="primary" size="sm" />
          <Text style={[theme.typography.subheading, styles.cardLabel, { color: colors.textSecondary }]}>
            {rep.nextTierLabelKey
              ? t('reputationProgressTo', { tier: t(rep.nextTierLabelKey as any) })
              : t(rep.tierLabelKey as any)}
          </Text>
        </View>
        <Text style={[theme.typography.display, theme.tabularNums, styles.value, { color: colors.textPrimary }]}>
          {`${progressPct}%`}
        </Text>
        <View
          style={[styles.track, { backgroundColor: colors.surfaceSunken }]}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: progressPct }}
        >
          <View style={[styles.fill, { width: `${progressPct}%`, backgroundColor: colors.primary }]} />
        </View>
        <View style={styles.goalRow}>
          <Lightbulb size={16} color={colors.textSecondary} />
          <Text style={[theme.typography.small, styles.goalText, { color: colors.textSecondary }]}>{goalText}</Text>
        </View>
      </AppCard>

      {/* SCORE BREAKDOWN */}
      <AppCard variant="outlined" padding="lg" style={styles.card}>
        <View style={styles.cardHeader}>
          <IconBadge icon={Award} tone="accent" size="sm" />
          <Text style={[theme.typography.subheading, styles.cardLabel, { color: colors.textSecondary }]}>
            {t('repBreakdownTitle')}
          </Text>
        </View>
        {breakdown.map(b => (
          <View key={b.key} style={styles.breakdownRow}>
            <View style={styles.breakdownHead}>
              <Text style={[theme.typography.bodyMd, styles.breakdownLabel, { color: colors.textPrimary }]}>
                {b.label}
              </Text>
              <Text style={[theme.typography.small, theme.tabularNums, { color: colors.textSecondary }]}>
                {`${b.pts}/${b.max}`}
              </Text>
            </View>
            <View style={[styles.miniTrack, { backgroundColor: colors.surfaceSunken }]}>
              <View
                style={[
                  styles.miniFill,
                  { width: `${Math.round((b.pts / b.max) * 100)}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
          </View>
        ))}
      </AppCard>

      {/* MILESTONES */}
      <Text style={[theme.typography.heading, styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('d6b_milestonesTitle')}
      </Text>
      <View style={styles.milestoneGrid}>
        {milestones.map(m => (
          <AppCard key={m.key} variant={m.unlocked ? 'tinted' : 'outlined'} padding="md" style={styles.milestone}>
            {m.unlocked ? (
              <CircleCheck size={24} color={colors.success} />
            ) : (
              <Lock size={24} color={colors.textMuted} />
            )}
            <Text
              style={[
                theme.typography.subheading,
                styles.milestoneLabel,
                { color: m.unlocked ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              {m.label}
            </Text>
            <Text
              style={[
                theme.typography.micro,
                { color: m.unlocked ? colors.successSoftText : colors.textSecondary },
              ]}
            >
              {m.unlocked ? t('d6b_unlocked') : t('d6b_locked')}
            </Text>
          </AppCard>
        ))}
      </View>

      {/* RULES */}
      <Text style={[theme.typography.heading, styles.sectionTitle, { color: colors.textPrimary }]}>
        {t('howReputationWorks')}
      </Text>
      <AppCard variant="outlined" padding="none">
        {rules.map((r, i) => (
          <View
            key={r.key}
            style={[
              styles.ruleRow,
              i < rules.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <IconBadge icon={r.icon} tone={r.tone} size="sm" />
            <Text style={[theme.typography.bodyMd, styles.ruleText, { color: colors.textSecondary }]}>{r.text}</Text>
          </View>
        ))}
      </AppCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: theme.spacing.sm },
  hero: { alignItems: 'center', marginBottom: theme.spacing.md },
  levelBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tierPillWrap: { marginTop: theme.spacing.md },
  heroTitle: { marginTop: theme.spacing.sm, textAlign: 'center' },
  heroSub: { marginTop: theme.spacing.xxs, textAlign: 'center' },
  card: { marginBottom: theme.spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  cardLabel: { marginLeft: theme.spacing.sm, flex: 1 },
  value: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: theme.spacing.sm },
  fill: { height: 8, borderRadius: 4 },
  goalRow: { flexDirection: 'row', alignItems: 'flex-start' },
  goalText: { flex: 1, marginLeft: theme.spacing.xs },
  breakdownRow: { marginTop: theme.spacing.md },
  breakdownHead: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.xs },
  breakdownLabel: { flex: 1, marginRight: theme.spacing.sm },
  miniTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  miniFill: { height: 6, borderRadius: 3 },
  sectionTitle: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },
  milestoneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  milestone: { width: '48.5%', marginBottom: theme.spacing.sm },
  milestoneLabel: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.xxs },
  ruleRow: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md },
  ruleText: { flex: 1, marginLeft: theme.spacing.sm },
});
