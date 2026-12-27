import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Linking } from 'react-native';
import { AppText as Text } from '../../components/AppText';
import { appAlert } from '../../utils/appDialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AlertCircle,
  CalendarDays,
  Car,
  CircleDot,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Navigation,
  Repeat,
  Route,
  ShieldCheck,
  Timer,
  UserCheck,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import {
  computeNegotiatedBookingTotal,
  formatCurrency,
  getBookingFixedAddonsTotal,
  getVehicleMultiplier,
  resolveBookingDepositBreakdown,
} from '../../utils/pricingUtils';
import { FareBreakdownRows, UpfrontPaymentBreakdown, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { OutstationHaltCard } from '../../components/OutstationHaltCard';
import { isHaltAgreementLocked } from '../../utils/haltAgreementUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { CustomerReputationBadge } from '../../components/CustomerReputationBadge';
import { CustomerTrustBadges } from '../../components/CustomerTrustBadges';
import { FleetPartnerBadge } from '../../components/fleet/FleetPartnerBadge';
import { CustomerReputationSummary } from '../../types';
import { buildPickupNavigationUrl, canViewExactTripLocation, manualLocation } from '../../utils/locationUtils';
import { AppCard } from '../../components/AppCard';
import { CollapsibleCard } from '../../components/CollapsibleCard';
import { IconBadge } from '../../components/IconBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { BookingChatModal } from '../../components/BookingChatModal';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { isBookingExpired } from '../../utils/bookingLifecycleUtils';
import { formatCarModelWithTransmission } from '../../utils/indianCarModels';
import { canRespondToFareOffer, getChatEntryButtonMode, getChatEntryLabelKey, resolveChatStatus } from '../../utils/chatModeUtils';
import { TermsConsentRow } from '../../components/TermsConsentRow';
import { recordTermsConsent } from '../../utils/legalTermsContent';
import { createSubmitLock } from '../../utils/submitGuard';
import { actionErrorKey } from '../../utils/actionErrorText';

export const RequestDetails = ({ route, navigation }: any) => {
  const bookingId =
    route.params?.requestId ||
    route.params?.bookingId ||
    route.params?.id ||
    route.params?.booking?.id;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [networkFailed, setNetworkFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  const actionLock = useRef(createSubmitLock()).current;
  const [showChat, setShowChat] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [consentMissed, setConsentMissed] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [customerRep, setCustomerRep] = useState<CustomerReputationSummary | null>(null);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (route.params?.autoOpenChat) {
      setShowChat(true);
    }
  }, [route.params?.autoOpenChat]);

  useEffect(() => {
    if (!bookingId) {
      setError(t('bookingNotFound'));
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNetworkFailed(false);
    const db = getFirestore();
    // Hydration awaits other reads, so only the newest snapshot may reach the screen.
    let active = true;
    let latest = 0;

    const unsub = onSnapshot(
      doc(db, 'bookings', bookingId),
      async (docSnap) => {
        const turn = ++latest;
        const isCurrent = () => active && turn === latest;
        if (!docSnap.exists()) {
          setError(t('bookingNotFound'));
          setLoading(false);
          return;
        }

        try {
          const b = docSnap.data() as Booking;
          b.id = docSnap.id;

          if (b.customerId) {
            try {
              const cust = await CustomerService.getCustomerProfile(b.customerId);
              if (cust) {
                b.customerSummary = {
                  id: cust.id,
                  name: cust.name,
                  reliabilityScore: cust.rating,
                  phoneVerified: cust.phoneVerified,
                  customerOwnerVerified: cust.customerOwnerVerified,
                };
              }
              TwoWayReviewService.getCustomerReputationSummary(b.customerId)
                .then((rep) => {
                  if (active) setCustomerRep(rep);
                })
                .catch(() => {});
            } catch (custErr) {
              console.warn('Customer profile hydration skipped:', custErr);
            }
          }

          let priv: PrivateTripDetails | null | undefined = null;
          if (canViewExactTripLocation(b, 'driver')) {
            try {
              priv = (await BookingService.getPrivateTripDetails(b.id)) || undefined;
            } catch (privErr) {
              priv = undefined;
              console.warn('Private trip load notice:', privErr);
            }
          }

          if (!isCurrent()) return;
          // Undefined means nothing new was read: keep the details already on screen.
          if (priv !== undefined) setPrivateTrip(priv);
          setBooking(b);
          setError(null);
        } catch (err) {
          console.error('Error hydrating request:', err);
          if (isCurrent()) {
            setNetworkFailed(true);
            setError(t('unableLoadBookingNetwork'));
          }
        } finally {
          if (isCurrent()) setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore listen error:', err);
        latest += 1;
        if (!active) return;
        setNetworkFailed(true);
        setError(t('unableLoadBookingNetwork'));
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [bookingId, loadAttempt, t]);

  const handleAction = async (status: 'accepted' | 'rejected') => {
    if (actionLoading) return;
    if (status === 'accepted' && !termsAccepted) {
      setConsentMissed(true);
      scrollRef.current?.scrollToEnd({ animated: true });
      return;
    }
    if (!actionLock.acquire()) return;
    setActionLoading(true);
    try {
      if (!booking || (booking.status !== 'requested' && booking.status !== 'negotiating')) {
        appAlert(t('error'), t('bookingNoLongerAwaiting'), undefined, { variant: 'warning' });
        return;
      }
      if (status === 'accepted') {
        await recordTermsConsent('driver_accept', bookingId);
        await BookingService.acceptBookingViaServer(bookingId);
        appAlert(t('success'), t('tripAcceptedStandardMsg'), [
          { text: t('openTripActionsBtn'), onPress: () => navigation.replace('DriverBookingDetails', { bookingId }) },
        ], { variant: 'success' });
      } else {
        await BookingService.updateStatus(bookingId, status);
        appAlert(t('success'), t('s2Declined'), [
          { text: t('ok'), onPress: () => navigation.goBack() },
        ], { variant: 'success' });
      }
    } catch (e: any) {
      appAlert(t('error'), t(actionErrorKey(e, 'failedUpdateBookingStatus')), undefined, { variant: 'danger' });
    } finally {
      actionLock.release();
      setActionLoading(false);
    }
  };

  const confirmDecline = () =>
    appAlert(
      t('s2DeclineTitle'),
      t('s2DeclineBody'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('declineOffer'), style: 'destructive', onPress: () => handleAction('rejected') },
      ],
      { variant: 'danger' },
    );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.centerText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <IconBadge icon={AlertCircle} tone="danger" size="lg" />
        <Text style={[styles.errorText, { color: colors.textPrimary }]}>{error || t('bookingNotFound')}</Text>
        {networkFailed ? (
          <PrimaryButton
            title={t('uxRetry')}
            onPress={() => setLoadAttempt((n) => n + 1)}
            style={styles.errorBtn}
            testID="request-retry"
          />
        ) : null}
        <PrimaryButton
          title={t('back')}
          variant={networkFailed ? 'outline' : 'primary'}
          onPress={() => navigation.goBack()}
          style={networkFailed ? styles.backBtn : styles.errorBtn}
        />
      </View>
    );
  }

  // A request whose date has passed without a trip is expired: no accept/reject.
  const isExpired = isBookingExpired(booking);
  const isActionable = (booking.status === 'requested' || booking.status === 'negotiating') && !isExpired;
  const isLiveTrip = booking.status === 'accepted' || booking.status === 'in_progress';
  const isMultiDay = booking.isMultiDay || (booking.startDate && booking.endDate && booking.startDate !== booking.endDate);
  const displayStartDate = formatIsoToDisplay(booking.startDate || booking.date);
  const displayEndDate = formatIsoToDisplay(booking.endDate || booking.startDate || booking.date);
  const dateSpanDisplay = isMultiDay && booking.endDate && displayEndDate !== displayStartDate
    ? `${displayStartDate} - ${displayEndDate} (${booking.daysCount || 2} ${t('daysCount')})`
    : `${displayStartDate} (1 ${t('day')})`;

  const currentOffer = booking.currentOffer;
  const chatStatus = resolveChatStatus(booking);
  const chatEntryLabel = t(getChatEntryLabelKey(chatStatus));
  const tripFare = booking.agreedPrice || booking.estimatedRate || booking.indicativePrice || 0;
  const depositSplit = resolveBookingDepositBreakdown(booking);
  const directBalance = Math.max(0, tripFare - depositSplit.driverSettlementAdvance);
  const isOfferPending = currentOffer?.status === 'pending' && canRespondToFareOffer(chatStatus);

  // Masked-route resolution (unchanged privacy rules)
  const canViewExact = canViewExactTripLocation(booking, 'driver');
  const resolvedPickup: TripLocation = canViewExact
    ? privateTrip?.pickup || manualLocation(booking.pickupArea || booking.pickupLocation, booking.pickupLocation)
    : manualLocation(booking.pickupArea || booking.pickupLocation);
  const resolvedStops: TripLocation[] = canViewExact
    ? privateTrip?.stops ||
      booking.stops ||
      (booking.stopAreas ? booking.stopAreas.map((a) => manualLocation(a)) : [])
    : booking.stopAreas
    ? booking.stopAreas.map((a) => manualLocation(a))
    : [];
  const resolvedDestAddress = canViewExact
    ? privateTrip?.destination?.address || booking.destination || t('asDirected')
    : booking.destinationArea || booking.destination || t('asDirected');

  const openPickupNavigation = () => {
    const loc = privateTrip?.pickup || { address: booking.pickupLocation, area: booking.pickupArea || booking.pickupLocation, source: 'manual' as const };
    const url = buildPickupNavigationUrl(loc);
    Linking.openURL(url).catch(() => appAlert(t('error'), t('couldNotOpenMaps'), undefined, { variant: 'warning' }));
  };

  type Spec = { key: string; icon: typeof Car; label: string; value: string };
  const mainSpecs: Spec[] = [
    {
      key: 'type',
      icon: Route,
      label: t('tripType'),
      value: booking.tripType === 'outstation' ? t('outstation') : t('localWithinCity'),
    },
    { key: 'schedule', icon: CalendarDays, label: t('schedule'), value: dateSpanDisplay },
    { key: 'start', icon: Clock, label: t('startTime'), value: booking.estimatedPickupTime || booking.startTime || '-' },
  ];
  const moreSpecs: Spec[] = [];
  if (booking.estimatedReturnTime) {
    moreSpecs.push({ key: 'return', icon: Timer, label: t('estimatedReturnTime'), value: booking.estimatedReturnTime });
  }
  if (booking.tripDirection) {
    moreSpecs.push({
      key: 'direction',
      icon: Repeat,
      label: t('tripDirectionLabel'),
      value: booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption'),
    });
  }
  if (booking.vehicleType) {
    mainSpecs.push({
      key: 'vehicle',
      icon: Car,
      label: t('vehicleTypeLabel'),
      value:
        formatCarModelWithTransmission(booking.carModel, booking.transmission ? (booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')) : '') ??
        `${t(getVehicleLabelKey(booking.vehicleType))}${
          booking.transmission
            ? ` (${booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')})`
            : ''
        }`,
    });
  }
  if (booking.carRegistrationNumber) {
    mainSpecs.push({ key: 'plate', icon: Car, label: t('carNumberLabel'), value: booking.carRegistrationNumber });
  }
  if (booking.distanceKm) {
    moreSpecs.push({ key: 'distance', icon: Navigation, label: t('roadDistanceLabel'), value: `${booking.distanceKm} km` });
  }

  const foodText = booking.foodArrangement
    ? booking.foodArrangement === 'allowance'
      ? `${t('foodAllowance')}: ${formatCurrency(booking.foodAllowanceAmount || 0)}${booking.daysCount && booking.daysCount > 1 ? ` ${t('daysBracket', { count: booking.daysCount })}` : ''}`
      : booking.foodArrangement === 'provided_by_customer'
      ? t('foodIncludedZero')
      : t('foodSelf')
    : null;
  const foodProvided = booking.foodArrangement === 'provided_by_customer';

  const customerName = booking.customerSummary?.name || booking.customerName || t('customerLabel');
  const showBottomBar = !isLiveTrip && !isExpired;

  const renderSpecs = (specs: Spec[]) => (
    <View style={styles.specGrid}>
            {specs.map(spec => {
              const SpecIcon = spec.icon;
              return (
                <View key={spec.key} style={[styles.specCell, { backgroundColor: colors.surfaceSunken }]}>
                  <View style={styles.specLabelRow}>
                    <SpecIcon size={14} color={colors.textSecondary} />
                    <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{spec.label}</Text>
                  </View>
                  <Text style={[styles.specValue, { color: colors.textPrimary }]}>{spec.value}</Text>
                </View>
              );
            })}
          </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: showBottomBar ? theme.spacing.lg : theme.spacing.lg + insets.bottom },
        ]}
      >
        {/* THE DECISION: what I earn, when, where, which car and for whom */}
        <AppCard variant="elevated" padding="md" style={styles.card} testID="request-summary">
          <View style={styles.payoutTop}>
            <Text style={[styles.payoutLabel, { color: colors.textSecondary }]}>
              {`${t('rdYouReceive')} · ${booking.agreedPrice ? t('agreedPrice') : t('indicativePrice')}`}
            </Text>
            <StatusBadge status={booking.status} booking={booking} size="sm" />
          </View>
          <Text style={[styles.rateValue, { color: colors.textPrimary }]}>{formatCurrency(tripFare)}</Text>
          {tripFare > 0 ? (
            <Text style={[styles.payoutSplit, { color: colors.successSoftText, backgroundColor: colors.successSoft }]}>
              {t('rdPayoutSplit', {
                advance: formatCurrency(depositSplit.driverSettlementAdvance),
                balance: formatCurrency(directBalance),
              })}
            </Text>
          ) : null}
          {isActionable && tripFare > 0 ? (
            <Text style={[styles.payoutExplain, { color: colors.textSecondary }]}>{t('s2AdvanceExplain')}</Text>
          ) : null}
          {isOfferPending && currentOffer && (
            <View style={[styles.offerBanner, { backgroundColor: colors.warningSoft }]}>
              <View style={styles.offerHeaderRow}>
                <MessageSquare size={16} color={colors.warningSoftText} />
                <Text style={[styles.offerTitle, { color: colors.warningSoftText }]}>
                  {getBookingFixedAddonsTotal(booking) > 0
                    ? `${t('pendingWageOffer')}: ${formatCurrency(currentOffer.amount)} (${t('estimatedTotalWithAllowances', { total: formatCurrency(computeNegotiatedBookingTotal(booking, currentOffer.amount)) })})`
                    : `${t('pendingOffer')}: ${formatCurrency(currentOffer.amount)}`}
                </Text>
              </View>
              <Text style={[styles.offerSub, { color: colors.warningSoftText }]}>
                {t('pendingOfferBy', { name: currentOffer.proposedBy === 'driver' ? t('you') : t('customerLabel') })}
                {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
              </Text>
            </View>
          )}
          {isExpired ? (
            <View style={[styles.inlineNotice, { backgroundColor: colors.neutralSoft }]}>
              <Clock size={16} color={colors.neutralSoftText} />
              <Text style={[styles.inlineNoticeText, { color: colors.neutralSoftText }]}>
                {t('bookingExpiredNotice')}
              </Text>
            </View>
          ) : !isActionable && !isLiveTrip ? (
            <View style={[styles.inlineNotice, { backgroundColor: colors.warningSoft }]}>
              <AlertCircle size={16} color={colors.warningSoftText} />
              <Text style={[styles.inlineNoticeText, { color: colors.warningSoftText }]}>
                {t('bookingNoLongerAwaiting')}
              </Text>
            </View>
          ) : null}

          <View style={[styles.customerBlock, { borderTopColor: colors.borderSubtle }]}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{customerName}</Text>
            <FleetPartnerBadge booking={booking} />
            <CustomerTrustBadges customer={booking.customerSummary} reputation={customerRep} />
          </View>

          <View style={[styles.routeBlock, { backgroundColor: colors.surfaceSunken }]}>
            <View style={styles.routeItem}>
              <View style={styles.routeIconCol}>
                <CircleDot size={18} color={colors.success} />
                <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
              </View>
              <View style={styles.routeTextCol}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{resolvedPickup.address}</Text>
              </View>
            </View>

            {resolvedStops.map((stop, idx) => (
              <View key={`req-stop-${idx}`} style={styles.routeItem}>
                <View style={styles.routeIconCol}>
                  <View style={[styles.stopMarker, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
                    <Text style={[styles.stopMarkerText, { color: colors.warningSoftText }]}>{idx + 1}</Text>
                  </View>
                  <View style={[styles.routeLine, { backgroundColor: colors.borderStrong }]} />
                </View>
                <View style={styles.routeTextCol}>
                  <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                    {t('intermediateStopLabel', { index: idx + 1 })}
                  </Text>
                  <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                    {canViewExact ? stop.address : stop.area}
                  </Text>
                </View>
              </View>
            ))}

            <View style={styles.routeItem}>
              <View style={styles.routeIconCol}>
                <MapPin size={18} color={colors.danger} />
              </View>
              <View style={styles.routeTextColLast}>
                <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}</Text>
                <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{resolvedDestAddress}</Text>
              </View>
            </View>
          </View>

          {canViewExact ? (
            (privateTrip?.pickup || booking.pickupLocation) ? (
              <PrimaryButton
                title={t('navigateToPickupBtn')}
                icon={Navigation}
                variant="outline"
                size="md"
                fullWidth
                onPress={openPickupNavigation}
                style={styles.navBtn}
              />
            ) : null
          ) : (
            <View style={[styles.privacyNote, { backgroundColor: colors.infoSoft }]}>
              <Lock size={16} color={colors.infoSoftText} />
              <Text style={[styles.privacyNoteText, { color: colors.infoSoftText }]}>{t('pickupPrivacyNotice')}</Text>
              <ShieldCheck size={16} color={colors.infoSoftText} />
            </View>
          )}

          {renderSpecs(mainSpecs)}
        </AppCard>

        {/* Feature 4: Guardian Mode / Unaccompanied Car Drop Summary (read-only, zero Drop-Off OTP) */}
        {booking.bookingMode && booking.bookingMode !== 'self' && (
          <AppCard variant="outlined" padding="md" style={styles.card}>
            <Text style={[styles.sectionTitleInline, { color: colors.textPrimary, marginBottom: 4 }]}>
              {booking.bookingMode === 'guardian'
                ? t('modeGuardianBadgeTitle')
                : t('modeCarDropBadgeTitle')}
            </Text>
            {booking.bookingMode === 'guardian' && booking.guardianDetails ? (
              <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                {t('modeGuardianDriverSummary', { name: booking.guardianDetails.passengerName })}
                {booking.guardianDetails.pickupNote ? `\n${booking.guardianDetails.pickupNote}` : ''}
              </Text>
            ) : null}
            {booking.bookingMode === 'car_drop' && booking.carDropDetails ? (
              <View style={{ gap: 4 }}>
                <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                  {booking.carDropDetails.dropoffHandoverType === 'receiver'
                    ? t('modeCarDropReceiverSummary', { name: booking.carDropDetails.receiverName || '' })
                    : t('modeCarDropParkSummary', { note: booking.carDropDetails.parkingInstructions || '' })}
                </Text>
                <Text style={[styles.ratingText, { color: colors.textPrimary, fontWeight: '600' }]}>
                  {`${t('modeReturnTravelLabel')}: ${booking.carDropDetails.returnTravelAllowanceNote}${
                    booking.carDropDetails.returnAllowanceAmount ? ` (${formatCurrency(booking.carDropDetails.returnAllowanceAmount)})` : ''
                  }`}
                </Text>
              </View>
            ) : null}
          </AppCard>
        )}

        {booking.haltAgreement ? (
          <CollapsibleCard title={t('rdHaltTitle')} summary={t('rdHaltSummary')} icon={Route} style={styles.card} testID="request-halt">
            <OutstationHaltCard
              mode="readonly"
              agreement={booking.haltAgreement}
              isMultiDay={Boolean(isMultiDay)}
              locked={isHaltAgreementLocked(booking)}
              foodAllowancePerDay={booking.rateCardSnapshot?.foodAllowancePerDay}
            />
          </CollapsibleCard>
        ) : null}

        {moreSpecs.length > 0 || foodText ? (
          <CollapsibleCard title={t('rdMoreDetails')} icon={Car} style={styles.card} testID="request-more-details">
            {renderSpecs(moreSpecs)}
            {foodText ? (
              <View
                style={[
                  styles.foodRow,
                  { backgroundColor: foodProvided ? colors.successSoft : colors.surfaceSunken },
                ]}
              >
                <Utensils size={16} color={foodProvided ? colors.successSoftText : colors.textSecondary} />
                <Text style={[styles.foodLabel, { color: foodProvided ? colors.successSoftText : colors.textSecondary }]}>
                  {t('foodArrangement')}
                </Text>
                <Text
                  style={[styles.foodValue, { color: foodProvided ? colors.successSoftText : colors.textPrimary }]}
                >
                  {foodText}
                </Text>
              </View>
            ) : null}
          </CollapsibleCard>
        ) : null}

        <CollapsibleCard
          title={t('rdFareBreakdown')}
          value={formatCurrency(tripFare)}
          icon={Wallet}
          style={styles.card}
          testID="request-fare"
        >
          <FareBreakdownRows
            t={t}
            colors={{
              textPrimary: colors.textPrimary,
              textSecondary: colors.textSecondary,
              primary: colors.primary,
              border: colors.border,
            }}
            baseDriverWage={booking.baseDriverWage}
            agreedDriverWage={booking.agreedDriverWage}
            vehicleType={booking.vehicleType}
            vehicleMultiplier={
              booking.vehicleType
                ? getVehicleMultiplier(booking.vehicleType, booking.rateCardSnapshot)
                : undefined
            }
            overtimeHours={booking.overtimeHours}
            overtimeAmount={booking.overtimeAmount}
            extraHourRate={booking.rateCardSnapshot?.extraHourRate}
            nightCount={booking.nightCount}
            nightAllowanceAmount={booking.nightAllowanceAmount}
            returnTransitAmount={booking.returnTransitAmount}
            distanceSurchargeAmount={booking.distanceSurchargeAmount}
            foodArrangement={booking.foodArrangement}
            foodAllowanceAmount={booking.foodAllowanceAmount}
          />

          {tripFare > 0 ? (
            <UpfrontPaymentBreakdown
              t={t}
              audience="driver"
              tripFare={tripFare}
              {...depositSplit}
              balanceToDriver={directBalance}
            />
          ) : null}
        </CollapsibleCard>

        {customerRep ? (
          <CollapsibleCard title={t('customerProfile')} icon={UserCheck} style={styles.card} testID="request-customer">
            <CustomerReputationBadge summary={customerRep} showTags />
          </CollapsibleCard>
        ) : null}

        {isActionable && (
          <TermsConsentRow
            checked={termsAccepted}
            onChange={(next) => {
              setTermsAccepted(next);
              setConsentMissed(false);
            }}
            style={styles.termsConsentCard}
            testID="driver-request-terms-consent"
          />
        )}

        {/* LIVE TRIP HANDOFF */}
        {isLiveTrip && (
          <AppCard variant="tinted" padding="md" style={styles.card}>
            <View style={styles.liveRow}>
              <IconBadge icon={ShieldCheck} tone="primary" size="md" />
              <View style={styles.liveTextCol}>
                <Text style={[styles.liveTitle, { color: colors.textPrimary }]}>
                  {booking.status === 'accepted' ? t('tripConfirmedAcceptedTitle') : t('tripInProgressTitle')}
                </Text>
                <Text style={[styles.liveSub, { color: colors.textSecondary }]}>
                  {booking.status === 'accepted'
                    ? (booking.startConfirmation?.status === 'pending'
                        ? t('arrivalRequestPendingNote')
                        : t('exactPickupUnlockedNote'))
                    : t('tripInProgressOpenControlsNote')}
                </Text>
              </View>
            </View>
            <PrimaryButton
              title={t('openFullTripControlsBtn')}
              onPress={() => navigation.replace('DriverBookingDetails', { bookingId: booking.id })}
              fullWidth
              style={styles.liveBtn}
            />
            <PrimaryButton
              title={chatEntryLabel}
              icon={MessageCircle}
              variant="ghost"
              fullWidth
              onPress={() => setShowChat(true)}
            />
          </AppCard>
        )}
      </ScrollView>

      {/* PINNED ACTION BAR */}
      {showBottomBar && (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.borderSubtle,
              paddingBottom: theme.spacing.sm + insets.bottom,
            },
          ]}
        >
          {isActionable && !termsAccepted ? (
            <Text
              style={[
                styles.consentHint,
                consentMissed
                  ? { color: colors.dangerSoftText, backgroundColor: colors.dangerSoft }
                  : { color: colors.textSecondary },
              ]}
              accessibilityLiveRegion="polite"
              testID="accept-consent-hint"
            >
              {t('termsConsentRequiredBody')}
            </Text>
          ) : null}
          {/* Tappable without the tick only to point at it: handleAction never accepts without consent. */}
          <PrimaryButton
            title={t('rdAcceptRequest')}
            onPress={() => handleAction('accepted')}
            disabled={!isActionable || actionLoading}
            loading={actionLoading}
            variant={termsAccepted ? 'primary' : 'secondary'}
            fullWidth
            testID="accept-request"
          />
          <View style={styles.bottomRow}>
            <PrimaryButton
              title={isOfferPending ? t('respondToOffer') : chatEntryLabel}
              icon={getChatEntryButtonMode(chatStatus) === 'negotiate' ? MessageSquare : MessageCircle}
              variant="secondary"
              onPress={() => setShowChat(true)}
              style={styles.bottomHalf}
              textStyle={styles.bottomActionLabel}
            />
            <TouchableOpacity
              style={[
                styles.declineBtn,
                { borderColor: colors.danger, opacity: !isActionable || actionLoading ? 0.5 : 1 },
              ]}
              onPress={confirmDecline}
              testID="decline-request"
              disabled={!isActionable || actionLoading}
              accessibilityRole="button"
              accessibilityLabel={t('declineOffer')}
            >
              <Text style={[styles.declineText, { color: colors.danger }]}>
                {t('declineOffer')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="driver"
        currentUserName={t('driverLabel')}
        onOpenTripControls={() => {
          setShowChat(false);
          navigation.replace('DriverBookingDetails', { bookingId: booking.id });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  centerText: { marginTop: theme.spacing.sm, ...theme.typography.bodyMd },
  errorText: { ...theme.typography.bodyLg, textAlign: 'center', marginTop: theme.spacing.md },
  errorBtn: { marginTop: theme.spacing.lg },
  backBtn: { marginTop: theme.spacing.sm },
  payoutExplain: { ...theme.typography.small, marginTop: theme.spacing.xs },
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  name: { ...theme.typography.subheading },
  ratingText: { ...theme.typography.small, fontVariant: ['tabular-nums'] },
  inlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.md,
  },
  inlineNoticeText: { ...theme.typography.small, flex: 1, fontWeight: '600' },
  sectionTitleInline: { ...theme.typography.subheading, flexShrink: 1 },
  routeBlock: { borderRadius: theme.radii.md, padding: theme.spacing.md },
  routeItem: { flexDirection: 'row', alignItems: 'flex-start' },
  routeIconCol: { width: 24, alignItems: 'center', marginRight: theme.spacing.sm },
  routeLine: { width: 2, flex: 1, minHeight: 20, marginVertical: theme.spacing.xxs },
  stopMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopMarkerText: { ...theme.typography.micro },
  routeTextCol: { flex: 1, paddingBottom: theme.spacing.md },
  routeTextColLast: { flex: 1 },
  routeLabel: { ...theme.typography.micro, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: theme.spacing.xxs },
  routeAddress: { ...theme.typography.bodyMd, fontWeight: '600' },
  navBtn: { marginTop: theme.spacing.sm },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.md,
    marginTop: theme.spacing.sm,
  },
  privacyNoteText: { ...theme.typography.small, flex: 1 },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: theme.spacing.md },
  specCell: {
    width: '48.5%',
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  specLabelRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.xxs },
  specLabel: { ...theme.typography.micro, flex: 1, flexShrink: 1 },
  specValue: { ...theme.typography.bodyMd, fontWeight: '600' },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm,
  },
  foodLabel: { ...theme.typography.small, flexShrink: 1, maxWidth: '48%' },
  foodValue: { ...theme.typography.small, fontWeight: '600', flex: 1, flexShrink: 1, textAlign: 'right' },
  rateValue: { ...theme.typography.display, ...theme.tabularNums, marginTop: theme.spacing.xs },
  payoutTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.xs },
  payoutLabel: { ...theme.typography.label, flexShrink: 1 },
  payoutSplit: {
    ...theme.typography.label,
    ...theme.tabularNums,
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    padding: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  customerBlock: { borderTopWidth: StyleSheet.hairlineWidth, marginVertical: theme.spacing.md, paddingTop: theme.spacing.md },
  consentHint: { ...theme.typography.small, borderRadius: theme.radii.md, overflow: 'hidden', padding: theme.spacing.xs },
  offerBanner: { borderRadius: theme.radii.md, padding: theme.spacing.sm, marginTop: theme.spacing.sm },
  offerHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  offerTitle: { ...theme.typography.bodyMd, fontWeight: '700', flex: 1, fontVariant: ['tabular-nums'] },
  offerSub: { ...theme.typography.small, marginTop: theme.spacing.xs, marginLeft: 24 },
  liveRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  liveTextCol: { flex: 1 },
  liveTitle: { ...theme.typography.subheading },
  liveSub: { ...theme.typography.small, marginTop: theme.spacing.xxs },
  liveBtn: { marginBottom: theme.spacing.xs },
  termsConsentCard: { marginBottom: theme.spacing.md },
  bottomBar: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.sm,
  },
  bottomRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: theme.spacing.sm },
  bottomHalf: { flexGrow: 1.7, flexShrink: 1, flexBasis: 190, paddingHorizontal: theme.spacing.sm },
  bottomActionLabel: { fontSize: 14 },
  declineBtn: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 110,
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  declineText: { ...theme.typography.label, fontWeight: '700', textAlign: 'center' },
});
