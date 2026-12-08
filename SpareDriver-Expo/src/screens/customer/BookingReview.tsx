import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { Avatar } from '../../components/Avatar';
import { formatRating } from '../../utils/formatters';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';
import {
  calculateDaysCount,
  calculateHybridBookingBreakdown,
  formatCurrency,
} from '../../utils/pricingUtils';
import { RateCardService } from '../../services/rateCardService';
import { StandardRateCard, TransmissionType, TripDirection, TripLocation, VehicleType } from '../../types';
import { FareBreakdownRows, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { createSingleFlight } from '../../utils/submitGuard';
import { bookingSubmitErrorKey } from '../../utils/bookingRequest';
import { calculateMultiStopDistanceKm, roundDistanceKm } from '../../utils/locationUtils';

export const BookingReview = ({ route, navigation }: any) => {
  const { driver, searchParams } = route.params;
  const [phase, setPhase] = useState<'idle' | 'sending' | 'confirming'>('idle');
  const submitting = phase !== 'idle';
  const submitGuard = useRef(createSingleFlight()).current;
  const requestIdRef = useRef<string | null>(null);

  const pickup: TripLocation | undefined = searchParams.pickup;
  const stops: TripLocation[] = Array.isArray(searchParams.stops) ? searchParams.stops : [];
  const destinationPlace: TripLocation | undefined = searchParams.destinationPlace;
  const straightLineKm = calculateMultiStopDistanceKm(pickup, stops, destinationPlace) ?? undefined;

  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    RateCardService.getRateCard().then((card) => {
      if (card) setRateCard(card);
    });
  }, []);

  const isOutstation = searchParams.tripType === 'outstation';
  const daysCount = searchParams.daysCount || calculateDaysCount(searchParams.startDate || searchParams.date, searchParams.endDate);
  const vehicleType: VehicleType = searchParams.vehicleType || 'sedan';
  const transmission: TransmissionType = searchParams.transmission || 'manual';
  const tripDirection: TripDirection = searchParams.tripDirection || 'round_trip';
  const foodArrangement: 'allowance' | 'provided_by_customer' =
    searchParams.foodArrangement === 'provided_by_customer' ? 'provided_by_customer' : 'allowance';
  const durationHours = parseInt(searchParams.duration, 10) || (daysCount * 8);
  const resolvedDistanceKm =
    searchParams.distanceKm ||
    (straightLineKm !== undefined ? roundDistanceKm(straightLineKm) : undefined);

  let applicableDailyRate = isOutstation 
    ? (rateCard.dailyRateOutstation || 1000)
    : (rateCard.dailyRateLocal || 800);

  if (daysCount > 1 && rateCard.multiDayDiscountDailyRate && rateCard.multiDayDiscountDailyRate > 0) {
    applicableDailyRate = rateCard.multiDayDiscountDailyRate;
  }

  const breakdown = calculateHybridBookingBreakdown({
    tripType: searchParams.tripType || 'local',
    daysCount,
    durationHours,
    startTime: searchParams.time || '09:00 AM',
    vehicleType,
    transmission,
    tripDirection,
    distanceKm: resolvedDistanceKm,
    foodArrangement,
    rateCard,
  });
  const estimatedCost = breakdown.totalEstimatedPrice;

  const sendRequest = async () => {
    const currentUser = getAuth().currentUser;
    const uid = currentUser?.uid;
    if (!uid) {
      Alert.alert(
        t('authRequiredTitle') || 'Login Required',
        t('authRequiredMessage') || 'Please log in to submit a booking request.'
      );
      return;
    }

    const driverId = driver?.id || driver?.uid || driver?.driverId;
    if (!driverId) {
      Alert.alert(
        t('error') || 'Error',
        t('driverNotFound') || 'Selected driver could not be verified. Please select a driver again.'
      );
      return;
    }

    setPhase('sending');
    if (!requestIdRef.current) requestIdRef.current = BookingService.newRequestId();

    try {
      const trip = pickup ? { pickup, stops, destination: destinationPlace } : undefined;
      const newBooking = await BookingService.createBookingRequest(
        {
          customerId: uid,
          customerName: currentUser.displayName || undefined,
          driverId,
          date: searchParams.date,
          startDate: searchParams.startDate || searchParams.date,
          endDate: searchParams.endDate || searchParams.date,
          isMultiDay: !!searchParams.isMultiDay,
          daysCount,
          tripType: searchParams.tripType || (isOutstation ? 'outstation' : 'local'),
          tripDirection,
          vehicleType,
          transmission,
          destination: searchParams.destination || (isOutstation ? 'Outstation' : 'Local'),
          startTime: searchParams.time || '09:00 AM',
          estimatedPickupTime: searchParams.time || undefined,
          estimatedReturnTime: searchParams.estimatedReturnTime || undefined,
          distanceKm: resolvedDistanceKm,
          foodArrangement,
          foodAllowanceAmount: breakdown.foodAllowanceAmount,
          baseDriverWage: breakdown.baseDriverWage,
          overtimeHours: breakdown.overtimeHours,
          overtimeAmount: breakdown.overtimeAmount,
          nightCount: breakdown.nightCount,
          nightAllowanceAmount: breakdown.nightAllowanceAmount,
          returnTransitAmount: breakdown.returnTransitAmount,
          distanceSurchargeAmount: breakdown.distanceSurchargeAmount,
          accommodation: searchParams.accommodation || undefined,
          additionalRequirements: searchParams.additionalRequirements || undefined,
          durationHours,
          pickupLocation: pickup?.address || searchParams.location || searchParams.pickupLocation || 'Local City',
          serviceType: isOutstation ? 'outstation_daily' : 'local_daily',
          indicativePrice: estimatedCost,
          estimatedRate: estimatedCost,
          rateCardSnapshot: rateCard,
          isReplacement: searchParams.isReplacement ? true : undefined,
          originalBookingId: searchParams.originalBookingId || undefined,
          replacementAttemptCount: searchParams.replacementAttemptCount,
          carriedOverFromBookingId: searchParams.carriedOverFromBookingId || undefined,
        },
        {
          requestId: requestIdRef.current,
          trip,
          onStatus: (status) => setPhase(status),
        }
      );

      navigation.navigate('BookingRequestSent', { booking: newBooking });
    } catch (error: any) {
      console.error('Failed to create booking request:', error);
      if (error?.code === 'rate_card_changed') {
        const fresh = await RateCardService.getRateCard();
        setRateCard(fresh);
        Alert.alert(
          t('rateCardChangedTitle') || 'Rates Updated',
          t('rateCardChangedMessage') || 'The standard rates have changed. The price shown has been updated; please review it and send again.'
        );
        return;
      }

      const errorKey = bookingSubmitErrorKey(error);
      const isPermError = error?.code === 'firestore/permission-denied' || error?.message?.includes('permission-denied');
      const errorMsg = isPermError
        ? (t('bookingPermissionDenied') || 'Permission denied. Please ensure your account is authenticated.')
        : (t(errorKey) || error?.message || t('bookingFailedMessage') || 'Unable to submit booking request. Please check your connection and try again.');

      Alert.alert(
        t('bookingFailedTitle') || 'Request Failed',
        errorMsg
      );
    } finally {
      setPhase('idle');
    }
  };

  const handleRequest = async () => {
    await submitGuard.run(sendRequest);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('reviewBooking')}</Text>
      
      <BaseCard>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('selectedDriver')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 8 }}>
          <Avatar
            name={driver.name}
            initials={driver.initials}
            photoUrl={driver.photoUrl}
            size={52}
            style={{ marginRight: 12 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.value, { color: colors.textPrimary, marginBottom: 2 }]}>
              {driver.name} (★ {formatRating(driver.avgRating)})
            </Text>
            {driver.verificationStatus === 'verified' && (
              <Text style={{ fontSize: 12, color: isDark ? '#34D399' : '#059669', fontWeight: '600' }}>
                ✓ {t('verified')}
              </Text>
            )}
          </View>
        </View>
        <Text style={[styles.rateInfo, { color: colors.primary }]}>
          {t('basicRatePerDay')}: ₹{applicableDailyRate}/{t('day') || 'day'} ({isOutstation ? t('outstation') : t('localWithinCity')})
        </Text>
        {driver.customTerms ? (
          <Text style={[styles.termsNote, { color: colors.textSecondary }]}>
            📝 {driver.customTerms}
          </Text>
        ) : null}
      </BaseCard>

      <BaseCard>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('tripSummary')}</Text>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('tripType')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{isOutstation ? t('outstation') : t('localWithinCity')}</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('tripDirectionLabel')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
            {tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption')}
          </Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('vehicleTypeLabel')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
            {t(getVehicleLabelKey(vehicleType))} ({transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')})
          </Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('schedule')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
            {searchParams.isMultiDay && searchParams.endDate && searchParams.endDate !== searchParams.date
              ? `${searchParams.date} - ${searchParams.endDate} (${daysCount} ${t('daysCount') || 'Days'})`
              : `${searchParams.date} (1 ${t('day') || 'Day'})`}
          </Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('startTime')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.time || '09:00 AM'}</Text>
        </View>
        {searchParams.estimatedReturnTime ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('estimatedReturnTime')}:</Text>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.estimatedReturnTime}</Text>
          </View>
        ) : null}
        {/* DEDICATED ROUTE / LOCATIONS SECTION */}
        <View style={[styles.routeBlock, { backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC', borderColor: colors.border }]}>
          <View style={styles.routeItem}>
            <View style={styles.routeIconCol}>
              <View style={[styles.routeDot, { backgroundColor: '#10B981' }]} />
              <View style={[styles.routeLine, { backgroundColor: colors.border }]} />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
              <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{pickup?.address || searchParams.location}</Text>
            </View>
          </View>

          {stops.map((stop, idx) => (
            <View key={`review-stop-${idx}`} style={styles.routeItem}>
              <View style={styles.routeIconCol}>
                <View style={[styles.stopMarkerDot, { backgroundColor: '#F59E0B' }]}>
                  <Text style={styles.stopMarkerDotText}>{idx + 1}</Text>
                </View>
                <View style={[styles.routeLine, { backgroundColor: colors.border }]} />
              </View>
              <View style={styles.routeTextCol}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                  {t('intermediateStopLabel', { index: idx + 1 })}
                </Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                  {stop.address || stop.area}
                </Text>
              </View>
            </View>
          ))}

          <View style={styles.routeItem}>
            <View style={styles.routeIconCol}>
              <View style={[styles.routeSquare, { backgroundColor: colors.primary }]} />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}</Text>
              <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{destinationPlace?.address || searchParams.destination || (isOutstation ? t('outstation') : t('localWithinCity'))}</Text>
            </View>
          </View>
        </View>
        {straightLineKm !== undefined ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('straightLineDistance')}:</Text>
              {stops.length > 0 && (
                <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                  {t('approxMultiStopRouteNote')}
                </Text>
              )}
            </View>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
              {t('approxKm', { km: roundDistanceKm(straightLineKm) })}
            </Text>
          </View>
        ) : null}
        {searchParams.distanceKm ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.distanceKm} km</Text>
          </View>
        ) : null}
        <FareBreakdownRows
          t={t}
          colors={{
            textPrimary: colors.textPrimary,
            textSecondary: colors.textSecondary,
            primary: colors.primary,
            border: colors.border,
          }}
          baseDriverWage={breakdown.baseDriverWage}
          vehicleType={breakdown.vehicleType}
          vehicleMultiplier={breakdown.vehicleMultiplier}
          overtimeHours={breakdown.overtimeHours}
          overtimeAmount={breakdown.overtimeAmount}
          extraHourRate={rateCard.extraHourRate}
          nightCount={breakdown.nightCount}
          nightAllowanceAmount={breakdown.nightAllowanceAmount}
          returnTransitAmount={breakdown.returnTransitAmount}
          distanceSurchargeAmount={breakdown.distanceSurchargeAmount}
          foodArrangement={breakdown.foodArrangement}
          foodAllowanceAmount={breakdown.foodAllowanceAmount}
        />
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('advanceDeposit')}:</Text>
          <Text style={[styles.rowValue, { color: colors.primary, fontWeight: 'bold' }]}>
            {formatCurrency(breakdown.advanceDeposit)}
          </Text>
        </View>
      </BaseCard>

      <BaseCard style={[styles.estimateCard, { backgroundColor: isDark ? colors.surface : '#EFF6FF', borderColor: colors.primary }]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('estimatedIndicativeAmount')}</Text>
        <Text style={[styles.estimateTotal, { color: colors.primary }]}>{formatCurrency(estimatedCost)}</Text>
        <Text style={[styles.estimateBreakdown, { color: isDark ? colors.textSecondary : '#1E40AF' }]}>
          {`${t('baseDriverWageLabel')}: ${formatCurrency(breakdown.baseDriverWage)}${breakdown.fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(breakdown.fixedAddonsTotal)}` : ''}`}
        </Text>
        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          💡 {t('negotiateDisclaimer')}
        </Text>
      </BaseCard>

      <PrimaryButton 
        title={phase === 'confirming' ? t('confirmingRequest') : phase === 'sending' ? t('sendingRequest') : t('sendBookingRequest')} 
        onPress={handleRequest} 
        disabled={submitting}
        style={styles.button}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  title: { fontSize: 24, fontWeight: '700', marginBottom: theme.spacing.lg },
  label: { fontSize: 12, marginBottom: 4 },
  value: { fontSize: 16, fontWeight: '600' },
  rateInfo: { fontSize: 13, marginTop: 4, fontWeight: '600' },
  termsNote: { fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: { fontSize: 13, marginRight: 16, flexShrink: 0 },
  rowValue: { fontWeight: '600', fontSize: 13, flexShrink: 1, textAlign: 'right' },
  routeBlock: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    marginVertical: 10,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  routeIconCol: {
    width: 20,
    alignItems: 'center',
    marginRight: 10,
    paddingTop: 3,
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stopMarkerDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopMarkerDotText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  routeLine: {
    width: 2,
    height: 28,
    marginVertical: 3,
  },
  routeSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  routeTextCol: {
    flex: 1,
    paddingBottom: 6,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  routeAddress: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 19,
  },
  estimateCard: { borderWidth: 1, marginTop: theme.spacing.sm },
  estimateTotal: { fontSize: 28, fontWeight: 'bold', marginVertical: 4 },
  estimateBreakdown: { fontSize: 12, marginBottom: 8 },
  disclaimer: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  button: { marginTop: theme.spacing.xl, marginBottom: theme.spacing.xxl }
});
