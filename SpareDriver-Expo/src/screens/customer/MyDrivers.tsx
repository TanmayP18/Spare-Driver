import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { Star, Users } from 'lucide-react-native';
import { theme } from '../../theme';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppCard } from '../../components/AppCard';
import { AppText as Text } from '../../components/AppText';
import { Avatar } from '../../components/Avatar';
import { IconBadge } from '../../components/IconBadge';
import { PreferredDriverHeart } from '../../components/PreferredDriverHeart';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionHeader } from '../../components/SectionHeader';
import { BookingService } from '../../services/bookingService';
import { PreferredDriversService } from '../../services/preferredDriversService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { DriverSummary } from '../../types';
import { appAlert } from '../../utils/appDialog';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { filterVisibleDriversExcludingAvoided } from '../../utils/preferredDriversUtils';

interface Row {
  driver: DriverSummary;
  tripsWithMe: number;
  /** False for a trusted driver who cannot take trips right now. */
  bookable: boolean;
}

/** Tab with the drivers a customer already knows: the ones saved with the heart, then past ones. */
export const MyDrivers = ({ navigation }: any) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const uid = getAuth().currentUser?.uid;
    if (!uid) {
      setRows([]);
      return;
    }
    try {
      const avoided = await TwoWayReviewService.getCustomerAvoidedByDriverIds(uid);
      const [ids, trusted, past] = await Promise.all([
        PreferredDriversService.getPreferredDriverIds(uid),
        PreferredDriversService.getPreferredDriversWithLiveStatus({ customerId: uid, avoidedDriverIds: avoided }),
        BookingService.getMyDrivers(uid),
      ]);
      // Drivers who marked "avoid this customer" are left out without any message.
      const known: any[] = filterVisibleDriversExcludingAvoided(past, avoided);
      const tripsById = new Map<string, number>(known.map((d) => [d.id, d.tripsWithMe || 0]));
      const trustedIds = new Set(trusted.map(({ driver }) => driver.id));
      setSavedIds(ids);
      setRows([
        ...trusted.map(({ driver, availability }) => ({
          driver,
          tripsWithMe: tripsById.get(driver.id) ?? 0,
          bookable: availability === 'available',
        })),
        ...known
          .filter((d) => !trustedIds.has(d.id))
          .map((d) => ({ driver: d as DriverSummary, tripsWithMe: d.tripsWithMe || 0, bookable: true })),
      ]);
    } catch (e) {
      console.warn('My drivers not loaded:', e);
      setRows((prev) => prev ?? []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    return navigation.addListener('focus', load);
  }, [navigation, load]);

  const toggleSaved = async (driverId: string) => {
    const uid = getAuth().currentUser?.uid;
    if (!uid || busyId) return;
    setBusyId(driverId);
    try {
      const res = await PreferredDriversService.togglePreferredDriver(uid, driverId);
      setSavedIds(res.ids);
    } catch (e: any) {
      appAlert(t('error'), e?.message || t('prefDriverSaveFailed'), undefined, { variant: 'warning' });
    } finally {
      setBusyId(null);
    }
  };

  const renderRow = ({ driver, tripsWithMe, bookable }: Row) => (
    <AppCard
      key={driver.id}
      padding="md"
      style={styles.card}
      onPress={() => navigation.navigate('DriverProfile', { driverId: driver.id })}
      accessibilityLabel={driver.name}
      testID={`my-driver-${driver.id}`}
    >
      <View style={styles.row}>
        <Avatar name={driver.name} initials={driver.initials} photoUrl={driver.photoUrl} size={48} />
        <View style={styles.texts}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={2}>
            {driver.name}
          </Text>
          <View style={styles.meta}>
            <Star size={14} color={colors.starActive} fill={colors.starActive} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {[
                getRatingLabel(driver, t('ratingNewLabel')),
                tripsWithMe > 0 ? t('tripsWithMeCount', { count: tripsWithMe }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </View>
        <PreferredDriverHeart
          compact
          saved={savedIds.includes(driver.id)}
          disabled={busyId === driver.id}
          onPress={() => toggleSaved(driver.id)}
          testID={`my-driver-heart-${driver.id}`}
        />
      </View>
      <PrimaryButton
        title={t(bookable ? 'bookAgain' : 'prefStatusBusy')}
        variant="secondary"
        size="sm"
        fullWidth
        disabled={!bookable}
        onPress={() => navigation.navigate('TripRequirements', { preselectedDriver: driver })}
        style={styles.book}
        testID={`my-driver-book-${driver.id}`}
      />
    </AppCard>
  );

  if (!rows) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const trusted = rows.filter((r) => savedIds.includes(r.driver.id));
  const past = rows.filter((r) => !savedIds.includes(r.driver.id));

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, rows.length === 0 && styles.contentEmpty]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          colors={[colors.primary]}
          tintColor={colors.primary}
          progressBackgroundColor={colors.surface}
        />
      }
    >
      {rows.length === 0 ? (
        <View style={styles.empty} testID="my-drivers-empty">
          <IconBadge icon={Users} tone="neutral" size="lg" />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{t('mdEmptyTitle')}</Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>{t('mdEmptyBody')}</Text>
          <PrimaryButton title={t('findADriver')} onPress={() => navigation.navigate('TripRequirements')} />
        </View>
      ) : (
        <>
          <SectionHeader title={t('prefStripTitle')} />
          {trusted.length > 0 ? (
            trusted.map(renderRow)
          ) : (
            <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('mdTrustedHint')}</Text>
          )}
          {past.length > 0 ? (
            <>
              <SectionHeader title={t('mdPastTitle')} style={styles.section} />
              {past.map(renderRow)}
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  contentEmpty: { flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: theme.spacing.md },
  hint: { ...theme.typography.bodyMd },
  card: { marginBottom: theme.spacing.sm + 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm + 4 },
  texts: { flex: 1, minWidth: 0 },
  name: { ...theme.typography.subheading },
  meta: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  metaText: { ...theme.typography.small, ...theme.tabularNums, flex: 1 },
  book: { marginTop: theme.spacing.sm + 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, padding: theme.spacing.lg },
  emptyTitle: { ...theme.typography.heading, textAlign: 'center', marginTop: theme.spacing.sm },
  emptyBody: { ...theme.typography.bodyMd, textAlign: 'center', marginBottom: theme.spacing.md },
});
