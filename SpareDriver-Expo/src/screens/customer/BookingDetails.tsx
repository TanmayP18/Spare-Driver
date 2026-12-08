import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Linking, Modal, TextInput } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { RazorpayCheckoutModal } from '../../components/RazorpayCheckoutModal';
import { TripMapView } from '../../components/TripMapView';
import { FareBreakdownRows, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import {
  computeNegotiatedBookingTotal,
  formatCurrency,
  getBookingFixedAddonsTotal,
  getVehicleMultiplier,
  resolveEscrowTerms,
} from '../../utils/pricingUtils';
import { evaluateCancellationRefundPolicy } from '../../utils/bookingStateMachine';
import { isValidCoordinate, manualLocation, mapsUrlFor } from '../../utils/locationUtils';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const BookingDetails = ({ route, navigation }: any) => {
  const bookingId =
    route.params?.bookingId ||
    route.params?.id ||
    route.params?.requestId ||
    route.params?.booking?.id;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showMidTripCancelModal, setShowMidTripCancelModal] = useState(false);
  const [midTripCancelMode, setMidTripCancelMode] = useState<'routine' | 'safety'>('routine');
  const [midTripReasonInput, setMidTripReasonInput] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    if (route.params?.autoOpenChat) {
      setShowChat(true);
    }
  }, [route.params?.autoOpenChat]);

  useEffect(() => {
    if (!bookingId) {
      setError(t('bookingNotFound') || 'Booking request could not be found.');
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
          setError(t('bookingNotFound') || 'This booking could not be found or has been removed.');
          setLoading(false);
          return;
        }

        try {
          const b = docSnap.data() as Booking;
          b.id = docSnap.id;

          if (b.driverId) {
            try {
              const driver = await DriverService.getDriverById(b.driverId);
              if (driver) {
                b.driverSummary = { ...driver, phone: driver.phone };
              }
            } catch (driverErr) {
              console.warn('Driver profile hydration skipped:', driverErr);
            }
          }

          if (b.hasPrivateTripDetails) {
            try {
              const priv = await BookingService.getPrivateTripDetails(b.id);
              setPrivateTrip(priv || null);
            } catch (privErr) {
              console.warn('Private trip load notice:', privErr);
            }
          } else {
            setPrivateTrip(null);
          }

          setBooking(b);
          setError(null);
        } catch (err: any) {
          console.error('Error hydrating booking doc:', err);
          setError(t('failedProcessBooking'));
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore onSnapshot error for booking:', err);
        setError(t('unableLoadBookingNetwork'));
        setLoading(false);
      }
    );

    return () => unsub();
  }, [bookingId]);

  useEffect(() => {
    if (booking?.status !== 'awaiting_confirmation_payment') return;
    setNowTick(Date.now());
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, [booking?.status]);

  const handleCustomerCancel = () => {
    let confirmMsg = t('cancelConfirmation') || 'Are you sure you want to cancel this booking?';
    if (
      booking &&
      booking.status === 'accepted' &&
      (booking.confirmationDepositAmount || booking.escrowStatus === 'held')
    ) {
      const terms = resolveEscrowTerms(booking.rateCardSnapshot);
      const depositAmt = booking.confirmationDepositAmount ?? terms.confirmationDepositAmount;
      const preview = evaluateCancellationRefundPolicy(booking, 'customer', new Date().toISOString());
      if (preview.refundAmount > 0) {
        confirmMsg = t('cancelRefundPreviewFull', { amount: preview.refundAmount });
      } else {
        confirmMsg = t('cancelRefundPreviewForfeit', {
          deposit: depositAmt,
          hours: terms.freeCancellationHours,
          driverShare: preview.driverCompensationAmount,
          fee: preview.platformFeeRetained,
        });
      }
    }

    Alert.alert(t('cancelBooking'), confirmMsg, [
      { text: t('no'), style: 'cancel' },
      {
        text: t('yesCancel'),
        style: 'destructive',
        onPress: async () => {
          if (!bookingId) return;
          setActionLoading(true);
          try {
            await BookingService.updateStatus(bookingId, 'cancelled_by_customer');
          } catch (e: any) {
            Alert.alert(t('error'), e.message || t('failedCancelBooking'));
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleConfirmCarryoverCredit = async () => {
    if (!booking || !booking.carriedOverFromBookingId || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.confirmBookingDepositPayment(booking.id, {
        paymentMode: 'replacement_credit_carryover',
        paymentId: `credit_${booking.carriedOverFromBookingId}`,
        carriedOverFromBookingId: booking.carriedOverFromBookingId,
      });
      Alert.alert(t('success'), t('depositConfirmedTitle'));
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedProcessBooking'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRazorpaySuccess = async (paymentId: string) => {
    setShowRazorpayModal(false);
    if (!booking || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.confirmBookingDepositPayment(booking.id, {
        paymentMode: 'razorpay_test_demo',
        paymentId,
      });
      Alert.alert(t('success'), t('depositConfirmedTitle'));
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedProcessBooking'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitMidTripCancel = async () => {
    if (!bookingId || actionLoading) return;
    const trimmed = midTripReasonInput.trim();
    if (midTripCancelMode === 'routine' && trimmed.length < 5) {
      Alert.alert(t('error'), t('midTripReasonMin5Error'));
      return;
    }
    if (midTripCancelMode === 'safety' && trimmed.length < 10) {
      Alert.alert(t('error'), t('midTripEscalationMin10Error'));
      return;
    }

    setActionLoading(true);
    try {
      if (midTripCancelMode === 'routine') {
        await BookingService.requestMidTripCancel(bookingId, trimmed);
        setShowMidTripCancelModal(false);
        setMidTripReasonInput('');
        Alert.alert(t('earlyEndRequestedBannerTitle'), t('earlyEndRequestedCustomerDesc'));
      } else {
        await BookingService.escalateAndCancelMidTrip(bookingId, trimmed);
        setShowMidTripCancelModal(false);
        setMidTripReasonInput('');
        Alert.alert(t('safetyEscalationOption'), t('safetyEscalationCancelledDesc'));
      }
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedCancelBooking'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmTripStart = async () => {
    if (!bookingId || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.confirmTripStart(bookingId);
      Alert.alert(
        t('tripStartedTitle') || 'Trip Started',
        t('tripStartedMessage') || 'Have a safe journey! The trip is now in progress.'
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedConfirmTripStart'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSafetyConcern = () => {
    if (!bookingId || actionLoading) return;
    Alert.alert(
      t('reportSafetyConcernTitle') || 'Report Safety Concern',
      t('safetyConcernPrompt') || 'Are you experiencing a safety concern or is the driver not at your location? Trip start will be halted.',
      [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('haltStart') || 'Halt Trip Start',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await BookingService.reportSafetyConcern(
                bookingId,
                t('safetyConcernDefaultDetails')
              );
              Alert.alert(
                t('safetyConcernReportedTitle'),
                t('safetyConcernReportedMessage')
              );
            } catch (e: any) {
              Alert.alert(t('error'), e.message || t('failedReportSafetyConcern'));
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmTripCompletion = async () => {
    if (!bookingId || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.confirmTripCompletion(bookingId);
      Alert.alert(
        t('tripCompletedTitle') || 'Trip Completed!',
        t('tripCompletedPrompt') || 'Thank you for riding with Spare Driver! Please take a moment to rate and review your driver.',
        [
          {
            text: t('rateAndReview') || 'Rate & Review',
            onPress: () => handleWriteReview(),
          },
          { text: t('later') || 'Later', style: 'cancel' },
        ]
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedConfirmTripCompletion'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleWriteReview = () => {
    navigation.navigate('WriteReview', { booking });
  };

  const handleReport = () => {
    navigation.navigate('ReportUser', { reportedUserId: booking?.driverId });
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>{t('loading')}</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorTitle, { color: colors.danger }]}>{t('error')}</Text>
        <Text style={[styles.errorSubtext, { color: colors.textSecondary }]}>{error || t('bookingNotFound')}</Text>
        <PrimaryButton
          title={t('back')}
          onPress={() => navigation.goBack()}
          style={{ marginTop: 20, width: 160 }}
        />
      </View>
    );
  }

  const isMultiDay = booking.isMultiDay || (booking.startDate && booking.endDate && booking.startDate !== booking.endDate);
  const dateSpanDisplay = isMultiDay && booking.endDate && booking.endDate !== booking.date
    ? `${booking.date} - ${booking.endDate} (${booking.daysCount || 2} ${t('daysCount') || 'Days'})`
    : `${booking.date} (1 ${t('day') || 'Day'})`;

  const currentOffer = booking.currentOffer;
  const isOfferPending = currentOffer && currentOffer.status === 'pending';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* HEADER CARD */}
      <BaseCard style={styles.headerCard}>
        <View style={styles.statusRow}>
          <StatusBadge status={booking.status} booking={booking} />
          <Text style={[styles.idText, { color: colors.textSecondary }]}>#{booking.id.substring(0, 8)}</Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 8 }}>
          <Avatar
            name={booking.driverSummary?.name || t('driverLabel')}
            initials={booking.driverSummary?.initials}
            photoUrl={booking.driverSummary?.photoUrl}
            size={52}
            style={{ marginRight: 12 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.driverName, { color: colors.textPrimary, marginBottom: 2 }]}>
              {booking.driverSummary?.name || t('driverAssignedLabel')}
            </Text>
            <Text style={[styles.tripTypeText, { color: colors.primary }]}>
              {booking.tripType === 'outstation' ? `🚗 ${t('outstation')}` : `🏙️ ${t('localWithinCity')}`}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('schedule')}:</Text>
          <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{dateSpanDisplay}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('startTime')}:</Text>
          <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.estimatedPickupTime || booking.startTime}</Text>
        </View>

        {booking.estimatedReturnTime ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('estimatedReturnTime')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.estimatedReturnTime}</Text>
          </View>
        ) : null}

        {booking.tripDirection ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('tripDirectionLabel')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              {booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption')}
            </Text>
          </View>
        ) : null}

        {booking.vehicleType ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('vehicleTypeLabel')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              {t(getVehicleLabelKey(booking.vehicleType))}
              {booking.transmission
                ? ` (${booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')})`
                : ''}
            </Text>
          </View>
        ) : null}

        {/* DEDICATED ROUTE / LOCATIONS SECTION */}
        {(() => {
          const resolvedPickup: TripLocation =
            privateTrip?.pickup ||
            manualLocation(booking.pickupArea || booking.pickupLocation, booking.pickupLocation);
          const resolvedStops: TripLocation[] =
            privateTrip?.stops ||
            booking.stops ||
            (booking.stopAreas ? booking.stopAreas.map((a) => manualLocation(a)) : []);
          const resolvedDestination: TripLocation | undefined =
            privateTrip?.destination ||
            (booking.destination
              ? manualLocation(booking.destinationArea || booking.destination, booking.destination)
              : undefined);
          const hasAnyCoords =
            isValidCoordinate(resolvedPickup.lat, resolvedPickup.lng) ||
            isValidCoordinate(resolvedDestination?.lat, resolvedDestination?.lng) ||
            resolvedStops.some((s) => isValidCoordinate(s.lat, s.lng));

          return (
            <>
              <View style={[styles.routeBlock, { backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC', borderColor: colors.border }]}>
                <View style={styles.routeItem}>
                  <View style={styles.routeIconCol}>
                    <View style={[styles.routeDot, { backgroundColor: '#10B981' }]} />
                    <View style={[styles.routeLine, { backgroundColor: colors.border }]} />
                  </View>
                  <View style={styles.routeTextCol}>
                    <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}</Text>
                    <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>{resolvedPickup.address}</Text>
                  </View>
                </View>

                {resolvedStops.map((stop, idx) => (
                  <View key={`cust-stop-${idx}`} style={styles.routeItem}>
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
                    <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                      {resolvedDestination?.address || t('asDirected')}
                    </Text>
                  </View>
                </View>
              </View>

              {hasAnyCoords && (
                <TripMapView
                  pickupLocation={resolvedPickup}
                  stops={resolvedStops}
                  destinationLocation={resolvedDestination}
                  showRadiusCircle={false}
                  height={210}
                  style={{ marginTop: 4, marginBottom: 8 }}
                />
              )}
            </>
          );
        })()}

        {booking.distanceKm ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.distanceKm} km</Text>
          </View>
        ) : null}

        {booking.foodArrangement === 'provided_by_customer' ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('foodArrangement')}:</Text>
            <Text style={[styles.infoValue, { color: '#059669' }]}>{t('foodIncludedZero')}</Text>
          </View>
        ) : booking.foodAllowanceAmount !== undefined && booking.foodAllowanceAmount > 0 ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('foodAllowance')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              ₹{booking.foodAllowanceAmount} {booking.daysCount && booking.daysCount > 1 ? t('daysBracket', { count: booking.daysCount }) : ''}
            </Text>
          </View>
        ) : null}

        {(privateTrip?.pickup || booking.pickupLocation) ? (
          <TouchableOpacity
            style={[styles.mapLink, { borderColor: colors.border }]}
            onPress={() => {
              const url = mapsUrlFor(privateTrip?.pickup || { address: booking.pickupLocation });
              Linking.openURL(url).catch(() => Alert.alert(t('error'), t('couldNotOpenMaps')));
            }}
            accessibilityRole="button"
          >
            <Text style={[styles.mapLinkText, { color: colors.primary }]}>
              📍 {t('openInGoogleMaps')} ({t('pickupLocation')})
            </Text>
          </TouchableOpacity>
        ) : null}

        {(booking.status === 'accepted' ||
          booking.status === 'in_progress' ||
          booking.status === 'completed') &&
          booking.driverSummary?.phone && (
            <View style={[styles.contactBox, { backgroundColor: isDark ? colors.surfaceVariant : '#E0F2FE' }]}>
              <Text style={[styles.contactLabel, { color: isDark ? colors.primary : '#0369A1' }]}>{t('driverContact')}:</Text>
              <Text style={[styles.contactNumber, { color: isDark ? colors.textPrimary : '#0369A1' }]}>{booking.driverSummary.phone}</Text>
            </View>
          )}
      </BaseCard>

      {/* TWO-PARTY TRIP CONFIRMATION CARDS - PROMINENT AT TOP */}
      {booking.status === 'accepted' && booking.startConfirmation?.status === 'pending' && (
        <BaseCard style={[styles.actionBannerCard, { borderColor: colors.primary, backgroundColor: isDark ? colors.surface : '#EFF6FF' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>🚗</Text>
            <Text style={[styles.actionBannerTitle, { color: colors.primary }]}>
              {t('driverHasArrivedTitle') || 'Driver Has Arrived!'}
            </Text>
          </View>
          <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 12 }]}>
            {t('driverStartPrompt') || 'Your driver has arrived at the pickup location and requested to start the trip. Are you in the vehicle and ready to go?'}
          </Text>
          <PrimaryButton
            title={actionLoading ? t('loading') : (t('confirmAndStartTrip') || '✓ Confirm & Start Trip')}
            onPress={handleConfirmTripStart}
            disabled={actionLoading}
            style={{ marginBottom: 10 }}
          />
          <TouchableOpacity
            style={[styles.safetyConcernBtn, { borderColor: colors.danger }]}
            onPress={handleSafetyConcern}
            disabled={actionLoading}
          >
            <Text style={[styles.safetyConcernBtnText, { color: colors.danger }]}>
              {t('reportSafetyConcernBtn') || '⚠️ I have a safety concern / Not with driver'}
            </Text>
          </TouchableOpacity>
        </BaseCard>
      )}

      {booking.status === 'accepted' && booking.startConfirmation?.status === 'safety_concern' && (
        <BaseCard style={[styles.actionBannerCard, { borderColor: colors.danger, backgroundColor: isDark ? colors.surface : '#FEF2F2' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>⚠️</Text>
            <Text style={[styles.actionBannerTitle, { color: colors.danger }]}>
              {t('safetyConcernReportedTitle') || 'Trip Start Paused'}
            </Text>
          </View>
          <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 8 }]}>
            {booking.safetyConcernDetails || booking.startConfirmation?.safetyConcernDetails || t('safetyConcernReportedMessage') || 'Trip start has been paused for safety review. Our support team has been notified.'}
          </Text>
        </BaseCard>
      )}

      {booking.status === 'in_progress' && booking.completionConfirmation?.status === 'pending' && (() => {
        const baseBookingTotal = booking.agreedPrice || booking.estimatedRate || booking.indicativePrice || 0;
        const extrasCharge = booking.completionConfirmation?.tollOrExtraCharges || 0;
        const finalPayable = baseBookingTotal + extrasCharge;
        return (
          <BaseCard style={[styles.actionBannerCard, { borderColor: '#10B981', backgroundColor: isDark ? colors.surface : '#ECFDF5' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontSize: 20, marginRight: 8 }}>🏁</Text>
              <Text style={[styles.actionBannerTitle, { color: '#059669' }]}>
                {t('driverCompletedTitle') || 'Confirm Trip Completion'}
              </Text>
            </View>
            <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 10 }]}>
              {t('driverCompletePrompt') || 'Your driver has marked the trip as completed. Please confirm that you have safely arrived at your destination.'}
            </Text>

            {booking.completionConfirmation?.odometerReading !== undefined ? (
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 }}>
                {t('reportedOdometerLabel')}: {booking.completionConfirmation.odometerReading} km
              </Text>
            ) : null}

            {extrasCharge > 0 ? (
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 }}>
                {t('reportedTollsExtrasLabel')}: {formatCurrency(extrasCharge)}
              </Text>
            ) : null}

            {booking.completionConfirmation?.notes ? (
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic', marginBottom: 8 }}>
                {t('completionNoteDisplayLabel')}: "{booking.completionConfirmation.notes}"
              </Text>
            ) : null}

            <View
              style={[
                styles.payableBox,
                {
                  backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF',
                  borderColor: isDark ? colors.border : '#A7F3D0',
                },
              ]}
            >
              <Text style={[styles.payableTitle, { color: '#059669' }]}>
                {t('finalPayableSummaryTitle')}
              </Text>
              <View style={styles.payableRow}>
                <Text style={[styles.payableLabel, { color: colors.textSecondary }]}>
                  {t('agreedBookingTotalLabel')}:
                </Text>
                <Text style={[styles.payableVal, { color: colors.textPrimary }]}>
                  {formatCurrency(baseBookingTotal)}
                </Text>
              </View>
              <View style={styles.payableRow}>
                <Text style={[styles.payableLabel, { color: colors.textSecondary }]}>
                  {t('reportedTollsExtrasLabel')}:
                </Text>
                <Text style={[styles.payableVal, { color: colors.textPrimary }]}>
                  {formatCurrency(extrasCharge)}
                </Text>
              </View>
              <View style={[styles.payableRow, styles.payableTotalRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.payableTotalLabel, { color: colors.textPrimary }]}>
                  {t('finalPayableTotalLabel')}:
                </Text>
                <Text style={[styles.payableTotalVal, { color: '#059669' }]}>
                  {formatCurrency(finalPayable)}
                </Text>
              </View>
            </View>

            <PrimaryButton
              title={actionLoading ? t('loading') : (t('confirmTripCompleted') || '✓ Confirm Trip Completed')}
              onPress={handleConfirmTripCompletion}
              disabled={actionLoading}
              style={{ backgroundColor: '#10B981', marginBottom: 6 }}
            />
          </BaseCard>
        );
      })()}

      {/* PRICING & NEGOTIATION CARD */}
      <BaseCard style={[styles.priceCard, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border }]}>
        <View style={styles.priceHeader}>
          <Text style={[styles.priceTitle, { color: colors.textPrimary }]}>{t('agreedPrice')}</Text>
          {booking.agreedPrice ? (
            <View style={styles.agreedBadge}>
              <Text style={styles.agreedBadgeText}>{t('agreedPrice')}</Text>
            </View>
          ) : (
            <View style={[styles.indicativeBadge, isDark && { backgroundColor: colors.surfaceVariant }]}>
              <Text style={[styles.indicativeBadgeText, isDark && { color: colors.primary }]}>{t('indicativePrice')}</Text>
            </View>
          )}
        </View>

        <Text style={[styles.priceAmount, { color: colors.primary }]}>
          {formatCurrency(booking.agreedPrice || booking.estimatedRate || booking.indicativePrice || 0)}
        </Text>

        <Text style={[styles.priceDescription, { color: colors.textSecondary }]}>
          {booking.agreedPrice
            ? t('agreedPriceSummaryDesc')
            : t('indicativePriceSummaryDesc')}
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

        {isOfferPending && (
          <View style={[styles.pendingOfferBanner, isDark && { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={[styles.pendingOfferTitle, isDark && { color: colors.primary }]}>
              {getBookingFixedAddonsTotal(booking) > 0
                ? `${t('pendingWageOffer')}: ${formatCurrency(currentOffer.amount)} (${t('estimatedTotalWithAllowances', { total: formatCurrency(computeNegotiatedBookingTotal(booking, currentOffer.amount)) })})`
                : `${t('pendingOffer')}: ${formatCurrency(currentOffer.amount)}`}
            </Text>
            <Text style={[styles.pendingOfferSub, isDark && { color: colors.textSecondary }]}>
              {t('pendingOfferBy', { name: currentOffer.proposedBy === 'customer' ? t('you') : t('driverLabel') })}
              {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.chatButton, { backgroundColor: colors.primary }]}
          onPress={() => setShowChat(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.chatButtonText}>
            💬 {isOfferPending ? (t('respondToOffer') || 'Respond to Price Offer') : (t('chatAndNegotiate') || 'Chat & Negotiate Price')}
          </Text>
        </TouchableOpacity>
      </BaseCard>

      {/* LIFECYCLE ACTION CONTROLS */}
      {booking.status === 'awaiting_confirmation_payment' && (() => {
        const terms = resolveEscrowTerms(booking.rateCardSnapshot);
        const depositAmt = booking.confirmationDepositAmount ?? terms.confirmationDepositAmount;
        const feeAmt = booking.platformFeeAmount ?? terms.platformFeeAmount;
        const driverShare = booking.driverSettlementAmount ?? Math.max(0, depositAmt - feeAmt);
        const agreedTotal = booking.agreedPrice || booking.estimatedRate || booking.indicativePrice || 0;
        const collectRemaining = booking.collectFromCustomerAmount ?? Math.max(0, agreedTotal - depositAmt);
        const expiresMs = booking.paymentDeadlineAt ? Date.parse(booking.paymentDeadlineAt) : NaN;
        const minsLeft = !isNaN(expiresMs) ? Math.max(0, Math.ceil((expiresMs - nowTick) / 60000)) : terms.paymentWindowMinutes;
        const isCarryover = Boolean(booking.carriedOverFromBookingId);

        return (
          <BaseCard
            style={[
              styles.actionBannerCard,
              {
                borderColor: '#D97706',
                backgroundColor: isDark ? colors.surface : '#FFFBEB',
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={[styles.actionBannerTitle, { color: isDark ? colors.warning : '#B45309' }]}>
                💳 {t('awaitingDepositTitle')}
              </Text>
              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#92400E' }}>
                  {t('paymentWindowMinsLeft', { mins: minsLeft })}
                </Text>
              </View>
            </View>
            <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 10 }]}>
              {t('awaitingDepositSubtitle', { deposit: depositAmt })}
            </Text>

            <View style={[styles.payableBox, { backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF', borderColor: colors.border }]}>
              <View style={styles.payableRow}>
                <Text style={[styles.payableLabel, { color: colors.textSecondary }]}>{t('agreedBookingTotalLabel')}:</Text>
                <Text style={[styles.payableVal, { color: colors.textPrimary }]}>{formatCurrency(agreedTotal)}</Text>
              </View>
              <View style={styles.payableRow}>
                <Text style={[styles.payableLabel, { color: colors.textSecondary }]}>
                  {t('confirmationDepositNowLabel', { driverShare, fee: feeAmt })}:
                </Text>
                <Text style={[styles.payableVal, { color: colors.primary }]}>{formatCurrency(depositAmt)}</Text>
              </View>
              <View style={[styles.payableRow, styles.payableTotalRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.payableTotalLabel, { color: colors.textPrimary }]}>{t('remainingDirectPayLabel')}:</Text>
                <Text style={[styles.payableTotalVal, { color: '#059669' }]}>{formatCurrency(collectRemaining)}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.policyCheckboxRow,
                {
                  borderColor: policyAccepted ? colors.primary : colors.border,
                  backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC',
                },
              ]}
              onPress={() => setPolicyAccepted((v) => !v)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.policyCheckboxBox,
                  {
                    borderColor: policyAccepted ? colors.primary : colors.textSecondary,
                    backgroundColor: policyAccepted ? colors.primary : 'transparent',
                  },
                ]}
              >
                {policyAccepted ? <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }}>✓</Text> : null}
              </View>
              <Text style={[styles.policyCheckboxText, { color: colors.textPrimary }]}>
                {t('depositPolicyDisclosure', {
                  hours: terms.freeCancellationHours,
                  graceMins: terms.sameDayGraceMinutes,
                  deposit: depositAmt,
                  driverShare,
                  fee: feeAmt,
                })}
              </Text>
            </TouchableOpacity>

            <PrimaryButton
              title={
                actionLoading
                  ? t('loading')
                  : isCarryover
                  ? t('confirmWithCreditBtn', { amount: depositAmt })
                  : t('payDepositTestModeBtn', { amount: depositAmt })
              }
              onPress={isCarryover ? handleConfirmCarryoverCredit : () => setShowRazorpayModal(true)}
              disabled={!policyAccepted || actionLoading}
              style={{
                backgroundColor: isCarryover ? '#059669' : colors.primary,
                opacity: !policyAccepted || actionLoading ? 0.55 : 1,
                marginTop: 10,
              }}
            />
          </BaseCard>
        );
      })()}

      {booking.escrowStatus && booking.status !== 'awaiting_confirmation_payment' && (booking.confirmationDepositAmount ?? 0) > 0 && (
        <BaseCard style={[styles.cancelCard, { borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.cancelSectionTitle, { color: colors.textPrimary }]}>
            {t('escrowSummaryTitle')}
          </Text>
          <Text style={[styles.cancelHelpText, { color: colors.textSecondary, marginBottom: 4 }]}>
            {t('escrowStatusLabel')}:{' '}
            <Text style={{ fontWeight: 'bold', color: colors.primary }}>
              {booking.escrowStatus.replace(/_/g, ' ').toUpperCase()}
            </Text>
          </Text>
          {booking.refundAmount ? (
            <Text style={{ fontSize: 12, color: '#059669', fontWeight: '600' }}>
              {t('escrowRefundAmountLine', { amount: booking.refundAmount })}
            </Text>
          ) : null}
          {booking.creditCarryoverEligible && booking.status === 'cancelled_by_driver' ? (
            <Text style={{ fontSize: 12, color: '#059669', fontWeight: '600', marginTop: 4 }}>
              {t('escrowCarryoverEligibleNote', { amount: booking.confirmationDepositAmount ?? 200 })}
            </Text>
          ) : null}
        </BaseCard>
      )}

      {booking.status === 'completed' && (
        <PrimaryButton
          title={t('writeReview')}
          onPress={handleWriteReview}
          style={{ marginBottom: theme.spacing.md }}
        />
      )}

      {/* MANAGE BOOKING / CANCEL */}
      {(booking.status === 'requested' ||
        booking.status === 'negotiating' ||
        booking.status === 'awaiting_confirmation_payment' ||
        booking.status === 'accepted') && (
        <BaseCard style={styles.cancelCard}>
          <Text style={[styles.cancelSectionTitle, { color: colors.textPrimary }]}>
            {t('cancelBooking')}
          </Text>
          <Text style={[styles.cancelHelpText, { color: colors.textSecondary }]}>
            {t('cancelBookingHint')}
          </Text>
          <TouchableOpacity
            style={[styles.outlineCancelBtn, { borderColor: colors.danger }]}
            onPress={handleCustomerCancel}
            disabled={actionLoading}
            activeOpacity={0.7}
          >
            <Text style={[styles.outlineCancelBtnText, { color: colors.danger }]}>
              {actionLoading ? t('loading') : t('cancelBooking')}
            </Text>
          </TouchableOpacity>
        </BaseCard>
      )}

      {booking.status === 'in_progress' && booking.midTripCancelRequest?.status === 'pending' && (
        <BaseCard
          style={[
            styles.actionBannerCard,
            {
              borderColor: '#F59E0B',
              backgroundColor: isDark ? colors.surfaceVariant : '#FEF3C7',
            },
          ]}
        >
          <Text style={[styles.actionBannerTitle, { color: isDark ? '#FBBF24' : '#92400E', marginBottom: 4 }]}>
            ⏳ {t('earlyEndRequestedBannerTitle')}
          </Text>
          <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 4 }]}>
            {t('earlyEndRequestedCustomerDesc')}
          </Text>
          <Text style={{ fontSize: 12, fontStyle: 'italic', color: colors.textSecondary }}>
            "{booking.midTripCancelRequest.reason}"
          </Text>
        </BaseCard>
      )}

      {booking.status === 'in_progress' && (
        <BaseCard style={styles.cancelCard}>
          <Text style={[styles.cancelSectionTitle, { color: colors.textPrimary }]}>
            {t('cancelEndTripEarlyBtn')}
          </Text>
          <Text style={[styles.cancelHelpText, { color: colors.textSecondary }]}>
            {t('midTripCancelSubtitle')}
          </Text>
          <TouchableOpacity
            style={[styles.outlineCancelBtn, { borderColor: colors.danger }]}
            onPress={() => {
              setMidTripCancelMode(
                booking.midTripCancelRequest?.status === 'pending' ? 'safety' : 'routine'
              );
              setShowMidTripCancelModal(true);
            }}
            disabled={actionLoading}
            activeOpacity={0.7}
          >
            <Text style={[styles.outlineCancelBtnText, { color: colors.danger }]}>
              {actionLoading ? t('loading') : t('cancelEndTripEarlyBtn')}
            </Text>
          </TouchableOpacity>
        </BaseCard>
      )}

      {booking.status === 'cancelled_by_customer' && booking.cancellationPenaltyFrozen && (
        <BaseCard
          style={[
            styles.actionBannerCard,
            {
              borderColor: colors.primary,
              backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF',
            },
          ]}
        >
          <Text style={[styles.actionBannerDesc, { color: colors.primary, fontWeight: '600' }]}>
            🛡️ {t('penaltyFrozenNotice')}
          </Text>
        </BaseCard>
      )}

      {booking.status === 'cancelled_by_driver' && (
        <PrimaryButton
          title={t('findReplacement')}
          onPress={() => navigation.navigate('ReplacementDriverDiscovery', { originalBooking: booking })}
          style={{ marginBottom: theme.spacing.md }}
        />
      )}

      <View style={styles.actionsContainer}>
        <PrimaryButton
          title={t('reportUser')}
          onPress={handleReport}
          style={[styles.reportBtn, { borderColor: colors.danger }]}
          textStyle={{ color: colors.danger }}
        />
      </View>

      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="customer"
        currentUserName="Customer"
      />

      <RazorpayCheckoutModal
        visible={showRazorpayModal}
        amountInr={booking.confirmationDepositAmount ?? resolveEscrowTerms(booking.rateCardSnapshot).confirmationDepositAmount}
        bookingId={booking.id}
        customerName={booking.customerName}
        onSuccess={handleRazorpaySuccess}
        onDismiss={() => setShowRazorpayModal(false)}
        onError={(msg) => {
          setShowRazorpayModal(false);
          Alert.alert(t('error'), msg);
        }}
      />

      {/* SPLIT MID-TRIP CANCELLATION MODAL */}
      <Modal
        visible={showMidTripCancelModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMidTripCancelModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {t('midTripCancelTitle')}
            </Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              {t('midTripCancelSubtitle')}
            </Text>

            <TouchableOpacity
              style={[
                styles.modeCard,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#F8FAFC' },
                midTripCancelMode === 'routine' && { borderColor: colors.primary, borderWidth: 2 },
              ]}
              onPress={() => setMidTripCancelMode('routine')}
            >
              <Text style={[styles.modeTitle, { color: colors.textPrimary }]}>
                {t('routineEarlyEndOption')}
              </Text>
              <Text style={[styles.modeDesc, { color: colors.textSecondary }]}>
                {t('routineEarlyEndDesc')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeCard,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FEF2F2' },
                midTripCancelMode === 'safety' && { borderColor: colors.danger, borderWidth: 2 },
              ]}
              onPress={() => setMidTripCancelMode('safety')}
            >
              <Text style={[styles.modeTitle, { color: colors.danger }]}>
                ⚠️ {t('safetyEscalationOption')}
              </Text>
              <Text style={[styles.modeDesc, { color: colors.textSecondary }]}>
                {t('safetyEscalationDesc')}
              </Text>
            </TouchableOpacity>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>
              {midTripCancelMode === 'routine' ? t('earlyEndReasonLabel') : t('escalationDetailsLabel')}
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  color: colors.inputText,
                  borderColor: colors.border,
                  backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF',
                },
              ]}
              placeholder={
                midTripCancelMode === 'routine'
                  ? t('earlyEndReasonPlaceholder')
                  : t('escalationDetailsPlaceholder')
              }
              placeholderTextColor={colors.inputPlaceholder}
              multiline
              maxLength={400}
              value={midTripReasonInput}
              onChangeText={setMidTripReasonInput}
            />

            <PrimaryButton
              title={
                actionLoading
                  ? t('loading')
                  : midTripCancelMode === 'routine'
                  ? t('submitEarlyEndRequestBtn')
                  : t('escalateCancelNowBtn')
              }
              onPress={handleSubmitMidTripCancel}
              disabled={actionLoading}
              style={{
                marginTop: 12,
                backgroundColor: midTripCancelMode === 'safety' ? colors.danger : colors.primary,
              }}
            />
            <TouchableOpacity
              onPress={() => setShowMidTripCancelModal(false)}
              style={styles.modalCancelBtn}
              disabled={actionLoading}
            >
              <Text style={[styles.modalCancelText, { color: colors.textSecondary }]}>
                {t('cancel')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadingText: { marginTop: 12, fontSize: 14 },
  errorTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  errorSubtext: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  headerCard: { marginBottom: theme.spacing.md },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.sm },
  idText: { fontSize: 11 },
  driverName: { fontSize: 20, fontWeight: 'bold' },
  tripTypeText: { fontSize: 13, marginTop: 2, marginBottom: 6, fontWeight: '600' },
  divider: { height: 1, marginVertical: 10 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  infoLabel: { fontSize: 13, marginRight: 16, flexShrink: 0 },
  infoValue: { fontWeight: '600', fontSize: 13, flexShrink: 1, textAlign: 'right' },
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
  contactBox: { marginTop: 12, padding: 10, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contactLabel: { fontWeight: '600', fontSize: 13 },
  contactNumber: { fontWeight: 'bold', fontSize: 14 },
  mapLink: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  priceCard: { marginBottom: theme.spacing.md, borderWidth: 1 },
  priceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceTitle: { fontSize: 14, fontWeight: '700' },
  agreedBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  agreedBadgeText: { color: '#065F46', fontSize: 11, fontWeight: 'bold' },
  indicativeBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  indicativeBadgeText: { color: '#1E40AF', fontSize: 11, fontWeight: '600' },
  priceAmount: { fontSize: 26, fontWeight: 'bold', marginVertical: 6 },
  priceDescription: { fontSize: 12, lineHeight: 16, marginBottom: 12 },
  pendingOfferBanner: { backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#FDE68A' },
  pendingOfferTitle: { fontSize: 13, fontWeight: 'bold', color: '#92400E' },
  pendingOfferSub: { fontSize: 11, color: '#B45309', marginTop: 2 },
  chatButton: { paddingVertical: 12, borderRadius: theme.radii.standard, alignItems: 'center' },
  chatButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  actionsContainer: { marginTop: theme.spacing.md, paddingTop: theme.spacing.sm },
  actionBannerCard: {
    marginBottom: theme.spacing.md,
    borderWidth: 1.5,
    padding: theme.spacing.md,
    borderRadius: 8,
  },
  actionBannerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionBannerDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  safetyConcernBtn: {
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  safetyConcernBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  reportBtn: { backgroundColor: 'transparent', borderWidth: 1 },
  cancelCard: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
  },
  cancelSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  cancelHelpText: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  outlineCancelBtn: {
    minHeight: 48,
    borderRadius: theme.radii.standard,
    borderWidth: 1.5,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  outlineCancelBtnText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  payableBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginVertical: 10,
  },
  payableTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  payableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  payableLabel: { fontSize: 12, flex: 1, marginRight: 10 },
  payableVal: { fontSize: 12, fontWeight: '600', flexShrink: 0 },
  payableTotalRow: {
    borderTopWidth: 1,
    paddingTop: 6,
    marginTop: 4,
    marginBottom: 0,
  },
  payableTotalLabel: { fontSize: 13, fontWeight: 'bold', flex: 1, marginRight: 10 },
  payableTotalVal: { fontSize: 14, fontWeight: 'bold', flexShrink: 0 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: theme.spacing.md,
  },
  modalCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: theme.spacing.lg,
  },
  modalTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  modalSub: { fontSize: 12, lineHeight: 17, marginBottom: 12 },
  modeCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  modeTitle: { fontSize: 13, fontWeight: 'bold', marginBottom: 3 },
  modeDesc: { fontSize: 11, lineHeight: 15 },
  modalLabel: { fontSize: 12, fontWeight: '600', marginTop: 6, marginBottom: 5 },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    height: 84,
    textAlignVertical: 'top',
  },
  modalCancelBtn: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 8,
  },
  modalCancelText: { fontSize: 14, fontWeight: '600' },
  policyCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
  },
  policyCheckboxBox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 2,
  },
  policyCheckboxText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});