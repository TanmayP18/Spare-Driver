import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';

import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';

export const DriverBookingDetails = ({ route, navigation }: any) => {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const db = getFirestore();
    const unsub = onSnapshot(doc(db, 'bookings', bookingId), async (docSnap) => {
      if (docSnap.exists()) {
        const b = docSnap.data() as Booking;
        if (b.customerId) {
          const { CustomerService } = await import('../../services/customerService');
          const cust = await CustomerService.getCustomerProfile(b.customerId);
          if (cust) {
            b.customerSummary = { id: cust.id, name: cust.name, reliabilityScore: cust.rating, phone: cust.phone };
          }
        }
        setBooking(b);
      }
    });
    return () => unsub();
  }, [bookingId]);

  const handleStateChange = async (status: Booking['status']) => {
    await BookingService.updateStatus(bookingId, status);
  };

  if (!booking) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.header}>
        <View style={styles.row}>
          <StatusBadge status={booking.status} />
          <Text style={styles.id}>ID: {booking.id}</Text>
        </View>
        <Text style={styles.name}>{booking.customerSummary?.name || booking.customerName || 'Customer'}</Text>
        <Text style={styles.detail}>{booking.date} at {booking.startTime}</Text>
        <Text style={styles.detail}>{booking.durationHours} hours</Text>
        <Text style={styles.detail}>Pickup: {booking.pickupLocation}</Text>
        <Text style={[styles.detail, { fontWeight: 'bold', color: theme.colors.primary, marginTop: 4 }]}>Agreed Rate: ₹{booking.estimatedRate}</Text>
        {(booking.status === 'accepted' || booking.status === 'in_progress' || booking.status === 'completed') && booking.customerSummary?.phone && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: '#E0F2FE', borderRadius: 8 }}>
            <Text style={{ color: '#0369A1', fontWeight: 'bold' }}>Customer Contact: {booking.customerSummary.phone}</Text>
          </View>
        )}
      </BaseCard>

      <BaseCard>
        <Text style={styles.sectionTitle}>Trip Lifecycle Controls</Text>
        
        {booking.status === 'accepted' && (
          <PrimaryButton title="Start Trip (In Progress)" onPress={() => handleStateChange('in_progress')} style={styles.actionBtn} />
        )}
        
        {booking.status === 'in_progress' && (
          <PrimaryButton title="Complete Trip" onPress={() => handleStateChange('completed')} style={styles.actionBtn} />
        )}

        {(booking.status === 'accepted' || booking.status === 'in_progress') && (
          <PrimaryButton title="Cancel Trip" onPress={() => handleStateChange('cancelled_by_driver')} style={styles.cancelBtn} textStyle={styles.cancelText} />
        )}

        {booking.status === 'completed' && <Text style={styles.infoText}>This trip is complete. Awaiting customer review.</Text>}
        {booking.status.includes('cancelled') && <Text style={styles.infoText}>This trip was cancelled.</Text>}
      </BaseCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  id: { fontSize: 10, color: theme.colors.textSecondary },
  name: { fontSize: 20, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: 8 },
  detail: { color: theme.colors.textSecondary, marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.md, color: theme.colors.textPrimary },
  actionBtn: { marginBottom: theme.spacing.md },
  cancelBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger },
  cancelText: { color: theme.colors.danger },
  infoText: { color: theme.colors.textSecondary, fontStyle: 'italic', textAlign: 'center', padding: theme.spacing.md }
});
