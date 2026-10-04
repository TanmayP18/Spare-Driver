import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';

import { getAuth } from '@react-native-firebase/auth';

export const BookingRequests = ({ navigation }: any) => {
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', async () => {
      setLoading(true);
      const uid = getAuth().currentUser?.uid;
      if (uid) {
        const reqs = await BookingService.getDriverRequests(uid);
        setRequests(reqs);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [navigation]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={theme.colors.primary}/></View>;

  return (
    <View style={styles.container}>
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('RequestDetails', { requestId: item.id })} activeOpacity={0.8}>
            <BaseCard style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.custName}>{item.customerName || 'Customer'}</Text>
                <Text style={styles.rate}>₹{item.estimatedRate}</Text>
              </View>
              <Text style={styles.reliab}>Reliability: {item.customerReliability}</Text>
              <Text style={styles.details}>{item.date} at {item.startTime} ({item.durationHours}h)</Text>
              <Text style={styles.details}>Pickup: {item.pickupLocation}</Text>
            </BaseCard>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}><Text style={styles.emptyText}>No pending requests.</Text></View>
        }
        ListHeaderComponent={
          <TouchableOpacity onPress={() => navigation.navigate('DriverBookingHistory')} style={{ marginBottom: 16, padding: 12, backgroundColor: '#E0F2FE', borderRadius: 8, alignItems: 'center' }}>
            <Text style={{ color: '#0369A1', fontWeight: 'bold' }}>View Booking History</Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  custName: { fontSize: 16, fontWeight: 'bold', color: theme.colors.textPrimary },
  rate: { fontSize: 16, fontWeight: 'bold', color: theme.colors.primary },
  reliab: { fontSize: 12, color: '#059669', marginBottom: 8, fontWeight: '500' },
  details: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 },
  empty: { alignItems: 'center', padding: theme.spacing.xl },
  emptyText: { color: theme.colors.textSecondary }
});
