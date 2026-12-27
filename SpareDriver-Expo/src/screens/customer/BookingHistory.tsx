import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator, Pressable, RefreshControl } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { ClipboardList, History } from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { Booking } from '../../types';
import { BookingCard } from '../../components/BookingCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { IconBadge } from '../../components/IconBadge';
import { sortBookingsAscending, sortBookingsDescending } from '../../utils/scheduleUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isActiveBooking } from '../../utils/bookingLifecycleUtils';


export const BookingHistory = ({ navigation }: any) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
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
          BookingService.getCustomerBookings(uid),
          PreferredDriversService.getPreferredDriverIds(uid),
        ]);
        setBookings(results);
        setPreferredIds(pref);
      }
    } catch (e) {
      console.warn('Bookings not loaded:', e);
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

  const renderPill = (key: 'active' | 'history', label: string) => {
    const isActive = activeTab === key;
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
        {renderPill('active', t('tabActiveBookings'))}
        {renderPill('history', t('tabBookingHistory'))}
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
                      } catch {}
                    }}
                  />
                ) : undefined
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <IconBadge
                icon={activeTab === 'active' ? ClipboardList : History}
                tone="neutral"
                size="lg"
              />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {activeTab === 'active' ? t('noActiveBookings') : t('noHistoryYet')}
              </Text>
              <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                {t('c5b_bookingsEmptyHint')}
              </Text>
              {activeTab === 'active' ? (
                <PrimaryButton
                  title={t('findADriver')}
                  onPress={() => navigation.navigate('TripRequirements')}
                  style={styles.emptyCta}
                />
              ) : null}
            </View>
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
    minHeight: 40,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { ...theme.typography.label, textAlign: 'center' },
  list: { paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl },
  listEmpty: { flexGrow: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxl,
  },
  emptyCta: { marginTop: theme.spacing.md },
  emptyTitle: { ...theme.typography.subheading, marginTop: theme.spacing.md, textAlign: 'center' },
  emptyHint: { ...theme.typography.bodyMd, marginTop: theme.spacing.xs, textAlign: 'center' },
});
