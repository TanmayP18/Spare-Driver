import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, DriverSummary } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { Avatar } from '../../components/Avatar';

export const DriverHome = ({ navigation }: any) => {
  const [profile, setProfile] = useState<DriverSummary | null>(null);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    // Mocking the current logged in driver
    const currentDriver = await DriverService.getDriverById('drv_mock_1'); 
    // Fallback to first mock driver if drv_mock_1 doesn't exist (it doesn't, it's drv_1)
    const activeProfile = currentDriver || (await DriverService.getAvailableDrivers('', ''))[0];
    
    setProfile(activeProfile);
    
    if (activeProfile) {
      const pendingReqs = await BookingService.getDriverRequests(activeProfile.id);
      setRequests(pendingReqs);
      
      const allBookings = await BookingService.getDriverBookings(activeProfile.id);
      const active = allBookings.filter(b => b.status === 'accepted' || b.status === 'in_progress');
      setNextBooking(active.length > 0 ? active[0] : null);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (!profile) return null;

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Avatar initials={profile.initials} size={60} />
        <View style={styles.headerInfo}>
          <Text style={styles.greeting}>Welcome, {profile.name}</Text>
          <Text style={[styles.verification, profile.verificationStatus === 'verified' ? styles.verified : styles.pending]}>
            {profile.verificationStatus.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <BaseCard style={styles.statBox}>
          <Text style={styles.statValue}>{profile.avgRating} ★</Text>
          <Text style={styles.statLabel}>Rating</Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={styles.statValue}>{profile.reputationScore || 98}</Text>
          <Text style={styles.statLabel}>Reputation</Text>
        </BaseCard>
        <BaseCard style={styles.statBox}>
          <Text style={styles.statValue}>Lvl {profile.level || 4}</Text>
          <Text style={styles.statLabel}>Current XP</Text>
        </BaseCard>
      </View>

      <BaseCard style={styles.requestsCard}>
        <Text style={styles.cardTitle}>Pending Requests</Text>
        {requests.length > 0 ? (
          <View>
            <Text style={styles.highlightText}>You have {requests.length} new booking request(s)!</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>No pending requests right now.</Text>
        )}
      </BaseCard>

      <BaseCard>
        <Text style={styles.cardTitle}>Next Upcoming Trip</Text>
        {nextBooking ? (
          <View>
            <Text style={styles.detailText}>{nextBooking.date} at {nextBooking.startTime}</Text>
            <Text style={styles.detailText}>Client: {nextBooking.customerName}</Text>
            <Text style={styles.detailText}>Pickup: {nextBooking.pickupLocation}</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>You have no upcoming trips.</Text>
        )}
      </BaseCard>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.lg },
  headerInfo: { marginLeft: theme.spacing.md },
  greeting: { fontSize: 20, fontWeight: 'bold', color: theme.colors.textPrimary },
  verification: { fontSize: 12, fontWeight: 'bold', marginTop: 4 },
  verified: { color: '#059669' },
  pending: { color: '#D97706' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  statBox: { flex: 1, marginHorizontal: 4, alignItems: 'center', padding: theme.spacing.sm },
  statValue: { fontSize: 18, fontWeight: 'bold', color: theme.colors.primary },
  statLabel: { fontSize: 10, color: theme.colors.textSecondary, marginTop: 4 },
  requestsCard: { backgroundColor: '#EFF6FF', borderColor: theme.colors.primary, borderWidth: 1 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: 8 },
  highlightText: { color: theme.colors.primary, fontWeight: '500' },
  detailText: { color: theme.colors.textSecondary, marginBottom: 4 },
  emptyText: { color: theme.colors.textSecondary, fontStyle: 'italic' }
});
