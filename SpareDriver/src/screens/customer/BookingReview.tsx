import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';

import { getAuth } from '@react-native-firebase/auth';

export const BookingReview = ({ route, navigation }: any) => {
  const { driver, searchParams } = route.params;
  const [submitting, setSubmitting] = useState(false);

  const estimatedCost = parseInt(searchParams.duration) * driver.indicativeRate;

  const handleRequest = async () => {
    setSubmitting(true);
    const uid = getAuth().currentUser?.uid || 'unknown';
    const newBooking = await BookingService.createBookingRequest({
      customerId: uid,
      driverId: driver.id,
      date: searchParams.date,
      startTime: searchParams.time,
      durationHours: parseInt(searchParams.duration),
      pickupLocation: searchParams.location,
      serviceType: 'driver_only',
      estimatedRate: estimatedCost,
    });
    setSubmitting(false);
    navigation.navigate('BookingRequestSent', { booking: newBooking });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Review Booking</Text>
      
      <BaseCard>
        <Text style={styles.label}>Selected Driver</Text>
        <Text style={styles.value}>{driver.name} (★ {driver.avgRating})</Text>
        <Text style={styles.rateInfo}>Base Rate: ₹{driver.indicativeRate}/hr</Text>
      </BaseCard>

      <BaseCard>
        <Text style={styles.label}>Trip Details</Text>
        <View style={styles.row}><Text style={styles.rowLabel}>Date:</Text><Text style={styles.rowValue}>{searchParams.date}</Text></View>
        <View style={styles.row}><Text style={styles.rowLabel}>Time:</Text><Text style={styles.rowValue}>{searchParams.time}</Text></View>
        <View style={styles.row}><Text style={styles.rowLabel}>Duration:</Text><Text style={styles.rowValue}>{searchParams.duration} hours</Text></View>
        <View style={styles.row}><Text style={styles.rowLabel}>Pickup:</Text><Text style={styles.rowValue}>{searchParams.location}</Text></View>
      </BaseCard>

      <BaseCard style={styles.estimateCard}>
        <Text style={styles.label}>Estimated Cost</Text>
        <Text style={styles.estimateTotal}>₹{estimatedCost}</Text>
        <Text style={styles.disclaimer}>Payment is settled directly with the driver (V1 Rule).</Text>
      </BaseCard>

      <PrimaryButton 
        title={submitting ? "Sending..." : "Send Request"} 
        onPress={handleRequest} 
        disabled={submitting}
        style={styles.button}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  title: { fontSize: theme.typography.h1.fontSize, fontWeight: '700', marginBottom: theme.spacing.lg },
  label: { fontSize: 12, color: theme.colors.textSecondary, marginBottom: 4 },
  value: { fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary },
  rateInfo: { fontSize: 12, color: theme.colors.secondary, marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  rowLabel: { color: theme.colors.textSecondary },
  rowValue: { fontWeight: '500', color: theme.colors.textPrimary },
  estimateCard: { backgroundColor: '#EFF6FF', borderColor: theme.colors.primary, borderWidth: 1 },
  estimateTotal: { fontSize: 24, fontWeight: 'bold', color: theme.colors.primary, marginVertical: 8 },
  disclaimer: { fontSize: 10, color: theme.colors.textSecondary },
  button: { marginTop: theme.spacing.xl }
});
