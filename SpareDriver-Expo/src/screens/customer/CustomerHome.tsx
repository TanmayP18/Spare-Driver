import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { Logo } from '../../components/Logo';
import { getAuth } from '@react-native-firebase/auth';
import { CustomerService } from '../../services/customerService';
import { BookingService } from '../../services/bookingService';
import { formatRating } from '../../utils/formatters';
import { formatCurrency } from '../../utils/pricingUtils';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const CustomerHome = ({ navigation }: any) => {
  const [name, setName] = useState('Guest');
  const [myDrivers, setMyDrivers] = useState<any[]>([]);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchProfileAndData = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        const profile = await CustomerService.getCustomerProfile(uid);
        if (profile) setName(profile.name);

        const drivers = await BookingService.getMyDrivers(uid);
        setMyDrivers(drivers);

        const active = await BookingService.getActiveCustomerBookings(uid);
        setActiveBookings(active);
      }
    };
    const unsub = navigation.addListener('focus', fetchProfileAndData);
    fetchProfileAndData();
    return unsub;
  }, [navigation]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* HEADER */}
        <View style={styles.header}>
          <Logo size="small" style={{ justifyContent: 'flex-start', marginBottom: 8 }} />
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            {t('welcomeGreeting', { name: name.split(' ')[0] })}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('whatDoYouNeed')}
          </Text>
        </View>

        {/* BOOK A SPARE DRIVER CARD */}
        <BaseCard style={styles.actionCard}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            {t('bookASpareDriver')}
          </Text>
          <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
            {t('hireVerifiedProfessional')}
          </Text>
          <PrimaryButton
            title={t('findADriver')}
            onPress={() => navigation.navigate('TripRequirements')}
          />
        </BaseCard>

        {/* ACTIVE BOOKINGS SECTION */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t('activeBookings')}
          </Text>
          {activeBookings.length === 0 ? (
            <BaseCard style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('noActiveBookings')}
              </Text>
            </BaseCard>
          ) : (
            activeBookings.map((b) => {
              const displayPrice = b.agreedPrice
                ? `${formatCurrency(b.agreedPrice)} (${t('agreedPrice')})`
                : b.currentOffer && b.currentOffer.status === 'pending'
                ? `${formatCurrency(b.currentOffer.amount)} (${t('pendingOffer')})`
                : `Est. ${formatCurrency(b.estimatedRate || b.indicativePrice || 0)}`;

              return (
                <TouchableOpacity
                  key={b.id}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
                >
                  <BaseCard style={styles.activeBookingCard}>
                    <View style={styles.activeBookingHeader}>
                      <StatusBadge status={b.status} />
                      <Text style={[styles.activePrice, { color: colors.primary }]}>
                        {displayPrice}
                      </Text>
                    </View>
                    <Text style={[styles.driverName, { color: colors.textPrimary }]}>
                      {b.driverSummary?.name || 'Assigned Driver'}
                    </Text>
                    <Text style={[styles.tripDetails, { color: colors.textSecondary }]}>
                      📅 {b.date} at {b.startTime} ({b.durationHours}h)
                    </Text>
                    <Text style={[styles.tripDetails, { color: colors.textSecondary }]}>
                      📍 {b.pickupLocation}
                    </Text>
                    <TouchableOpacity
                      style={[styles.viewChatBtn, { backgroundColor: colors.primary }]}
                      onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
                    >
                      <Text style={styles.viewChatBtnText}>
                        💬 {t('viewDetailsAndChat')}
                      </Text>
                    </TouchableOpacity>
                  </BaseCard>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* MY DRIVERS SECTION */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t('myDrivers')}
          </Text>
          {myDrivers.length === 0 ? (
            <BaseCard style={styles.emptyCard}>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('noDriversYet')}
              </Text>
            </BaseCard>
          ) : (
            myDrivers.map((driver: any) => (
              <BaseCard key={driver.id} style={styles.driverCard}>
                <View style={styles.driverRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.driverName, { color: colors.textPrimary }]}>
                      {driver.name}
                    </Text>
                    <Text style={[styles.driverStats, { color: colors.textSecondary }]}>
                      {formatRating(driver.rating)} ★ Used {driver.tripsWithMe} time{driver.tripsWithMe !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <PrimaryButton
                    title={t('bookAgain')}
                    onPress={() => navigation.navigate('TripRequirements', { preselectedDriver: driver })}
                    style={styles.bookBtn}
                    textStyle={styles.bookBtnText}
                  />
                </View>
              </BaseCard>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },
  header: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  actionCard: {
    marginBottom: theme.spacing.lg,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    marginBottom: theme.spacing.md,
    lineHeight: 20,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: theme.spacing.sm,
  },
  emptyCard: {
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
  activeBookingCard: {
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
  },
  activeBookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activePrice: {
    fontSize: 14,
    fontWeight: '700',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  tripDetails: {
    fontSize: 13,
    marginBottom: 2,
  },
  viewChatBtn: {
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewChatBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  driverCard: {
    marginBottom: theme.spacing.sm,
  },
  driverRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  driverStats: {
    fontSize: 12,
    marginTop: 2,
  },
  bookBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  bookBtnText: {
    fontSize: 12,
  },
});
