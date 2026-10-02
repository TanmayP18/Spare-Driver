import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';

export const ReplacementDriverDiscovery = ({ route, navigation }: any) => {
  const { originalBooking } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDrivers = async () => {
      // Mocking discovery fetch based on original constraints
      const results = await DriverService.getAvailableDrivers(originalBooking.date, originalBooking.startTime);
      // Remove the driver who cancelled
      const filtered = results.filter(d => d.id !== originalBooking.driverId);
      setDrivers(filtered);
      setLoading(false);
    };
    loadDrivers();
  }, [originalBooking]);

  const attemptCount = (originalBooking.replacementAttemptCount || 0) + 1;

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>Replacement for cancelled booking (Attempt {attemptCount} of 2)</Text>
      </View>
      <FlatList
        data={drivers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <DriverCard 
            driver={item} 
            onPress={() => navigation.navigate('BookingReview', { 
              driver: item, 
              searchParams: {
                date: originalBooking.date,
                time: originalBooking.startTime,
                duration: originalBooking.durationHours.toString(),
                location: originalBooking.pickupLocation,
                isReplacement: true,
                originalBookingId: originalBooking.id,
                replacementAttemptCount: attemptCount
              } 
            })}
          />
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  banner: { backgroundColor: '#FEF3C7', padding: theme.spacing.md, alignItems: 'center' },
  bannerText: { color: '#D97706', fontWeight: 'bold' },
  list: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});
