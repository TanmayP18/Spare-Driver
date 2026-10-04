import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';

export const RequestDetails = ({ route, navigation }: any) => {
  const { requestId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const db = getFirestore();
    const unsub = onSnapshot(doc(db, 'bookings', requestId), async (docSnap) => {
      if (docSnap.exists()) {
        const b = docSnap.data() as Booking;
        if (b.customerId) {
          const { CustomerService } = await import('../../services/customerService');
          const cust = await CustomerService.getCustomerProfile(b.customerId);
          if (cust) {
            b.customerSummary = { id: cust.id, name: cust.name, reliabilityScore: cust.rating };
          }
        }
        setBooking(b);
      }
    });
    return () => unsub();
  }, [requestId]);

  const handleAction = async (status: 'accepted' | 'rejected') => {
    try {
      await BookingService.updateStatus(requestId, status);
      Alert.alert("Success", `Booking request ${status}.`, [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update booking status.");
    }
  };

  if (!booking) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Customer Details</Text>
        <Text style={styles.name}>{booking.customerName || 'Customer'}</Text>
        <Text style={styles.reliab}>Platform Reliability: {booking.customerReliability}</Text>
      </BaseCard>

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Trip Details</Text>
        <View style={styles.row}><Text style={styles.label}>Date:</Text><Text style={styles.value}>{booking.date}</Text></View>
        <View style={styles.row}><Text style={styles.label}>Time:</Text><Text style={styles.value}>{booking.startTime}</Text></View>
        <View style={styles.row}><Text style={styles.label}>Duration:</Text><Text style={styles.value}>{booking.durationHours} Hours</Text></View>
        <View style={styles.row}><Text style={styles.label}>Pickup:</Text><Text style={styles.value}>{booking.pickupLocation}</Text></View>
        <View style={styles.row}><Text style={styles.label}>Est. Payout:</Text><Text style={styles.rateValue}>₹{booking.estimatedRate}</Text></View>
      </BaseCard>

      <View style={styles.actionRow}>
        <PrimaryButton 
          title="Reject" 
          onPress={() => handleAction('rejected')} 
          style={styles.rejectBtn} 
          textStyle={styles.rejectText} 
        />
        <PrimaryButton 
          title="Accept Trip" 
          onPress={() => handleAction('accepted')} 
          style={styles.acceptBtn} 
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
  name: { fontSize: 18, color: theme.colors.textPrimary },
  reliab: { color: '#059669', fontSize: 12, marginTop: 4, fontWeight: '500' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  label: { color: theme.colors.textSecondary },
  value: { color: theme.colors.textPrimary, fontWeight: '500' },
  rateValue: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 16 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.lg },
  rejectBtn: { flex: 1, marginRight: 8, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.danger },
  rejectText: { color: theme.colors.danger },
  acceptBtn: { flex: 2, marginLeft: 8 }
});
