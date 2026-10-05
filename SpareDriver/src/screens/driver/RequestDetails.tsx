import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';

import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';

export const RequestDetails = ({ route, navigation }: any) => {
  // Use requestId but fallback to bookingId just in case
  const bookingId = route.params?.requestId || route.params?.bookingId;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!bookingId) {
      setError("Booking request could not be found.");
      setLoading(false);
      return;
    }

    const db = getFirestore();
    const unsub = onSnapshot(
      doc(db, 'bookings', bookingId), 
      async (docSnap) => {
        if (!docSnap.exists()) {
          setError("Booking request could not be found.");
          setLoading(false);
          return;
        }

        try {
          const b = docSnap.data() as Booking;
          // Ensure ID is populated even if missing in data
          b.id = docSnap.id; 

          if (b.customerId) {
            const cust = await CustomerService.getCustomerProfile(b.customerId);
            if (cust) {
              b.customerSummary = { id: cust.id, name: cust.name, reliabilityScore: cust.rating };
            }
          }
          setBooking(b);
          setError(null);
        } catch (err) {
          console.error("Error hydrating booking:", err);
          setError("Unable to load booking request. Please try again.");
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.error("Firestore listen error:", err);
        setError("Unable to load booking request. Please try again.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, [bookingId]);

  const handleAction = async (status: 'accepted' | 'rejected') => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      if (!booking || booking.status !== 'requested') {
        throw new Error("Booking is no longer requested.");
      }
      await BookingService.updateStatus(bookingId, status);
      Alert.alert("Success", `Booking request ${status}.`, [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update booking status.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
        <Text style={{marginTop: 12, color: theme.colors.textSecondary}}>Loading request...</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || "Booking request could not be found."}</Text>
        <PrimaryButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const isRequested = booking.status === 'requested';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {!isRequested && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>This booking is already {booking.status}.</Text>
        </View>
      )}

      <BaseCard style={styles.card}>
        <Text style={styles.sectionTitle}>Customer Details</Text>
        <Text style={styles.name}>{booking.customerSummary?.name || booking.customerName || 'Customer'}</Text>
        <Text style={styles.reliab}>Platform Reliability: {booking.customerSummary?.reliabilityScore || booking.customerReliability}</Text>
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
          style={[styles.rejectBtn, !isRequested && { opacity: 0.5 }]} 
          textStyle={styles.rejectText} 
          disabled={!isRequested || actionLoading}
        />
        <PrimaryButton 
          title={actionLoading ? "Processing..." : "Accept Trip"} 
          onPress={() => handleAction('accepted')} 
          style={[styles.acceptBtn, !isRequested && { opacity: 0.5 }]} 
          disabled={!isRequested || actionLoading}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  errorText: { color: theme.colors.danger, fontSize: 16, textAlign: 'center' },
  content: { padding: theme.spacing.md },
  warningBox: { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 8, marginBottom: 16, borderColor: '#D97706', borderWidth: 1 },
  warningText: { color: '#D97706', fontWeight: 'bold', textAlign: 'center' },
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
