import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';

import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';

export const BookingDetails = ({ route, navigation }: any) => {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const db = getFirestore();
    const unsub = onSnapshot(doc(db, 'bookings', bookingId), async (docSnap) => {
      if (docSnap.exists()) {
        const b = docSnap.data() as Booking;
        if (b.driverId) {
          const { DriverService } = await import('../../services/driverService');
          const driver = await DriverService.getDriverById(b.driverId);
          if (driver) {
            b.driverSummary = { ...driver, phone: driver.phone };
          }
        }
        setBooking(b);
      }
    });
    return () => unsub();
  }, [bookingId]);

  const handleCustomerCancel = () => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking?",
      [
        { text: "No", style: "cancel" },
        { 
          text: "Yes, Cancel", 
          style: "destructive",
          onPress: async () => {
            await BookingService.updateStatus(bookingId, 'cancelled_by_customer');
          }
        }
      ]
    );
  };

  const handleWriteReview = () => {
    navigation.navigate('WriteReview', { booking });
  };

  const handleReport = () => {
    navigation.navigate('ReportUser', { reportedUserId: booking?.driverId });
  };

  if (!booking) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <BaseCard style={styles.headerCard}>
        <View style={styles.statusRow}>
          <StatusBadge status={booking.status} />
          <Text style={styles.idText}>ID: {booking.id}</Text>
        </View>
        <Text style={styles.driverName}>{booking.driverSummary?.name || 'Pending'}</Text>
        <Text style={styles.detailText}>{booking.date} at {booking.startTime} ({booking.durationHours} hrs)</Text>
        <Text style={styles.detailText}>Pickup: {booking.pickupLocation}</Text>
        {(booking.status === 'accepted' || booking.status === 'in_progress' || booking.status === 'completed') && booking.driverSummary?.phone && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: '#E0F2FE', borderRadius: 8 }}>
            <Text style={{ color: '#0369A1', fontWeight: 'bold' }}>Driver Contact: {booking.driverSummary.phone}</Text>
          </View>
        )}
      </BaseCard>

      {booking.status === 'completed' && (
        <PrimaryButton title="Write a Review" onPress={handleWriteReview} style={{ marginBottom: theme.spacing.md }} />
      )}

      {booking.status === 'requested' || booking.status === 'accepted' ? (
        <PrimaryButton 
          title="Cancel Booking" 
          onPress={() => handleCustomerCancel()} 
          style={{ marginBottom: theme.spacing.md, backgroundColor: theme.colors.danger }} 
        />
      ) : null}

      {booking.status === 'cancelled_by_driver' && (
        <PrimaryButton 
          title="Find Replacement Driver" 
          onPress={() => navigation.navigate('ReplacementDriverDiscovery', { originalBooking: booking })} 
          style={{ marginBottom: theme.spacing.md }} 
        />
      )}

      <PrimaryButton title="Report Driver" onPress={handleReport} style={styles.reportBtn} textStyle={styles.reportBtnText} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { marginBottom: theme.spacing.md },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  idText: { color: theme.colors.textSecondary, fontSize: 10 },
  driverName: { fontSize: 20, fontWeight: 'bold', color: theme.colors.textPrimary, marginBottom: 8 },
  detailText: { color: theme.colors.textSecondary, marginBottom: 4 },
  reportBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger, marginTop: theme.spacing.xxl },
  reportBtnText: { color: theme.colors.danger }
});
