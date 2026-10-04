import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { getAuth } from '@react-native-firebase/auth';

export const DriverBookingHistory = ({ navigation }: any) => {
  const [history, setHistory] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', async () => {
      setLoading(true);
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const bookings = await BookingService.getDriverBookings(uid);
        // history only includes completed/cancelled or even active ones that are past
        // Actually, just show all bookings except requested
        const filtered = bookings.filter(b => b.status !== 'requested');
        setHistory(filtered);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} size="large"/></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Booking History</Text>
      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('DriverBookingDetails', { bookingId: item.id })} activeOpacity={0.8}>
            <BaseCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.custName}>{item.customerSummary?.name || 'Customer'}</Text>
                <Text style={styles.rate}>₹{item.estimatedRate}</Text>
              </View>
              <Text style={styles.status}>Status: {item.status.toUpperCase().replace('_', ' ')}</Text>
              <Text style={styles.details}>{item.date} at {item.startTime} ({item.durationHours}h)</Text>
              <Text style={styles.details}>Pickup: {item.pickupLocation}</Text>
              <Text style={styles.ref}>Ref: #{item.id.substring(0, 8)}</Text>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}><Text style={styles.emptyText}>No booking history yet.</Text></View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: theme.spacing.md, color: theme.colors.textPrimary },
  list: { paddingBottom: 20 },
  card: { marginBottom: theme.spacing.md, padding: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  custName: { fontWeight: 'bold', fontSize: 16, color: theme.colors.textPrimary },
  rate: { fontWeight: 'bold', fontSize: 16, color: theme.colors.primary },
  status: { fontSize: 12, fontWeight: 'bold', color: theme.colors.textSecondary, marginBottom: 8 },
  details: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 2 },
  ref: { fontSize: 10, color: theme.colors.textSecondary, marginTop: 4 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary }
});
