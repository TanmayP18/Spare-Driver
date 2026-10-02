import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';

export const BookingDetails = ({ route, navigation }: any) => {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);

  const fetchBooking = async () => {
    const data = await BookingService.getBookingById(bookingId);
    if (data) setBooking(data);
  };

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const handleMockTransition = async (newStatus: Booking['status']) => {
    await BookingService.updateStatus(bookingId, newStatus);
    fetchBooking();
    if (newStatus === 'cancelled_by_driver') {
      Alert.alert(
        "Driver Cancelled",
        "The driver cancelled this booking. Would you like to find a replacement?",
        [
          { text: "No", style: "cancel" },
          { text: "Find Replacement", onPress: () => navigation.navigate('ReplacementDriverDiscovery', { originalBooking: booking }) }
        ]
      );
    }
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
      </BaseCard>

      {booking.status === 'completed' && (
        <PrimaryButton title="Write a Review" onPress={handleWriteReview} style={{ marginBottom: theme.spacing.md }} />
      )}

      {/* DEV DEMO SECTION - STRICTLY FOR MONDAY PRESENTATION MOCKING */}
      <BaseCard style={styles.demoSection}>
        <Text style={styles.demoTitle}>Mock Lifecycle Actions (Demo Only)</Text>
        <View style={styles.demoRow}>
          <PrimaryButton title="Accept" onPress={() => handleMockTransition('accepted')} style={styles.demoBtn} textStyle={styles.demoBtnText} />
          <PrimaryButton title="In Progress" onPress={() => handleMockTransition('in_progress')} style={styles.demoBtn} textStyle={styles.demoBtnText} />
          <PrimaryButton title="Complete" onPress={() => handleMockTransition('completed')} style={styles.demoBtn} textStyle={styles.demoBtnText} />
        </View>
        <View style={styles.demoRow}>
          <PrimaryButton title="Driver Cancels" onPress={() => handleMockTransition('cancelled_by_driver')} style={[styles.demoBtn, {backgroundColor: theme.colors.danger}]} textStyle={styles.demoBtnText} />
          <PrimaryButton title="Cust Cancels" onPress={() => handleMockTransition('cancelled_by_customer')} style={[styles.demoBtn, {backgroundColor: theme.colors.danger}]} textStyle={styles.demoBtnText} />
        </View>
      </BaseCard>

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
  demoSection: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB', borderWidth: 1, marginTop: theme.spacing.xl },
  demoTitle: { fontSize: 12, fontWeight: 'bold', color: theme.colors.textSecondary, marginBottom: theme.spacing.sm },
  demoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  demoBtn: { flex: 1, marginHorizontal: 4, paddingVertical: 8 },
  demoBtnText: { fontSize: 10 },
  reportBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colors.danger, marginTop: theme.spacing.xxl },
  reportBtnText: { color: theme.colors.danger }
});
