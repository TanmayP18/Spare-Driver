import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Award, Trophy, ShieldCheck, Zap, CircleCheck, Lock, Star, TrendingDown, TriangleAlert, Info } from 'lucide-react-native';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

const TAB_BAR_CLEARANCE = 96;

// Static reputation values (unchanged from the original screen).
const LEVEL = 4;
const NEXT_LEVEL = 5;
const SCORE = 98;
const XP = 4250;
const XP_TARGET = 5000;
const XP_NEEDED = XP_TARGET - XP; // 750

export const ReputationXP = () => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const xpPct = Math.min(100, Math.round((XP / XP_TARGET) * 100));

  const milestones = [
    { key: 'first', label: t('d6b_milestoneFirstTrip'), unlocked: true },
    { key: 'ten', label: t('d6b_milestoneTenTrips'), unlocked: true },
    { key: 'top', label: t('d6b_milestoneTopRated'), unlocked: SCORE >= 95 },
    { key: 'lvl5', label: t('d6b_milestoneLevelFive'), unlocked: LEVEL >= NEXT_LEVEL },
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
      {/* LEVEL HERO */}
      <AppCard variant="elevated" padding="lg" style={styles.hero}>
        <View style={[styles.levelBadge, { backgroundColor: colors.warningSoft }]}>
          <Trophy size={36} color={colors.warningSoftText} />
        </View>
        <View style={[styles.levelPill, { backgroundColor: colors.primarySoft }]}>
          <Award size={14} color={colors.primarySoftText} />
          <Text style={[theme.typography.label, styles.levelPillText, { color: colors.primarySoftText }]}>
            {t('reputationLevelHeader', { level: LEVEL })}
          </Text>
        </View>
        <Text style={[theme.typography.title, styles.heroTitle, { color: colors.textPrimary }]}>
          {t('seniorDriverTitle')}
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
          {t('d6b_scoreOutOf', { score: SCORE })}
        </Text>
        <View style={[styles.track, { backgroundColor: colors.surfaceSunken }]}>
          <View style={[styles.fill, { width: `${SCORE}%`, backgroundColor: colors.success }]} />
        </View>
        <Text style={[theme.typography.small, { color: colors.textSecondary }]}>
          {t('reputationStandingGood')}
        </Text>
      </AppCard>

      {/* EXPERIENCE POINTS */}
      <AppCard variant="elevated" padding="lg" style={styles.card}>
        <View style={styles.cardHeader}>
          <IconBadge icon={Zap} tone="primary" size="sm" />
          <Text style={[theme.typography.subheading, styles.cardLabel, { color: colors.textSecondary }]}>
            {t('experiencePointsLabel')}
          </Text>
        </View>
        <Text style={[theme.typography.display, theme.tabularNums, styles.value, { color: colors.textPrimary }]}>
          {t('d6b_xpValue', { xp: XP.toLocaleString('en-US') })}
        </Text>
        <View style={[styles.track, { backgroundColor: colors.surfaceSunken }]}>
          <View style={[styles.fill, { width: `${xpPct}%`, backgroundColor: colors.primary }]} />
        </View>
        <Text style={[theme.typography.small, theme.tabularNums, { color: colors.textSecondary }]}>
          {t('xpLevelTargetDesc', { xpNeeded: XP_NEEDED, nextLevel: NEXT_LEVEL })}
        </Text>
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
  hero: { alignItems: 'center', marginBottom: theme.spacing.md },
  levelBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
  },
  levelPillText: { marginLeft: theme.spacing.xs },
  heroTitle: { marginTop: theme.spacing.sm, textAlign: 'center' },
  card: { marginBottom: theme.spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  cardLabel: { marginLeft: theme.spacing.sm },
  value: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.sm },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: theme.spacing.sm },
  fill: { height: 8, borderRadius: 4 },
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
