import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CarFront,
  ChevronRight,
  IndianRupee,
  Route,
  Star,
  Users,
} from 'lucide-react-native';
import { getAuth } from '@react-native-firebase/auth';
import { theme } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionHeader } from '../../components/SectionHeader';
import { IconBadge } from '../../components/IconBadge';
import { BookingCard } from '../../components/BookingCard';
import { CustomerService } from '../../services/customerService';
import { BookingService } from '../../services/bookingService';
import { CustomerRetention, CustomerRetentionService } from '../../services/customerRetentionService';
import { LoyaltyProgressNote } from '../../components/LoyaltyProgressNote';
import { ProtectedBookingStrip } from '../../components/ProtectedBookingStrip';
import { RebookDriverCard } from '../../components/RebookDriverCard';
import { filterVisibleDriversExcludingAvoided } from '../../utils/preferredDriversUtils';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { Booking } from '../../types';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

/** Space reserved below the content so the last card clears the floating tab bar. */
const TAB_BAR_CLEARANCE = 96;

export const CustomerHome = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [myDrivers, setMyDrivers] = useState<any[]>([]);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [retention, setRetention] = useState<CustomerRetention | null>(null);
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const fetchProfileAndData = async () => {
      const auth = getAuth();
      const uid = auth.currentUser?.uid;
      if (uid) {
        CustomerRetentionService.load(uid)
          .then(setRetention)
          .catch(e => console.warn('Loyalty and rebook data not loaded:', e));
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

  const rebook = retention?.rebook ?? null;
  const visibleDrivers = filterVisibleDriversExcludingAvoided(myDrivers, retention?.avoidedDriverIds);

  const firstName = name.trim().split(/\s+/)[0] || t('customerLabel');

  // Brand hero surface: deep navy in both modes; foregrounds are fixed light
  // tones chosen for >= 4.5:1 contrast against it.
  const hero = {
    bg: isDark ? '#0F1A33' : '#1E3A8A',
    border: isDark ? 'rgba(147,197,253,0.18)' : 'transparent',
    title: '#FFFFFF',
    body: '#DBEAFE',
    eyebrow: '#BFDBFE',
    pillBg: 'rgba(255,255,255,0.12)',
    pillBorder: 'rgba(255,255,255,0.18)',
    pillText: '#EFF6FF',
    iconBg: 'rgba(255,255,255,0.14)',
  };

  const trustPills = [
    { key: 'verified', icon: BadgeCheck, label: t('home3_trustVerified') },
    { key: 'rates', icon: IndianRupee, label: t('home3_trustRates') },
    { key: 'multi', icon: Route, label: t('home3_trustMultiStop') },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + theme.spacing.md, paddingBottom: insets.bottom + TAB_BAR_CLEARANCE },
        ]}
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
          <Avatar name={name} size={44} />
        </View>

        {/* HERO */}
        <View style={[styles.hero, { backgroundColor: hero.bg, borderColor: hero.border }]}>
          <View style={styles.heroTop}>
            <View style={[styles.heroIcon, { backgroundColor: hero.iconBg }]}>
              <CarFront size={22} color={hero.title} strokeWidth={2} />
            </View>
            <View style={styles.heroTexts}>
              <Text style={[styles.heroTitle, { color: hero.title }]}>{t('bookASpareDriver')}</Text>
              <Text style={[styles.heroBody, { color: hero.body }]}>{t('hireVerifiedProfessional')}</Text>
            </View>
          </View>

          <View style={styles.pillRow}>
            {trustPills.map(p => {
              const Icon = p.icon;
              return (
                <View key={p.key} style={[styles.pill, { backgroundColor: hero.pillBg, borderColor: hero.pillBorder }]}>
                  <Icon size={13} color={hero.eyebrow} strokeWidth={2.2} />
                  <Text style={[styles.pillText, { color: hero.pillText }]}>
                    {p.label}
                  </Text>
                </View>
              );
            })}
          </View>

          <PrimaryButton
            title={t('findADriver')}
            onPress={() => navigation.navigate('TripRequirements')}
            icon={ArrowRight}
            size="lg"
            fullWidth
          />
        </View>

        {retention ? <LoyaltyProgressNote loyalty={retention.loyalty} style={styles.loyalty} /> : null}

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

        {/* ACTIVE TRIPS */}
        <View style={styles.section}>
          <SectionHeader title={t('activeBookings')} />
          {activeBookings.length === 0 ? (
            <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
              <IconBadge icon={CarFront} tone="neutral" size="lg" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noActiveBookings')}</Text>
            </AppCard>
          ) : (
            activeBookings.map(b => (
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
            ))
          )}
        </View>

        {/* MY DRIVERS */}
        <View style={styles.section}>
          <SectionHeader title={t('myDrivers')} />
          {visibleDrivers.length === 0 ? (
            <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
              <IconBadge icon={Users} tone="neutral" size="lg" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('noDriversYet')}</Text>
            </AppCard>
          ) : (
            visibleDrivers.map((driver: any) => (
              <AppCard
                key={driver.id}
                padding="md"
                style={styles.driverCard}
                onPress={() => navigation.navigate('DriverProfile', { driverId: driver.id, searchParams: undefined })}
                accessibilityLabel={driver.name}
              >
                <View style={styles.driverRow}>
                  <Avatar
                    name={driver.name}
                    initials={driver.initials}
                    photoUrl={driver.photoUrl}
                    size={48}
                    style={styles.driverAvatar}
                  />
                  <View style={styles.driverTexts}>
                    <Text style={[styles.driverName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {driver.name}
                    </Text>
                    <View style={styles.statsRow}>
                      <Star size={14} color={colors.starActive} fill={colors.starActive} strokeWidth={2} />
                      <Text style={[styles.driverStats, theme.tabularNums, { color: colors.textPrimary }]}>
                        {getRatingLabel(driver, t('ratingNewLabel'))}
                      </Text>
                      <Text style={[styles.driverStats, { color: colors.textSecondary }]}>{'  ·  '}</Text>
                      <Text style={[styles.driverStats, { color: colors.textSecondary }]}>
                        {t('tripsWithMeCount', { count: driver.tripsWithMe })}
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={20} color={colors.textSecondary} strokeWidth={2} />
                </View>
                <PrimaryButton
                  title={t('bookAgain')}
                  variant="outline"
                  size="sm"
                  onPress={() => navigation.navigate('TripRequirements', { preselectedDriver: driver })}
                  style={styles.bookAgainBtn}
                />
              </AppCard>
            ))
          )}
        </View>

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
    paddingHorizontal: theme.spacing.md,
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
    borderWidth: 1,
    padding: theme.spacing.md + 4,
    marginBottom: theme.spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  heroTexts: {
    flex: 1,
  },
  heroTitle: {
    ...theme.typography.heading,
  },
  heroBody: {
    ...theme.typography.bodyMd,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.md,
    marginHorizontal: -3,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    paddingVertical: 5,
    paddingHorizontal: 10,
    margin: 3,
    maxWidth: '100%',
  },
  pillText: {
    ...theme.typography.small,
    marginLeft: 5,
    flexShrink: 1,
  },
  loyalty: {
    marginBottom: theme.spacing.lg,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  emptyCard: {
    alignItems: 'center',
  },
  emptyText: {
    ...theme.typography.bodyMd,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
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
  driverCard: {
    marginBottom: theme.spacing.sm + 4,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    marginRight: 12,
  },
  driverTexts: {
    flex: 1,
    marginRight: 8,
  },
  driverName: {
    ...theme.typography.subheading,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  driverStats: {
    ...theme.typography.small,
    marginLeft: 4,
    flexShrink: 1,
  },
  bookAgainBtn: {
    marginTop: theme.spacing.sm + 4,
  },
});
