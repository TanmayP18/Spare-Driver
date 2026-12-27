import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BadgeCheck,
  CalendarDays,
  Car,
  CircleDot,
  Clock,
  FileText,
  Info,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import { theme, makeShadow } from '../../theme';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { SectionHeader } from '../../components/SectionHeader';
import { getRatingLabel } from '../../utils/driverReviewRatings';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';
import {
  calculateConfirmationDepositBreakdown,
  calculateDaysCount,
  calculateHybridBookingBreakdown,
  formatCurrency,
} from '../../utils/pricingUtils';
import { buildDriverRateCardSnapshot, resolveDriverRateCard, getAdminMinRates } from '../../utils/rateCardUtils';
import { RateCardService } from '../../services/rateCardService';
import { StandardRateCard, TransmissionType, TripDirection, TripLocation, VehicleType } from '../../types';
import { FareBreakdownRows, UpfrontPaymentBreakdown, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { OutstationHaltCard } from '../../components/OutstationHaltCard';
import {
  createInitialHaltAgreement,
  haltMealsToFoodArrangement,
  haltReturnToTripDirection,
  normalizeHaltAgreement,
  shouldShowHaltAgreement,
  validateHaltAgreement,
} from '../../utils/haltAgreementUtils';
import { OutstationHaltAgreement, BookingMode, GuardianDetails, CarDropDetails } from '../../types';
import { PRIORITY_REQUEST_WINDOW_MS } from '../../utils/preferredDriversUtils';
import { DriverSkillBadgesRow } from '../../components/DriverSkillBadgesRow';
import { canDriverAcceptBookingMode, generateDropoffOtp, validateCarDropDetails } from '../../utils/bookingModeUtils';
import { Pressable } from 'react-native';
import { CheckSquare, Square } from 'lucide-react-native';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { createSingleFlight } from '../../utils/submitGuard';
import { bookingSubmitErrorKey } from '../../utils/bookingRequest';
import { TermsConsentRow } from '../../components/TermsConsentRow';
import { evaluateCustomerLoyalty } from '../../utils/retentionAndLoyaltyUtils';
import { VolumeWaiverNote } from '../../components/fleet/VolumeWaiverNote';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { TravelVolumeWaiver, evaluateTravelVolumeWaiver } from '../../utils/travelCompanyUtils';
import { LoyaltyProgressNote } from '../../components/LoyaltyProgressNote';
import { ProtectedBookingStrip } from '../../components/ProtectedBookingStrip';
import { buildCustomerConsentFields } from '../../utils/legalTermsContent';

export const BookingReview = ({ route, navigation }: any) => {
  const { driver, searchParams, isPriorityPreferredRequest } = route.params;
  const [phase, setPhase] = useState<'idle' | 'sending' | 'confirming'>('idle');
  const submitting = phase !== 'idle';
  const submitGuard = useRef(createSingleFlight()).current;
  const requestIdRef = useRef<string | null>(null);
  // Consent starts unticked on every review mount: each request needs a fresh agreement.
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [carDropDocsChecked, setCarDropDocsChecked] = useState(false);
  const [carDropNonBaileeChecked, setCarDropNonBaileeChecked] = useState(false);

  const pickup: TripLocation | undefined = searchParams.pickup;
  const stops: TripLocation[] = Array.isArray(searchParams.stops) ? searchParams.stops : [];
  const destinationPlace: TripLocation | undefined = searchParams.destinationPlace;

  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());

  // undefined while loading, null when it could not be read (no reward is promised then).
  const [completedTrips, setCompletedTrips] = useState<number | null | undefined>(undefined);
  // Travel companies earn the monthly volume waiver instead of the 5th-trip reward.
  const isFleetBooking = searchParams.isTravelCompanyBooking === true;
  const [volumeWaiver, setVolumeWaiver] = useState<TravelVolumeWaiver | null>(null);
  const loadCompletedTrips = async () => {
    const uid = getAuth().currentUser?.uid;
    if (isFleetBooking) {
      const mine = uid ? await TravelCompanyService.getCompanyBookings(uid).catch(() => null) : null;
      setVolumeWaiver(uid && mine ? evaluateTravelVolumeWaiver(mine, uid) : null);
      return;
    }
    const stats = uid ? await BookingService.getCustomerTripStats(uid) : null;
    setCompletedTrips(stats ? stats.completed : null);
  };
  useEffect(() => {
    loadCompletedTrips();
  }, []);
  const loyalty = typeof completedTrips === 'number' ? evaluateCustomerLoyalty(completedTrips) : null;
  const platformFeeWaived = isFleetBooking ? volumeWaiver?.feeWaived === true : loyalty?.isNextTripFeeWaived === true;

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    RateCardService.getRateCard().then((card) => {
      if (card) setRateCard(card);
    });
  }, []);

  const isOutstation = searchParams.tripType === 'outstation';
  const daysCount = searchParams.daysCount || calculateDaysCount(searchParams.startDate || searchParams.date, searchParams.endDate);
  const isMultiDayTrip = Boolean(searchParams.isMultiDay) || daysCount > 1;
  const showHaltAgreement = shouldShowHaltAgreement({
    tripType: searchParams.tripType || (isOutstation ? 'outstation' : 'local'),
    isMultiDay: isMultiDayTrip,
    daysCount,
  });
  const [haltAgreement, setHaltAgreement] = useState<OutstationHaltAgreement>(() => ({
    ...createInitialHaltAgreement({
      foodArrangement: searchParams.foodArrangement === 'provided_by_customer' ? 'provided_by_customer' : 'allowance',
      tripDirection: searchParams.tripDirection || 'round_trip',
      isMultiDay: isMultiDayTrip,
      daysCount,
    }),
    // A backup request repeats what the cancelled driver had agreed to.
    ...(searchParams.haltAgreement ? { ...searchParams.haltAgreement, lockedAtAcceptance: false } : {}),
  }));
  const vehicleType: VehicleType = searchParams.vehicleType || 'sedan';
  const transmission: TransmissionType = searchParams.transmission || 'manual';
  const tripDirection: TripDirection = showHaltAgreement
    ? haltReturnToTripDirection(haltAgreement.returnType)
    : searchParams.tripDirection || 'round_trip';
  const foodArrangement: 'allowance' | 'provided_by_customer' = showHaltAgreement
    ? haltMealsToFoodArrangement(haltAgreement.mealsArrangement)
    : searchParams.foodArrangement === 'provided_by_customer'
    ? 'provided_by_customer'
    : 'allowance';
  const durationHours = parseInt(searchParams.duration, 10) || (daysCount * 8);
  // Only a real road distance (OSRM, measured on TripRequirements) is used; never straight-line.
  const resolvedDistanceKm: number | undefined =
    typeof searchParams.distanceKm === 'number' && searchParams.distanceKm > 0 ? searchParams.distanceKm : undefined;
  const carModel: string | undefined =
    typeof searchParams.carModel === 'string' && searchParams.carModel.trim() ? searchParams.carModel.trim() : undefined;

  const carRegistrationNumber: string | undefined = searchParams.carRegistrationNumber || undefined;

  const resolvedDriverRates = resolveDriverRateCard(driver, getAdminMinRates(rateCard));
  const driverRateSnapshot = buildDriverRateCardSnapshot(driver, rateCard);

  let applicableDailyRate = isOutstation
    ? resolvedDriverRates.outstation
    : resolvedDriverRates.local;

  if (daysCount > 1) {
    applicableDailyRate = resolvedDriverRates.multiDay;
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
    rateCard: driverRateSnapshot,
  });
  const estimatedCost = breakdown.totalEstimatedPrice;
  const deposit = calculateConfirmationDepositBreakdown(estimatedCost, { platformFeeWaived });

  const bookingMode: BookingMode = searchParams.bookingMode || 'self';
  const guardianDetails: GuardianDetails | undefined = searchParams.guardianDetails;
  const carDropDetails: CarDropDetails | undefined = searchParams.carDropDetails;
  const isCarDrop = bookingMode === 'car_drop';

  const sendRequest = async () => {
    if (isCarDrop && !canDriverAcceptBookingMode(driver, 'car_drop')) {
      appAlert(t('modeCarDropLabel'), t('modeCarDropVerifiedOnlyErr'), undefined, { variant: 'warning' });
      return;
    }
    if (isCarDrop) {
      const cdCheck = validateCarDropDetails({
        ...carDropDetails,
        documentsAndValuablesConfirmed: carDropDocsChecked,
        nonBaileeAcknowledged: carDropNonBaileeChecked,
      });
      if (!cdCheck.valid && cdCheck.errorKey) {
        appAlert(t('modeCarDropLabel'), t(cdCheck.errorKey), undefined, { variant: 'warning' });
        return;
      }
    }
    if (showHaltAgreement) {
      const haltCheck = validateHaltAgreement(haltAgreement, { isMultiDay: isMultiDayTrip, daysCount });
      if (!haltCheck.valid && haltCheck.errorKey) {
        appAlert(t('haltCardTitle'), t(haltCheck.errorKey), undefined, { variant: 'warning' });
        return;
      }
    }
    if (!termsAccepted) {
      appAlert(t('termsConsentRequiredTitle'), t('termsConsentRequiredBody'), undefined, {
        variant: 'warning',
      });
      return;
    }
    const currentUser = getAuth().currentUser;
    const uid = currentUser?.uid;
    if (!uid) {
      appAlert(
        t('authRequiredTitle') || 'Login Required',
        t('authRequiredMessage') || 'Please log in to submit a booking request.',
        undefined,
        { variant: 'warning' }
      );
      return;
    }

    const driverId = driver?.id || driver?.uid || driver?.driverId;
    if (!driverId) {
      appAlert(
        t('error') || 'Error',
        t('driverNotFound') || 'Selected driver could not be verified. Please select a driver again.',
        undefined,
        { variant: 'danger' }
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
          ...(carModel ? { carModel } : {}),
          ...(carRegistrationNumber ? { carRegistrationNumber } : {}),
          transmission,
          destination: searchParams.destination || (isOutstation ? 'Outstation' : 'Local'),
          startTime: searchParams.time || '09:00 AM',
          estimatedPickupTime: searchParams.time || undefined,
          estimatedReturnTime: searchParams.estimatedReturnTime || undefined,
          distanceKm: resolvedDistanceKm,
          foodArrangement,
          foodAllowanceAmount: breakdown.foodAllowanceAmount,
          ...(showHaltAgreement
            ? {
                haltAgreement: normalizeHaltAgreement(haltAgreement, {
                  isMultiDay: isMultiDayTrip,
                  daysCount,
                  lockedAtAcceptance: false,
                }),
              }
            : {}),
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
          rateCardSnapshot: driverRateSnapshot,
          isReplacement: searchParams.isReplacement ? true : undefined,
          originalBookingId: searchParams.originalBookingId || undefined,
          replacementAttemptCount: searchParams.replacementAttemptCount,
          carriedOverFromBookingId: searchParams.carriedOverFromBookingId || undefined,
          ...(isPriorityPreferredRequest
            ? {
                isPriorityPreferredRequest: true,
                priorityDriverId: driverId,
                priorityRequestExpiresAt: new Date(Date.now() + PRIORITY_REQUEST_WINDOW_MS).toISOString(),
              }
            : {}),
          ...(platformFeeWaived ? { platformFeeWaived: true } : {}),
          ...(isFleetBooking
            ? {
                isTravelCompanyBooking: true,
                companyName: searchParams.companyName,
                fleetVehicleId: searchParams.fleetVehicleId,
              }
            : {}),
          bookingMode,
          ...(bookingMode === 'guardian' && guardianDetails ? { guardianDetails } : {}),
          ...(isCarDrop && carDropDetails
            ? {
                carDropDetails: {
                  ...carDropDetails,
                  documentsAndValuablesConfirmed: carDropDocsChecked,
                  nonBaileeAcknowledged: carDropNonBaileeChecked,
                },
                ...(carDropDetails.dropoffHandoverType === 'receiver'
                  ? { dropoffOtp: generateDropoffOtp() }
                  : {}),
              }
            : {}),
          ...buildCustomerConsentFields(),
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
        appAlert(
          t('rateCardChangedTitle') || 'Rates Updated',
          t('rateCardChangedMessage') || 'The standard rates have changed. The price shown has been updated; please review it and send again.',
          undefined,
          { variant: 'warning' }
        );
        return;
      }

      if (error?.code === 'loyalty_changed') await loadCompletedTrips();
      const errorKey = bookingSubmitErrorKey(error);
      const isPermError = error?.code === 'firestore/permission-denied' || error?.message?.includes('permission-denied');
      const errorMsg = isPermError
        ? (t('bookingPermissionDenied') || 'Permission denied. Please ensure your account is authenticated.')
        : (t(errorKey) || error?.message || t('bookingFailedMessage') || 'Unable to submit booking request. Please check your connection and try again.');

      appAlert(
        t('bookingFailedTitle') || 'Request Failed',
        errorMsg,
        undefined,
        { variant: 'danger' }
      );
    } finally {
      setPhase('idle');
    }
  };

  const handleRequest = async () => {
    await submitGuard.run(sendRequest);
  };

  const scheduleText =
    searchParams.isMultiDay && searchParams.endDate && searchParams.endDate !== searchParams.date
      ? `${searchParams.date} - ${searchParams.endDate} (${daysCount} ${t('daysCount') || 'Days'})`
      : `${searchParams.date} (1 ${t('day') || 'Day'})`;

  const destinationText =
    destinationPlace?.address || searchParams.destination || (isOutstation ? t('outstation') : t('localWithinCity'));

  const summaryRows: { label: string; value: string }[] = [
    { label: t('tripType'), value: isOutstation ? t('outstation') : t('localWithinCity') },
    { label: t('tripDirectionLabel'), value: tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption') },
    {
      label: t('vehicleTypeLabel'),
      value: carModel
        ? `${carModel} · ${transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')}`
        : `${t(getVehicleLabelKey(vehicleType))} (${transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')})`,
    },
    ...(carRegistrationNumber ? [{ label: t('carNumberLabel'), value: carRegistrationNumber }] : []),
    { label: t('schedule'), value: scheduleText },
    { label: t('startTime'), value: searchParams.time || '09:00 AM' },
  ];
  if (searchParams.estimatedReturnTime) {
    summaryRows.push({ label: t('estimatedReturnTime'), value: searchParams.estimatedReturnTime });
  }
  if (resolvedDistanceKm !== undefined) {
    summaryRows.push({ label: t('roadDistanceLabel'), value: t('approxKm', { km: resolvedDistanceKm }) });
  }

  if (isFleetBooking && bookingMode === 'guardian' && guardianDetails) {
    summaryRows.push({ label: t('fdEndClient'), value: guardianDetails.passengerName });
  }

  const ctaTitle =
    phase === 'confirming' ? t('confirmingRequest') : phase === 'sending' ? t('sendingRequest') : t('sendBookingRequest');

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 220 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Driver strip */}
        <SectionHeader title={t('selectedDriver')} />
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <View style={styles.driverRow}>
            <Avatar
              name={driver.name}
              initials={driver.initials}
              photoUrl={driver.photoUrl}
              size={52}
            />
            <View style={styles.driverInfo}>
              <Text style={[styles.driverName, { color: colors.textPrimary }]} numberOfLines={1}>
                {driver.name}
              </Text>
              <View style={styles.metaRow}>
                <Star size={14} color={colors.warning} fill={colors.warning} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                  {getRatingLabel(driver, t('ratingNewLabel'))}
                </Text>
                {driver.verificationStatus === 'verified' ? (
                  <View style={[styles.verifiedPill, { backgroundColor: colors.successSoft }]}>
                    <BadgeCheck size={12} color={colors.successSoftText} />
                    <Text style={[styles.verifiedText, { color: colors.successSoftText }]}>{t('verified')}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
          <View style={[styles.rateStrip, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.rateLabel, { color: colors.primarySoftText }]}>
              {t('basicRatePerDay')} ({isOutstation ? t('outstation') : t('localWithinCity')})
            </Text>
            <Text style={[styles.rateValue, { color: colors.primarySoftText }]}>
              {formatCurrency(applicableDailyRate)}/{t('day') || 'day'}
            </Text>
          </View>
          {driver.customTerms ? (
            <View style={styles.termsRow}>
              <FileText size={14} color={colors.textSecondary} />
              <Text style={[styles.termsText, { color: colors.textSecondary }]}>{driver.customTerms}</Text>
            </View>
          ) : null}
          <View style={{ marginTop: theme.spacing.sm }}>
            <DriverSkillBadgesRow
              skillProfile={driver.skillProfile}
              endorsedBadges={driver.endorsedBadges}
              carContext={{ carModel, transmission, vehicleType }}
              showMismatchBanner
              maxVisible={6}
            />
          </View>
        </AppCard>

        {/* Route card */}
        <SectionHeader title={t('bk5_routeTitle')} />
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <View style={styles.routeItem}>
            <View style={styles.routeIconCol}>
              <CircleDot size={18} color={colors.success} />
              <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
              <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                {pickup?.address || searchParams.location}
              </Text>
            </View>
          </View>

          {stops.map((stop, idx) => (
            <View key={`review-stop-${idx}`} style={styles.routeItem}>
              <View style={styles.routeIconCol}>
                <View style={[styles.stopDot, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
                  <Text style={[styles.stopDotText, { color: colors.warningSoftText }]}>{idx + 1}</Text>
                </View>
                <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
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
              <MapPin size={18} color={colors.primary} />
            </View>
            <View style={styles.routeTextColLast}>
              <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}</Text>
              <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{destinationText}</Text>
            </View>
          </View>

        </AppCard>

        {/* Trip summary */}
        <SectionHeader title={t('tripSummary')} />
        <AppCard variant="outlined" padding="md" style={styles.cardGap}>
          {summaryRows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.summaryRow,
                idx < summaryRows.length - 1 && {
                  borderBottomColor: colors.borderSubtle,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.summaryLabelWrap}>
                {idx === 2 ? (
                  <Car size={14} color={colors.textSecondary} />
                ) : idx === 3 ? (
                  <CalendarDays size={14} color={colors.textSecondary} />
                ) : idx === 4 ? (
                  <Clock size={14} color={colors.textSecondary} />
                ) : null}
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{row.label}</Text>
              </View>
              <Text style={[styles.summaryValue, { color: colors.textPrimary }]}>{row.value}</Text>
            </View>
          ))}
        </AppCard>

        {/* Feature 7: Upfront Outstation & Halt Agreement */}
        {showHaltAgreement && (
          <OutstationHaltCard
            mode="edit"
            agreement={haltAgreement}
            isMultiDay={isMultiDayTrip}
            onChange={setHaltAgreement}
            foodAllowancePerDay={rateCard.foodAllowancePerDay}
          />
        )}

        {/* Fare */}
        <SectionHeader title={t('estimatedIndicativeAmount')} />
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <FareBreakdownRows
            t={t}
            colors={{
              textPrimary: colors.textPrimary,
              textSecondary: colors.textSecondary,
              primary: colors.primary,
              border: colors.borderSubtle,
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
          <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.textPrimary }]}>{t('estimatedIndicativeAmount')}</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>{formatCurrency(estimatedCost)}</Text>
          </View>
          <Text style={[styles.totalSplit, { color: colors.textSecondary }]}>
            {`${t('baseDriverWageLabel')}: ${formatCurrency(breakdown.baseDriverWage)}${breakdown.fixedAddonsTotal > 0 ? ` + ${t('fixedAllowancesTotalLabel')}: ${formatCurrency(breakdown.fixedAddonsTotal)}` : ''}`}
          </Text>

          <UpfrontPaymentBreakdown
            t={t}
            audience="customer"
            tripFare={estimatedCost}
            driverSettlementAdvance={deposit.driverSettlementAdvance}
            platformFee={deposit.platformFee}
            totalDeposit={deposit.totalDeposit}
            balanceToDriver={deposit.balanceToDriver}
            loyaltyFeeWaived={platformFeeWaived}
            isVolumeWaiver={isFleetBooking}
          />
          {volumeWaiver ? <VolumeWaiverNote waiver={volumeWaiver} style={styles.loyalty} /> : null}
          {loyalty && !platformFeeWaived ? <LoyaltyProgressNote loyalty={loyalty} style={styles.loyalty} /> : null}
          <Text style={[styles.escrowNote, { color: colors.textSecondary }]}>{t('bk5_escrowWhen', { amount: formatCurrency(deposit.totalDeposit) })}</Text>
        </AppCard>

        {/* Policy banner */}
        <View style={[styles.banner, { backgroundColor: colors.infoSoft }]}>
          <ShieldCheck size={18} color={colors.infoSoftText} />
          <View style={styles.flex}>
            <Text style={[styles.bannerTitle, { color: colors.infoSoftText }]}>{t('cancellationPolicy')}</Text>
            <Text style={[styles.bannerBody, { color: colors.infoSoftText }]}>{t(platformFeeWaived ? 'loyaltyPolicyBody' : 'bk5_policyBody', {
              advance: formatCurrency(deposit.driverSettlementAdvance),
              fee: formatCurrency(deposit.platformFee),
              total: formatCurrency(deposit.totalDeposit),
            })}</Text>
          </View>
        </View>

        <View style={[styles.banner, { backgroundColor: colors.successSoft }]} testID="priority-backup-note">
          <RefreshCw size={18} color={colors.successSoftText} />
          <View style={styles.flex}>
            <Text style={[styles.bannerTitle, { color: colors.successSoftText }]}>{t('backupTitle')}</Text>
            <Text style={[styles.bannerBody, { color: colors.successSoftText }]}>{t('backupAssurance')}</Text>
          </View>
        </View>

        <ProtectedBookingStrip style={styles.cardGap} />

        <View style={styles.disclaimerRow}>
          <Info size={14} color={colors.textSecondary} />
          <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>{t('negotiateDisclaimer')}</Text>
        </View>

        {isCarDrop && (
          <AppCard variant="outlined" padding="md" style={styles.cardGap}>
            <Text style={[styles.bannerTitle, { color: colors.textPrimary, marginBottom: theme.spacing.xs }]}>
              {t('modeCarDropChecklistTitle')}
            </Text>
            <Pressable
              testID="cardrop-docs-checkbox"
              onPress={() => setCarDropDocsChecked((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: theme.spacing.sm }}
            >
              {carDropDocsChecked ? (
                <CheckSquare size={20} color={colors.primary} />
              ) : (
                <Square size={20} color={colors.textSecondary} />
              )}
              <Text style={{ ...theme.typography.small, color: colors.textPrimary, flex: 1 }}>
                {t('modeCarDropDocsCheckLabel')}
              </Text>
            </Pressable>
            <Pressable
              testID="cardrop-nonbailee-checkbox"
              onPress={() => setCarDropNonBaileeChecked((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
            >
              {carDropNonBaileeChecked ? (
                <CheckSquare size={20} color={colors.primary} />
              ) : (
                <Square size={20} color={colors.textSecondary} />
              )}
              <Text style={{ ...theme.typography.small, color: colors.textPrimary, flex: 1 }}>
                {t('modeCarDropNonBaileeLabel')}
              </Text>
            </Pressable>
          </AppCard>
        )}

        <TermsConsentRow
          checked={termsAccepted}
          onChange={setTermsAccepted}
          addendum={isFleetBooking ? t('tcCommercialClause') : undefined}
          style={styles.termsConsentRow}
          testID="booking-review-terms-consent"
        />
      </ScrollView>

      {/* Pinned CTA */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.borderSubtle,
            paddingBottom: insets.bottom + theme.spacing.sm,
          },
          makeShadow(2, colors.shadow),
        ]}
      >
        <View style={styles.footerTotal}>
          <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
            {t('estimatedIndicativeAmount')}
          </Text>
          <Text style={[styles.footerValue, { color: colors.textPrimary }]}>{formatCurrency(estimatedCost)}</Text>
        </View>
        <PrimaryButton
          title={ctaTitle}
          onPress={handleRequest}
          disabled={submitting || completedTrips === undefined || !termsAccepted || (isCarDrop && (!carDropDocsChecked || !carDropNonBaileeChecked))}
          loading={submitting}
          style={styles.footerBtn}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  cardGap: { marginBottom: theme.spacing.lg },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  driverInfo: { flex: 1 },
  driverName: { ...theme.typography.subheading },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
  metaText: { ...theme.typography.small, marginRight: theme.spacing.xs },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
  },
  verifiedText: { ...theme.typography.micro },
  rateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  rateLabel: { ...theme.typography.small, flex: 1 },
  rateValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0 },
  termsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md, alignItems: 'flex-start' },
  termsText: { ...theme.typography.small, flex: 1, fontStyle: 'italic' },
  routeItem: { flexDirection: 'row', alignItems: 'flex-start' },
  routeIconCol: { width: 24, alignItems: 'center', marginRight: theme.spacing.md },
  routeLine: { width: 2, flex: 1, minHeight: 20, marginVertical: theme.spacing.xs, borderRadius: 1 },
  stopDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopDotText: { ...theme.typography.micro, ...theme.tabularNums },
  routeTextCol: { flex: 1, paddingBottom: theme.spacing.md },
  routeTextColLast: { flex: 1 },
  routeLabel: { ...theme.typography.micro, textTransform: 'uppercase', marginBottom: theme.spacing.xxs },
  routeAddress: { ...theme.typography.bodyMd },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
  },
  distanceLabel: { ...theme.typography.small },
  distanceNote: { ...theme.typography.micro, marginTop: theme.spacing.xxs },
  distanceValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  summaryLabelWrap: {
    flex: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginRight: theme.spacing.md,
  },
  summaryLabel: { ...theme.typography.small, flexShrink: 1 },
  summaryValue: { ...theme.typography.label, ...theme.tabularNums, flexShrink: 0, maxWidth: '48%', textAlign: 'right' },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.md,
  },
  totalLabel: { ...theme.typography.label, flex: 1 },
  totalValue: { ...theme.typography.heading, ...theme.tabularNums, flexShrink: 0 },
  totalSplit: { ...theme.typography.micro, marginTop: theme.spacing.xs },
  loyalty: { marginTop: theme.spacing.sm },
  escrowNote: { ...theme.typography.micro, marginTop: theme.spacing.sm },
  banner: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  bannerTitle: { ...theme.typography.label, marginBottom: theme.spacing.xxs },
  bannerBody: { ...theme.typography.small },
  disclaimerRow: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'flex-start' },
  disclaimer: { ...theme.typography.micro, flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerTotal: { flexShrink: 1, minWidth: 96 },
  footerLabel: { ...theme.typography.micro },
  footerValue: { ...theme.typography.heading, ...theme.tabularNums },
  footerBtn: { flex: 1 },
  termsConsentRow: { marginTop: theme.spacing.lg },
});
