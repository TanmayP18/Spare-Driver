import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { getAuth } from '@react-native-firebase/auth';
import { CustomerService } from '../../services/customerService';

import { BookingService } from '../../services/bookingService';

export const CustomerHome = ({ navigation }: any) => {
  const [name, setName] = useState('Guest');
  const [myDrivers, setMyDrivers] = useState<any[]>([]);

  useEffect(() => {
    const fetchProfileAndDrivers = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        const profile = await CustomerService.getCustomerProfile(uid);
        if (profile) setName(profile.name);

        const drivers = await BookingService.getMyDrivers(uid);
        setMyDrivers(drivers);
      }
    };
    const unsub = navigation.addListener('focus', fetchProfileAndDrivers);
    fetchProfileAndDrivers();
    return unsub;
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.header}>
          <Logo size="small" style={{ justifyContent: 'flex-start', marginBottom: 8 }} />
          <Text style={styles.greeting}>Welcome, {name.split(' ')[0]} 👋</Text>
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Drivers</Text>
          {myDrivers.length === 0 ? (
            <BaseCard style={styles.emptyCard}>
              <Text style={styles.emptyText}>Drivers you book will appear here.</Text>
            </BaseCard>
          ) : (
            myDrivers.map((driver: any) => (
              <BaseCard key={driver.id} style={styles.driverCard}>
                <View style={styles.driverRow}>
                  <View>
                    <Text style={styles.driverName}>{driver.name}</Text>
                    <Text style={styles.driverStats}>{driver.rating?.toFixed(1) || '5.0'} ★ Used {driver.tripsWithMe} time{driver.tripsWithMe !== 1 ? 's' : ''}</Text>
                  </View>
                  <PrimaryButton 
                    title="Book Again" 
                    onPress={() => navigation.navigate('TripRequirements', { preselectedDriver: driver })} 
                    style={styles.bookBtn} 
                    textStyle={styles.bookBtnText} 
                  />
                </View>
              </BaseCard>
            ))
          )}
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
  },
  driverCard: { padding: theme.spacing.md },
  driverRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  driverName: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  driverStats: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 4 },
  bookBtn: { paddingVertical: 6, paddingHorizontal: 12 },
  bookBtnText: { fontSize: 12 }
});
