import React, { useEffect, useState } from 'react';
import { Pressable, View, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, BadgeCheck, Bell } from 'lucide-react-native';
import { getAuth } from '@react-native-firebase/auth';
import { makeShadow, theme } from '../../theme';
import { GradientSurface } from '../../components/GradientSurface';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionHeader } from '../../components/SectionHeader';
import { BookingCard } from '../../components/BookingCard';
import { CustomerService } from '../../services/customerService';
import { BookingService } from '../../services/bookingService';
import { CustomerRetention, CustomerRetentionService } from '../../services/customerRetentionService';
import { LoyaltyProgressNote } from '../../components/LoyaltyProgressNote';
import { ProtectedBookingStrip } from '../../components/ProtectedBookingStrip';
import { RebookDriverCard } from '../../components/RebookDriverCard';
import { Booking } from '../../types';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

/** Home stays short: the rest of the active trips are one tap away in Trips. */
const MAX_ACTIVE_ON_HOME = 2;

export const CustomerHome = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [retention, setRetention] = useState<CustomerRetention | null>(null);
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    const fetchProfileAndData = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        CustomerRetentionService.load(uid)
          .then(setRetention)
          .catch(e => console.warn('Loyalty and rebook data not loaded:', e));
        // The greeting is optional: a failed profile read must not hide the active trips.
        CustomerService.getCustomerProfile(uid)
          .then(profile => {
            if (profile) setName(profile.name);
          })
          .catch(e => console.warn('Profile not loaded:', e));
        BookingService.getActiveCustomerBookings(uid)
          .then(setActiveBookings)
          .catch(e => console.warn('Active trips not loaded:', e));
      }
    };
    const unsub = navigation.addListener('focus', fetchProfileAndData);
    fetchProfileAndData();
    return unsub;
  }, [navigation]);

  const rebook = retention?.rebook ?? null;

  const firstName = name.trim().split(/\s+/)[0] || t('customerLabel');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* GREETING */}
        <View style={styles.header}>
          <View style={styles.headerTexts}>
            <Text style={[styles.greeting, { color: colors.textPrimary }]}>
              {t('home3_greeting', { name: firstName })}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('whatDoYouNeed')}</Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            hitSlop={theme.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={t('navProfile')}
          >
            <Avatar name={name} size={44} />
          </Pressable>
        </View>

        {/* HERO */}
        <GradientSurface preset="hero" style={[styles.hero, makeShadow(2, colors.shadow)]}>
          <Text style={[styles.heroTitle, { color: colors.textOnHero }]}>{t('bookASpareDriver')}</Text>
          <Text style={[styles.heroBody, { color: colors.textOnHeroMuted }]}>{t('hireVerifiedProfessional')}</Text>
          <PrimaryButton
            title={t('findADriver')}
            onPress={() => navigation.navigate('TripRequirements')}
            icon={ArrowRight}
            variant="gold"
            size="lg"
            fullWidth
            testID="home-book-driver"
          />
        </GradientSurface>

        {/* ACTIVE TRIPS */}
        {activeBookings.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader
              title={t('activeBookings')}
              actionLabel={activeBookings.length > MAX_ACTIVE_ON_HOME ? t('uxSeeAll') : undefined}
              onAction={() => navigation.navigate('Bookings')}
            />
            {activeBookings.slice(0, MAX_ACTIVE_ON_HOME).map(b => (
              <View key={b.id} style={styles.bookingItem}>
                {b.status === 'accepted' && b.startConfirmation?.status === 'pending' && (
                  <View style={[styles.banner, { backgroundColor: colors.infoSoft, borderColor: colors.info }]}>
                    <Bell size={16} color={colors.infoSoftText} strokeWidth={2.2} />
                    <Text style={[styles.bannerText, { color: colors.infoSoftText }]}>
                      {t('driverArrivedBannerHome')}
                    </Text>
                  </View>
                )}
                {b.status === 'in_progress' && b.completionConfirmation?.status === 'pending' && (
                  <View style={[styles.banner, { backgroundColor: colors.successSoft, borderColor: colors.success }]}>
                    <BadgeCheck size={16} color={colors.successSoftText} strokeWidth={2.2} />
                    <Text style={[styles.bannerText, { color: colors.successSoftText }]}>
                      {t('completionReqBannerHome')}
                    </Text>
                  </View>
                )}
                <BookingCard
                  booking={b}
                  onPress={() => navigation.navigate('BookingDetails', { bookingId: b.id })}
                />
              </View>
            ))}
          </View>
        ) : null}

        {/* REBOOK MY DRIVER */}
        {rebook ? (
          <View style={styles.section}>
            <SectionHeader title={t('rebookTitle')} />
            <RebookDriverCard
              offer={rebook}
              onRebook={dateIso =>
                navigation.navigate('TripRequirements', { preselectedDriver: rebook.driver, rebook: { dateIso } })
              }
            />
          </View>
        ) : null}

        {retention ? <LoyaltyProgressNote loyalty={retention.loyalty} style={styles.loyalty} /> : null}

        <ProtectedBookingStrip />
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
    paddingBottom: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  headerTexts: {
    flex: 1,
    marginRight: 12,
  },
  greeting: {
    ...theme.typography.title,
  },
  subtitle: {
    ...theme.typography.bodyMd,
    marginTop: 2,
  },
  hero: {
    borderRadius: theme.radii.xl,
    padding: theme.spacing.md + 4,
    marginBottom: theme.spacing.lg,
  },
  heroTitle: {
    ...theme.typography.heading,
  },
  heroBody: {
    ...theme.typography.bodyMd,
    marginTop: 2,
    marginBottom: theme.spacing.md,
  },
  loyalty: {
    marginBottom: theme.spacing.md,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  bookingItem: {
    marginBottom: theme.spacing.sm + 4,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: theme.spacing.sm,
  },
  bannerText: {
    ...theme.typography.label,
    flex: 1,
    marginLeft: 8,
  },
});
