import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { useLanguage } from '../../context/LanguageContext';
import { useAppTheme } from '../../context/ThemeContext';

export const ReputationXP = () => {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.levelText}>{t('reputationLevelHeader', { level: 4 })}</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('seniorDriverTitle')}</Text>
      </View>

      <BaseCard style={styles.card}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('reputationScoreLabel')}</Text>
        <Text style={[styles.score, { color: colors.primary }]}>98 / 100</Text>
        <View style={[styles.barBg, { backgroundColor: colors.border }]}><View style={[styles.barFill, { width: '98%' }]} /></View>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>{t('reputationStandingGood')}</Text>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('experiencePointsLabel')}</Text>
        <Text style={[styles.score, { color: colors.primary }]}>4,250 XP</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>{t('xpLevelTargetDesc', { xpNeeded: 750, nextLevel: 5 })}</Text>
      </BaseCard>

      <Text style={[styles.rulesTitle, { color: colors.textPrimary }]}>{t('howReputationWorks')}</Text>
      <BaseCard>
        <Text style={[styles.ruleItem, { color: colors.textSecondary }]}>{t('repRuleFiveStar')}</Text>
        <Text style={[styles.ruleItem, { color: colors.textSecondary }]}>{t('repRuleDriverCancel')}</Text>
        <Text style={[styles.ruleItem, { color: colors.textSecondary }]}>{t('repRuleNoShow')}</Text>
        <Text style={[styles.ruleItem, { color: colors.textSecondary }]}>{t('repRuleCustCancel')}</Text>
      </BaseCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  header: { alignItems: 'center', marginBottom: theme.spacing.xl, marginTop: theme.spacing.md },
  levelText: { color: '#D97706', fontSize: 16, fontWeight: 'bold' },
  title: { fontSize: 28, fontWeight: 'bold', color: theme.colors.textPrimary },
  card: { marginBottom: theme.spacing.lg },
  label: { color: theme.colors.textSecondary, fontWeight: '600', marginBottom: 4 },
  score: { fontSize: 32, fontWeight: 'bold', color: theme.colors.primary, marginBottom: 12 },
  barBg: { height: 8, backgroundColor: theme.colors.border, borderRadius: 4, marginBottom: 8 },
  barFill: { height: 8, backgroundColor: '#059669', borderRadius: 4 },
  desc: { color: theme.colors.textSecondary, fontSize: 12 },
  rulesTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm, marginTop: theme.spacing.md },
  ruleItem: { color: theme.colors.textSecondary, marginBottom: 8, fontSize: 14 }
});
