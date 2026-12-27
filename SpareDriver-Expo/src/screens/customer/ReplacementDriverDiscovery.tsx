import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshCw, ShieldCheck, AlertTriangle, UserSearch } from 'lucide-react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { isOutstationBookingType } from '../../utils/outstationGateUtils';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
import { DriverSummary, PrivateTripDetails, TripLocation } from '../../types';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { manualLocation } from '../../utils/locationUtils';
import { pickFleetBookingFields } from '../../utils/retentionAndLoyaltyUtils';
import { resolveBookingDepositBreakdown } from '../../utils/pricingUtils';
import { MAX_REPLACEMENT_ATTEMPTS } from '../../utils/bookingStateMachine';

export const ReplacementDriverDiscovery = ({ route, navigation }: any) => {
  const { originalBooking } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const priorAttempts = originalBooking.replacementAttemptCount || 0;
  const replacementLimitReached = priorAttempts >= MAX_REPLACEMENT_ATTEMPTS;
  const attemptCount = priorAttempts + 1;
  const hasCarryoverCredit =
    originalBooking.status === 'cancelled_by_driver' &&
    Boolean(originalBooking.creditCarryoverEligible);

  useEffect(() => {
    if (replacementLimitReached) {
      setLoading(false);
      return;
    }

    const loadDrivers = async () => {
      let priv: PrivateTripDetails | null = null;
      if (originalBooking.hasPrivateTripDetails) {
        try {
          priv = (await BookingService.getPrivateTripDetails(originalBooking.id)) ?? null;
          if (priv) setPrivateTrip(priv);
        } catch (privErr) {
          console.warn('Replacement private trip load notice:', privErr);
        }
      }

      const pickupLoc: TripLocation | undefined =
        priv?.pickup ||
        (originalBooking.pickupLocation
          ? manualLocation(
              originalBooking.pickupArea || originalBooking.pickupLocation,
              originalBooking.pickupLocation
            )
          : undefined);

      const results = await DriverService.getAvailableDrivers(
        originalBooking.startDate || originalBooking.date,
        originalBooking.startTime,
        originalBooking.durationHours || (originalBooking.daysCount || 1) * 8,
        originalBooking.endDate || originalBooking.startDate || originalBooking.date,
        pickupLoc
      );
      // Remove the driver who cancelled
      const needsClearance = isOutstationBookingType(originalBooking.tripType);
      const filtered = results.filter(
        (d) => d.id !== originalBooking.driverId && (!needsClearance || d.outstationCleared === true)
      );
      setDrivers(filtered);
      setLoading(false);
    };
    loadDrivers();
  }, [originalBooking, replacementLimitReached]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (replacementLimitReached) {
    return (
      <View
        style={[
          styles.limitContainer,
          { backgroundColor: colors.background, paddingBottom: insets.bottom + theme.spacing.md },
        ]}
      >
        <AppCard variant="outlined" padding="lg" style={{ borderColor: colors.danger }}>
          <IconBadge icon={AlertTriangle} tone="danger" size="lg" />
          <Text style={[styles.limitTitle, { color: colors.textPrimary }]}>
            {t('replacementLimitReachedTitle')}
          </Text>
          <Text style={[styles.limitDesc, { color: colors.textSecondary }]}>
            {t('replacementLimitReachedMessage')}
          </Text>
          <PrimaryButton
            title={t('startFreshSearchBtn')}
            onPress={() => navigation.navigate('TripRequirements')}
            fullWidth
            style={{ marginTop: theme.spacing.lg }}
          />
        </AppCard>
      </View>
    );
  }

  const header = (
    <View style={styles.headerWrap}>
      <AppCard variant="tinted" padding="md">
        <View style={styles.bannerRow}>
          <IconBadge icon={RefreshCw} tone="warning" size="md" />
          <View style={styles.bannerTextWrap}>
            <Text style={[styles.bannerTitle, { color: colors.textPrimary }]}>
              {t('replacementBanner', { attempt: attemptCount })}
            </Text>
            <Text style={[styles.bannerBody, { color: colors.textSecondary }]}>
              {t('c5b_replacementSubtitle')}
            </Text>
          </View>
        </View>
      </AppCard>
      {hasCarryoverCredit && (
        <AppCard variant="outlined" padding="md" style={[styles.creditCard, { borderColor: colors.success }]}>
          <View style={styles.bannerRow}>
            <IconBadge icon={ShieldCheck} tone="success" size="md" />
            <View style={styles.bannerTextWrap}>
              <Text style={[styles.bannerTitle, { color: colors.textPrimary }]}>
                {t('replacementCreditBannerTitle', {
                  amount: resolveBookingDepositBreakdown(originalBooking).totalDeposit,
                })}
              </Text>
              <Text style={[styles.bannerBody, { color: colors.textSecondary }]}>
                {t('replacementCreditBannerBody')}
              </Text>
            </View>
          </View>
        </AppCard>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={drivers}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + theme.spacing.xl }]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconBadge icon={UserSearch} tone="neutral" size="lg" />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('noReplacementDrivers')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <DriverCard
            driver={item}
            onPress={() =>
              navigation.navigate('BookingReview', {
                driver: item,
                searchParams: {
                  tripType: originalBooking.tripType || 'local',
                  tripDirection: originalBooking.tripDirection || 'round_trip',
                  vehicleType: originalBooking.vehicleType || 'sedan',
                  transmission: originalBooking.transmission || 'manual',
                  carModel: originalBooking.carModel,
                  carRegistrationNumber: originalBooking.carRegistrationNumber,
                  foodArrangement:
                    originalBooking.foodArrangement === 'provided_by_customer'
                      ? 'provided_by_customer'
                      : 'allowance',
                  distanceKm: originalBooking.distanceKm,
                  estimatedReturnTime: originalBooking.estimatedReturnTime,
                  date: originalBooking.date,
                  startDate: originalBooking.startDate || originalBooking.date,
                  endDate: originalBooking.endDate || originalBooking.date,
                  isMultiDay: !!originalBooking.isMultiDay,
                  daysCount: originalBooking.daysCount || 1,
                  time: originalBooking.startTime,
                  duration: (originalBooking.durationHours || (originalBooking.daysCount || 1) * 8).toString(),
                  location: privateTrip?.pickup?.address || originalBooking.pickupLocation,
                  destination: privateTrip?.destination?.address || originalBooking.destination,
                  pickup:
                    privateTrip?.pickup ||
                    manualLocation(
                      originalBooking.pickupArea || originalBooking.pickupLocation,
                      originalBooking.pickupLocation
                    ),
                  stops:
                    privateTrip?.stops ||
                    originalBooking.stops ||
                    originalBooking.stopAreas?.map((a: string) => manualLocation(a)),
                  destinationPlace:
                    privateTrip?.destination ||
                    (originalBooking.destination
                      ? manualLocation(
                          originalBooking.destinationArea || originalBooking.destination,
                          originalBooking.destination
                        )
                      : undefined),
                  ...pickFleetBookingFields(originalBooking),
                  ...(originalBooking.isTravelCompanyBooking
                    ? { bookingMode: originalBooking.bookingMode, guardianDetails: originalBooking.guardianDetails }
                    : {}),
                  isReplacement: true,
                  originalBookingId: originalBooking.id,
                  replacementAttemptCount: attemptCount,
                  ...(hasCarryoverCredit ? { carriedOverFromBookingId: originalBooking.id } : {}),
                },
              })
            }
          />
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerWrap: { marginBottom: theme.spacing.md },
  bannerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md },
  bannerTextWrap: { flex: 1 },
  bannerTitle: { ...theme.typography.label },
  bannerBody: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  creditCard: { marginTop: theme.spacing.sm },
  list: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...theme.typography.bodyMd, marginTop: theme.spacing.sm },
  emptyContainer: { alignItems: 'center', paddingVertical: theme.spacing.xxl, paddingHorizontal: theme.spacing.lg },
  emptyText: { ...theme.typography.bodyMd, marginTop: theme.spacing.md, textAlign: 'center' },
  limitContainer: { flex: 1, padding: theme.spacing.md, justifyContent: 'center' },
  limitTitle: { ...theme.typography.heading, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  limitDesc: { ...theme.typography.bodyMd },
});
