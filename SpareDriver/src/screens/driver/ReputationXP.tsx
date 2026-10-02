import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';

export const ReputationXP = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.levelText}>Level 4</Text>
        <Text style={styles.title}>Senior Driver</Text>
      </View>

      <BaseCard style={styles.card}>
        <Text style={styles.label}>Reputation Score</Text>
        <Text style={styles.score}>98 / 100</Text>
        <View style={styles.barBg}><View style={[styles.barFill, { width: '98%' }]} /></View>
        <Text style={styles.desc}>Excellent standing. You are receiving priority requests.</Text>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.label}>Experience Points (XP)</Text>
        <Text style={styles.score}>4,250 XP</Text>
        <Text style={styles.desc}>750 XP to Level 5. Complete trips without cancellations to earn more XP.</Text>
      </BaseCard>

      <Text style={styles.rulesTitle}>How Reputation Works</Text>
      <BaseCard>
        <Text style={styles.ruleItem}>• +5 points for 5-star reviews</Text>
        <Text style={styles.ruleItem}>• -10 points for driver cancellations</Text>
        <Text style={styles.ruleItem}>• -20 points for no-shows</Text>
        <Text style={styles.ruleItem}>• No penalty for customer cancellations</Text>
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
