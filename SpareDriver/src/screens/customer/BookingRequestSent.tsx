import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../theme';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';

export const BookingRequestSent = ({ route, navigation }: any) => {
  const { booking } = route.params;

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <View style={styles.successCircle}>
          <Text style={styles.check}>✓</Text>
        </View>
        <Text style={styles.title}>Request Sent!</Text>
        <Text style={styles.subtitle}>Waiting for the driver to accept.</Text>
      </View>

      <BaseCard style={styles.card}>
        <StatusBadge status={booking.status} />
        <Text style={styles.detail}>Date: {booking.date}</Text>
        <Text style={styles.detail}>Time: {booking.startTime}</Text>
      </BaseCard>

      <PrimaryButton 
        title="View Booking Details" 
        onPress={() => navigation.reset({
          index: 1,
          routes: [
            { name: 'MainTabs' },
            { name: 'BookingDetails', params: { bookingId: booking.id } }
          ],
        })} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: theme.spacing.lg, justifyContent: 'center' },
  center: { alignItems: 'center', marginBottom: theme.spacing.xxl },
  successCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#D1FAE5', justifyContent: 'center', alignItems: 'center', marginBottom: theme.spacing.md },
  check: { fontSize: 40, color: '#059669', fontWeight: 'bold' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.colors.textPrimary },
  subtitle: { color: theme.colors.textSecondary, marginTop: 8 },
  card: { marginBottom: theme.spacing.xl },
  detail: { marginTop: 8, color: theme.colors.textPrimary }
});
