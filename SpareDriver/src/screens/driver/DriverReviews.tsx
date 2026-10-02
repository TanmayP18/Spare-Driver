import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';

export const DriverReviews = () => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.aiCard}>
        <Text style={styles.aiTitle}>AI Review Summary (Mock)</Text>
        <Text style={styles.aiBody}>
          "Customers frequently praise this driver for punctuality and professional behavior on long outstation trips. Highly reliable."
        </Text>
      </BaseCard>

      <Text style={styles.sectionTitle}>Recent Reviews</Text>
      
      <BaseCard style={styles.reviewCard}>
        <View style={styles.row}>
          <Text style={styles.name}>Anil Sharma</Text>
          <Text style={styles.rating}>★★★★★</Text>
        </View>
        <Text style={styles.date}>12 Oct 2026</Text>
        <Text style={styles.text}>Great driver! Very smooth ride to Pune.</Text>
      </BaseCard>

      <BaseCard style={styles.reviewCard}>
        <View style={styles.row}>
          <Text style={styles.name}>Priya Desai</Text>
          <Text style={styles.rating}>★★★★☆</Text>
        </View>
        <Text style={styles.date}>05 Oct 2026</Text>
        <Text style={styles.text}>Arrived on time. The car AC was a bit weak but the driving was very safe.</Text>
      </BaseCard>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  aiCard: { backgroundColor: '#EFF6FF', borderColor: theme.colors.primary, borderWidth: 1, marginBottom: theme.spacing.lg },
  aiTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.primary, marginBottom: 8 },
  aiBody: { color: theme.colors.textSecondary, fontStyle: 'italic', lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.md },
  reviewCard: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontWeight: 'bold', fontSize: 16, color: theme.colors.textPrimary },
  rating: { color: theme.colors.secondary, fontSize: 16 },
  date: { fontSize: 10, color: theme.colors.textSecondary, marginTop: 2, marginBottom: 8 },
  text: { color: theme.colors.textSecondary }
});
