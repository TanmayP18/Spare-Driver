import React, { useEffect, useState } from 'react';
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
  Star,
  Timer,
  User,
  Utensils,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import { formatRating } from '../../utils/formatters';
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
import { OUTSTATION_UNLOCK_REQUIRED } from '../../services/outstationGateService';
import { CustomerReputationSummary } from '../../types';
import { buildPickupNavigationUrl, canViewExactTripLocation, manualLocation } from '../../utils/locationUtils';
import { AppCard } from '../../components/AppCard';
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

export const RequestDetails = ({ route, navigation }: any) => {
  const bookingId =
    route.params?.requestId ||
    route.params?.bookingId ||
    route.params?.id ||
    route.params?.booking?.id;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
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
    const db = getFirestore();

    const unsub = onSnapshot(
      doc(db, 'bookings', bookingId),
      async (docSnap) => {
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
                .then(setCustomerRep)
                .catch(() => {});
            } catch (custErr) {
              console.warn('Customer profile hydration skipped:', custErr);
            }
          }

          if (canViewExactTripLocation(b, 'driver')) {
            try {
              const priv = await BookingService.getPrivateTripDetails(b.id);
              if (priv) setPrivateTrip(priv);
            } catch (privErr) {
              console.warn('Private trip load notice:', privErr);
            }
          } else {
            setPrivateTrip(null);
          }

          setBooking(b);
          setError(null);
        } catch (err) {
          console.error('Error hydrating request:', err);
          setError(t('bookingNotFound'));
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore listen error:', err);
        setError(t('bookingNotFound'));
        setLoading(false);
      }
    );

    return () => unsub();
  }, [bookingId]);

  const handleAction = async (status: 'accepted' | 'rejected') => {
    if (actionLoading) return;
    if (status === 'accepted' && !termsAccepted) {
      appAlert(t('termsConsentRequiredTitle'), t('termsConsentRequiredBody'), undefined, { variant: 'warning' });
      return;
    }
    setActionLoading(true);
    try {
      if (!booking || (booking.status !== 'requested' && booking.status !== 'negotiating')) {
        throw new Error(t('bookingNoLongerAwaiting'));
      }
      if (status === 'accepted') {
        await recordTermsConsent('driver_accept', bookingId);
        await BookingService.acceptBookingViaServer(bookingId);
        appAlert(t('success'), t('tripAcceptedStandardMsg'), [
          { text: t('openTripActionsBtn'), onPress: () => navigation.replace('DriverBookingDetails', { bookingId }) },
        ], { variant: 'success' });
      } else {
        await BookingService.updateStatus(bookingId, status);
        appAlert(t('success'), t('bookingRequestUpdatedMsg', { status }), [
          { text: t('ok'), onPress: () => navigation.goBack() },
        ], { variant: 'success' });
      }
    } catch (e: any) {
      const message = e?.code === OUTSTATION_UNLOCK_REQUIRED ? t('ogAcceptLocked') : e.message;
      appAlert(t('error'), message || t('failedUpdateBookingStatus'), undefined, { variant: 'danger' });
    } finally {
      setActionLoading(false);
    }
  };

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
        <PrimaryButton title={t('back')} onPress={() => navigation.goBack()} style={styles.errorBtn} />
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

  const specs: { key: string; icon: typeof Car; label: string; value: string }[] = [
    {
      key: 'type',
      icon: Route,
      label: t('tripType'),
      value: booking.tripType === 'outstation' ? t('outstation') : t('localWithinCity'),
    },
    { key: 'schedule', icon: CalendarDays, label: t('schedule'), value: dateSpanDisplay },
    { key: 'start', icon: Clock, label: t('startTime'), value: booking.estimatedPickupTime || booking.startTime || '-' },
  ];
  if (booking.estimatedReturnTime) {
    specs.push({ key: 'return', icon: Timer, label: t('estimatedReturnTime'), value: booking.estimatedReturnTime });
  }
  if (booking.tripDirection) {
    specs.push({
      key: 'direction',
      icon: Repeat,
      label: t('tripDirectionLabel'),
      value: booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption'),
    });
  }
  if (booking.vehicleType) {
    specs.push({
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
    specs.push({ key: 'plate', icon: Car, label: t('carNumberLabel'), value: booking.carRegistrationNumber });
  }
  if (booking.distanceKm) {
    specs.push({ key: 'distance', icon: Navigation, label: t('roadDistanceLabel'), value: `${booking.distanceKm} km` });
  }

  const foodText = booking.foodArrangement
    ? booking.foodArrangement === 'allowance'
      ? `${t('foodAllowance')}: ₹${booking.foodAllowanceAmount || 0}${booking.daysCount && booking.daysCount > 1 ? ` ${t('daysBracket', { count: booking.daysCount })}` : ''}`
      : booking.foodArrangement === 'provided_by_customer'
      ? t('foodIncludedZero')
      : t('foodSelf')
    : null;
  const foodProvided = booking.foodArrangement === 'provided_by_customer';

  const customerName = booking.customerSummary?.name || booking.customerName || t('customerLabel');
  const showBottomBar = !isLiveTrip && !isExpired;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: showBottomBar ? theme.spacing.lg : theme.spacing.lg + insets.bottom },
        ]}
      >
        {/* STATUS + CUSTOMER */}
        <AppCard variant="elevated" padding="md" style={styles.card}>
          <View style={styles.customerRow}>
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
              <User size={22} color={colors.primarySoftText} />
            </View>
            <View style={styles.customerInfo}>
              <Text style={[styles.overline, { color: colors.textSecondary }]}>{t('customerProfile')}</Text>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>{customerName}</Text>
              <View style={styles.ratingRow}>
                {customerRep ? (
                  <CustomerReputationBadge summary={customerRep} showTags />
                ) : (
                  <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
                    {t('newCustomerLabel')}
                  </Text>
                )}
              </View>
            </View>
            <StatusBadge status={booking.status} booking={booking} size="sm" />
          </View>
          <FleetPartnerBadge booking={booking} />
          <CustomerTrustBadges customer={booking.customerSummary} reputation={customerRep} />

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
        </AppCard>

        {/* MASKED ROUTE TIMELINE */}
        <AppCard variant="elevated" padding="md" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('tripSummary')}</Text>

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

          {/* SPECS GRID */}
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
                    booking.carDropDetails.returnAllowanceAmount ? ` (₹${booking.carDropDetails.returnAllowanceAmount})` : ''
                  }`}
                </Text>
              </View>
            ) : null}
          </AppCard>
        )}

        {/* Feature 7: Upfront Outstation & Halt Agreement (read-only) */}
        {booking.haltAgreement && (
          <OutstationHaltCard
            mode="readonly"
            agreement={booking.haltAgreement}
            isMultiDay={Boolean(isMultiDay)}
            locked={isHaltAgreementLocked(booking)}
            foodAllowancePerDay={booking.rateCardSnapshot?.foodAllowancePerDay}
            style={styles.card}
          />
        )}

        {/* PRICING & NEGOTIATION */}
        <AppCard variant="elevated" padding="md" style={styles.card}>
          <View style={styles.priceHeader}>
            <Text style={[styles.sectionTitleInline, { color: colors.textPrimary }]}>{t('agreedPrice')}</Text>
            <View
              style={[
                styles.priceBadge,
                { backgroundColor: booking.agreedPrice ? colors.successSoft : colors.primarySoft },
              ]}
            >
              <Text
                style={[
                  styles.priceBadgeText,
                  { color: booking.agreedPrice ? colors.successSoftText : colors.primarySoftText },
                ]}
              >
                {booking.agreedPrice ? t('agreedPrice') : t('indicativePrice')}
              </Text>
            </View>
          </View>

          <Text style={[styles.rateValue, { color: colors.textPrimary }]}>
            {formatCurrency(tripFare)}
          </Text>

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
              balanceToDriver={Math.max(0, tripFare - depositSplit.driverSettlementAdvance)}
            />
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
        </AppCard>

        {isActionable && (
          <TermsConsentRow
            checked={termsAccepted}
            onChange={setTermsAccepted}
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
          <PrimaryButton
            title={t('acceptOffer')}
            onPress={() => handleAction('accepted')}
            disabled={!isActionable || actionLoading || !termsAccepted}
            loading={actionLoading}
            fullWidth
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
              onPress={() => handleAction('rejected')}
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
  content: { padding: theme.spacing.md },
  card: { marginBottom: theme.spacing.md },
  customerRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  customerInfo: { flex: 1, minWidth: 0 },
  overline: { ...theme.typography.micro, textTransform: 'uppercase', letterSpacing: 0.4 },
  name: { ...theme.typography.subheading },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xxs },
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
  sectionTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },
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
  stopMarkerText: { fontSize: 11, fontWeight: '700' },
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
  priceHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  priceBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    flexShrink: 1,
    alignSelf: 'flex-start',
  },
  priceBadgeText: { ...theme.typography.micro, fontWeight: '700' },
  rateValue: { ...theme.typography.title, fontVariant: ['tabular-nums'], marginVertical: theme.spacing.xs },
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
