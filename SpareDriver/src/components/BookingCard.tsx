import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import { Booking } from '../types';
import { StatusBadge } from './StatusBadge';
import { BaseCard } from './BaseCard';

export const BookingCard = ({ booking, onPress }: { booking: Booking, onPress: () => void }) => {
  const driver = booking.driverSummary;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <BaseCard style={styles.container}>
        <View style={styles.header}>
          <StatusBadge status={booking.status} />
          {booking.isReplacement && <Text style={styles.replacementTag}>Replacement</Text>}
        </View>
        <Text style={styles.driverName}>{driver?.name || 'Driver pending...'}</Text>
        <Text style={styles.details}>{booking.date} at {booking.startTime}</Text>
        <Text style={styles.details}>{booking.durationHours} hrs • Pickup: {booking.pickupLocation}</Text>
        <Text style={styles.rate}>Est. ₹{booking.estimatedRate}</Text>
      </BaseCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  replacementTag: { color: '#D97706', fontSize: 10, fontWeight: 'bold', backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  driverName: { fontSize: theme.typography.h2.fontSize as number, fontWeight: 'bold', color: theme.colors.textPrimary },
  details: { color: theme.colors.textSecondary, marginTop: 4, fontSize: 12 },
  rate: { marginTop: 8, fontWeight: 'bold', color: theme.colors.primary }
});
