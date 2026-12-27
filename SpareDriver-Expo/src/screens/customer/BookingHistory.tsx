import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { CarFront, History } from 'lucide-react-native';
import { theme } from '../../theme';
import { appAlert } from '../../utils/appDialog';
import { BookingService } from '../../services/bookingService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { Booking } from '../../types';
import { BookingCard } from '../../components/BookingCard';
import { EmptyState, LoadFailedState } from '../../components/EmptyState';
import { sortBookingsAscending, sortBookingsDescending } from '../../utils/scheduleUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';


export const BookingHistory = ({ navigation }: any) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [preferredIds, setPreferredIds] = useState<string[]>([]);

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const loadBookings = async () => {
    const uid = getAuth().currentUser?.uid;
    try {
      if (uid) {
        const [results, pref] = await Promise.all([
          BookingService.getCustomerBookings(uid, { throwOnError: true }),
          PreferredDriversService.getPreferredDriverIds(uid),
        ]);
        setBookings(results);
        setPreferredIds(pref);
        setLoadFailed(false);
      }
    } catch (e) {
      console.warn('Bookings not loaded:', e);
      setLoadFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    const unsubscribe = navigation.addListener('focus', loadBookings);
    loadBookings();
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
  };

  // Pre-trip bookings whose date has passed are expired and move to History;
  // an in_progress trip stays Active even when overdue.
  const filtered = bookings.filter((b) => (activeTab === 'active' ? isActiveBooking(b) : !isActiveBooking(b)));
  const displayedBookings = activeTab === 'active'
    ? sortBookingsAscending(filtered)
    : sortBookingsDescending(filtered);

  const activeCount = bookings.filter((b) => isActiveBooking(b)).length;
  const renderPill = (key: 'active' | 'history', name: string, count: number) => {
    const isActive = activeTab === key;
    const label = count > 0 ? `${name} (${count})` : name;
    return (
      <Pressable
        key={key}
        onPress={() => setActiveTab(key)}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        style={({ pressed }) => [
          styles.pill,
          {
            backgroundColor: isActive ? colors.primary : colors.surfaceSunken,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text
          style={[styles.pillText, { color: isActive ? colors.textOnPrimary : colors.textOnSurface }]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.filterBar, { backgroundColor: colors.background }]} accessibilityRole="tablist">
        {renderPill('active', t('tabActiveBookings'), activeCount)}
        {renderPill('history', t('tabBookingHistory'), bookings.length - activeCount)}
      </View>

      {loading && bookings.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={displayedBookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            displayedBookings.length === 0 && styles.listEmpty,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressBackgroundColor={colors.surface}
            />
          }
          renderItem={({ item }) => (
            <BookingCard
              booking={item}
              onPress={() => navigation.navigate('BookingDetails', { bookingId: item.id })}
              headerRight={
                item.status === 'completed' && item.driverId ? (
                  <PreferredDriverHeart
                    compact
                    saved={preferredIds.includes(item.driverId)}
                    testID={`history-heart-${item.driverId}`}
                    onPress={async () => {
                      const uid = getAuth().currentUser?.uid;
                      if (!uid) return;
                      try {
                        const res = await PreferredDriversService.togglePreferredDriver(uid, item.driverId);
                        setPreferredIds(res.ids);
                      } catch {
                        appAlert(t('error'), t('prefDriverSaveFailed'), undefined, { variant: 'warning' });
                      }
                    }}
                  />
                ) : undefined
              }
            />
          )}
          ListEmptyComponent={
            loadFailed ? (
              <LoadFailedState onRetry={onRefresh} />
            ) : activeTab === 'active' ? (
              <EmptyState
                icon={CarFront}
                title={t(bookings.length === 0 ? 's1TripsEmptyTitle' : 'noActiveBookings')}
                body={t('s1TripsEmptyBody')}
                actionLabel={t(bookings.length === 0 ? 's1TripsEmptyCta' : 'findADriver')}
                onAction={() => navigation.navigate('TripRequirements')}
                testID="trips-empty"
              />
            ) : (
              <EmptyState icon={History} tone="info" title={t('noHistoryYet')} body={t('s1HistoryEmptyBody')} />
            )
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  pill: {
    flex: 1,
    minHeight: theme.minTouch,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { ...theme.typography.label, textAlign: 'center' },
  list: { paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
});
