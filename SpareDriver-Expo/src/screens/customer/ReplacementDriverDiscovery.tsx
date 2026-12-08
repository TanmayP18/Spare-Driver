import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
import { DriverSummary, PrivateTripDetails, TripLocation } from '../../types';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { manualLocation } from '../../utils/locationUtils';
import { MAX_REPLACEMENT_ATTEMPTS } from '../../utils/bookingStateMachine';

export const ReplacementDriverDiscovery = ({ route, navigation }: any) => {
  const { originalBooking } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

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
      const filtered = results.filter((d) => d.id !== originalBooking.driverId);
      setDrivers(filtered);
      setLoading(false);
    };
    loadDrivers();
  }, [originalBooking, replacementLimitReached]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (replacementLimitReached) {
    return (
      <View style={[styles.limitContainer, { backgroundColor: colors.background }]}>
        <BaseCard
          style={[
            styles.limitCard,
            {
              backgroundColor: isDark ? colors.surface : '#FEF2F2',
              borderColor: colors.danger,
            },
          ]}
        >
          <Text style={[styles.limitTitle, { color: colors.danger }]}>
            {t('replacementLimitReachedTitle')}
          </Text>
          <Text style={[styles.limitDesc, { color: colors.textPrimary }]}>
            {t('replacementLimitReachedMessage')}
          </Text>
          <PrimaryButton
            title={t('startFreshSearchBtn')}
            onPress={() => navigation.navigate('TripRequirements')}
            style={{ marginTop: theme.spacing.md }}
          />
        </BaseCard>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.banner, { backgroundColor: isDark ? colors.surfaceVariant : '#FEF3C7' }]}>
        <Text style={[styles.bannerText, { color: isDark ? colors.warning : '#D97706' }]}>
          {t('replacementBanner', { attempt: attemptCount })}
        </Text>
      </View>
      {hasCarryoverCredit && (
        <View
          style={[
            styles.creditBanner,
            {
              backgroundColor: isDark ? '#064E3B' : '#ECFDF5',
              borderColor: '#10B981',
            },
          ]}
        >
          <Text style={[styles.creditTitle, { color: isDark ? '#6EE7B7' : '#065F46' }]}>
            {t('replacementCreditBannerTitle', {
              amount: originalBooking.confirmationDepositAmount ?? 200,
            })}
          </Text>
          <Text style={[styles.creditDesc, { color: isDark ? '#D1FAE5' : '#047857' }]}>
            {t('replacementCreditBannerBody')}
          </Text>
        </View>
      )}
      <FlatList
        data={drivers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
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
  banner: { padding: theme.spacing.md, alignItems: 'center' },
  bannerText: { fontWeight: 'bold' },
  creditBanner: {
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: 10,
    borderWidth: 1,
  },
  creditTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  creditDesc: { fontSize: 12, lineHeight: 17 },
  list: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 14 },
  limitContainer: { flex: 1, padding: theme.spacing.md, justifyContent: 'center' },
  limitCard: { borderWidth: 1.5, padding: theme.spacing.lg },
  limitTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 8 },
  limitDesc: { fontSize: 14, lineHeight: 20 },
});
