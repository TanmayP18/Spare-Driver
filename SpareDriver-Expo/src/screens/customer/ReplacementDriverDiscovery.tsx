import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator } from 'react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { DriverService } from '../../services/driverService';
import { BookingService } from '../../services/bookingService';
import { DriverSummary, PrivateTripDetails } from '../../types';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { manualLocation } from '../../utils/locationUtils';

export const ReplacementDriverDiscovery = ({ route, navigation }: any) => {
  const { originalBooking } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    const loadDrivers = async () => {
      const results = await DriverService.getAvailableDrivers(originalBooking.date, originalBooking.startTime);
      // Remove the driver who cancelled
      const filtered = results.filter(d => d.id !== originalBooking.driverId);
      setDrivers(filtered);
      if (originalBooking.hasPrivateTripDetails) {
        const priv = await BookingService.getPrivateTripDetails(originalBooking.id);
        if (priv) setPrivateTrip(priv);
      }
      setLoading(false);
    };
    loadDrivers();
  }, [originalBooking]);

  const attemptCount = (originalBooking.replacementAttemptCount || 0) + 1;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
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
            onPress={() => navigation.navigate('BookingReview', { 
              driver: item, 
              searchParams: {
                tripType: originalBooking.tripType || 'local',
                date: originalBooking.date,
                startDate: originalBooking.startDate || originalBooking.date,
                endDate: originalBooking.endDate || originalBooking.date,
                isMultiDay: !!originalBooking.isMultiDay,
                daysCount: originalBooking.daysCount || 1,
                time: originalBooking.startTime,
                duration: originalBooking.durationHours.toString(),
                location: privateTrip?.pickup?.address || originalBooking.pickupLocation,
                destination: privateTrip?.destination?.address || originalBooking.destination,
                pickup: privateTrip?.pickup || manualLocation(originalBooking.pickupArea || originalBooking.pickupLocation, originalBooking.pickupLocation),
                stops: privateTrip?.stops || originalBooking.stops || originalBooking.stopAreas?.map((a: string) => manualLocation(a)),
                destinationPlace: privateTrip?.destination || (originalBooking.destination ? manualLocation(originalBooking.destinationArea || originalBooking.destination, originalBooking.destination) : undefined),
                isReplacement: true,
                originalBookingId: originalBooking.id,
                replacementAttemptCount: attemptCount
              } 
            })}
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
  list: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { padding: theme.spacing.xl, alignItems: 'center' },
  emptyText: { textAlign: 'center', fontSize: 14 },
});
