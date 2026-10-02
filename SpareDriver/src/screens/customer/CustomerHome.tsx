import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

export const CustomerHome = ({ navigation }: any) => {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <Text style={styles.greeting}>Welcome, Guest</Text>
          <Text style={styles.subtitle}>What do you need today?</Text>
        </View>

        <BaseCard style={styles.actionCard}>
          <Text style={styles.cardTitle}>Book a Spare Driver</Text>
          <Text style={styles.cardDescription}>
            Hire a verified professional to drive your car.
          </Text>
          <PrimaryButton 
            title="Find a Driver" 
            onPress={() => navigation.navigate('TripRequirements')} 
          />
        </BaseCard>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Bookings</Text>
          <BaseCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>You have no upcoming bookings.</Text>
          </BaseCard>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },
  header: {
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
  },
  greeting: {
    fontSize: theme.typography.h1.fontSize as number,
    fontWeight: theme.typography.h1.fontWeight as any,
    color: theme.colors.textPrimary,
  },
  subtitle: {
    fontSize: theme.typography.body.fontSize as number,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  actionCard: {
    padding: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  cardTitle: {
    fontSize: theme.typography.h2.fontSize as number,
    fontWeight: theme.typography.h2.fontWeight as any,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  cardDescription: {
    fontSize: theme.typography.body.fontSize as number,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  section: {
    marginTop: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.typography.h2.fontSize as number,
    fontWeight: theme.typography.h2.fontWeight as any,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.body.fontSize as number,
  }
});
