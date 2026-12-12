import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Award, CheckCircle2, Lightbulb, Sparkles, Star } from 'lucide-react-native';
import { theme } from '../theme';
import type { ColorPalette } from '../theme';
import { AppCard } from './AppCard';
import { IconBadge } from './IconBadge';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { ReputationResult, ReputationTier, getTierLabelKey } from '../utils/reputationEngine';

export const tierColors = (colors: ColorPalette, tier: ReputationTier): { bg: string; fg: string } => {
  switch (tier) {
    case 'elite':
      return { bg: colors.accentSoft, fg: colors.accentSoftText };
    case 'pro':
      return { bg: colors.successSoft, fg: colors.successSoftText };
    case 'trusted':
      return { bg: colors.primarySoft, fg: colors.primarySoftText };
    case 'rising':
    default:
      return { bg: colors.neutralSoft, fg: colors.neutralSoftText };
  }
};

export const TierPill = ({ tier }: { tier: ReputationTier }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const c = tierColors(colors, tier);
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Award size={12} color={c.fg} />
      <Text style={[styles.pillText, { color: c.fg }]} numberOfLines={1}>
        {t(getTierLabelKey(tier))}
      </Text>
    </View>
  );
};

export const AiRecommendedPill = () => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <View style={[styles.pill, { backgroundColor: colors.accentSoft }]}>
      <Sparkles size={12} color={colors.accentSoftText} />
      <Text style={[styles.pillText, { color: colors.accentSoftText }]} numberOfLines={1}>
        {t('aiRecommended')}
      </Text>
    </View>
  );
};

export const ReputationCard = ({ reputation }: { reputation: ReputationResult }) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const goal = reputation.nextTierGoal;
  const goalText = t(goal.key, {
    ...(goal.params || {}),
    tier: goal.tierLabelKey ? t(goal.tierLabelKey) : '',
  });
  const progressPct = Math.round(reputation.progressToNextTier * 100);

  return (
    <AppCard variant="elevated" padding="md" style={styles.card}>
      <View style={styles.headerRow}>
        <IconBadge icon={Award} tone="accent" size="sm" />
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {t('reputationPerformanceTitle')}
        </Text>
        <TierPill tier={reputation.tier} />
      </View>

      <View style={styles.scoreRow}>
        <Text style={[styles.score, { color: colors.textPrimary }]}>{reputation.score}</Text>
        <Text style={[styles.scoreMax, { color: colors.textMuted }]}>/100</Text>
      </View>

      <View
        style={[styles.track, { backgroundColor: colors.surfaceSunken }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: progressPct }}
      >
        <View style={[styles.fill, { width: `${progressPct}%`, backgroundColor: colors.primary }]} />
      </View>
      {reputation.nextTierLabelKey ? (
        <Text style={[styles.progressLabel, { color: colors.textSecondary }]} numberOfLines={2}>
          {t('reputationProgressTo', { tier: t(reputation.nextTierLabelKey) })}
        </Text>
      ) : null}

      <View style={[styles.statsRow, { borderColor: colors.borderSubtle }]}>
        <View style={styles.stat}>
          <CheckCircle2 size={16} color={colors.success} />
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>{reputation.completedTrips}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={1}>
            {t('tripsCompleted')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Star size={16} color={colors.starActive} />
          <Text style={[styles.statValue, { color: colors.textPrimary }]}>
            {reputation.displayRating !== null ? reputation.displayRating.toFixed(1) : t('ratingNewLabel')}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={1}>
            {t('rating')}
          </Text>
        </View>
      </View>

      <View style={[styles.tipRow, { backgroundColor: colors.surfaceSunken }]}>
        <Lightbulb size={16} color={colors.accentSoftText} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>{goalText}</Text>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: { marginTop: theme.spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  title: { ...theme.typography.subheading, flex: 1, minWidth: 0 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 0,
  },
  pillText: { ...theme.typography.micro },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: theme.spacing.md },
  score: { ...theme.typography.display, ...theme.tabularNums },
  scoreMax: { ...theme.typography.bodyLg, ...theme.tabularNums, marginLeft: theme.spacing.xs, marginBottom: theme.spacing.xs },
  track: { height: 8, borderRadius: theme.radii.pill, overflow: 'hidden', marginTop: theme.spacing.sm },
  fill: { height: 8, borderRadius: theme.radii.pill },
  progressLabel: { ...theme.typography.small, marginTop: theme.spacing.xs },
  statsRow: {
    flexDirection: 'row',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.md,
  },
  stat: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  statValue: { ...theme.typography.label, ...theme.tabularNums },
  statLabel: { ...theme.typography.small, flex: 1, minWidth: 0 },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  tipText: { ...theme.typography.small, flex: 1, minWidth: 0 },
});
