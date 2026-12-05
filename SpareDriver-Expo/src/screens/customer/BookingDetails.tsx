import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Linking } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { Avatar } from '../../components/Avatar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { TripMapView } from '../../components/TripMapView';
import { formatCurrency } from '../../utils/pricingUtils';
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

  const handleCustomerCancel = () => {
    Alert.alert(t('cancelBooking'), t('cancelConfirmation') || 'Are you sure you want to cancel this booking?', [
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

        {booking.foodAllowanceAmount !== undefined && booking.foodAllowanceAmount > 0 ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('foodAllowance')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
              ₹{booking.foodAllowanceAmount} {booking.daysCount && booking.daysCount > 1 ? t('daysBracket', { count: booking.daysCount }) : t('mandatoryTag')}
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
              ⚠️ {t('reportSafetyConcernBtn') || 'I have a safety concern / Not with driver'}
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

      {booking.status === 'in_progress' && booking.completionConfirmation?.status === 'pending' && (
        <BaseCard style={[styles.actionBannerCard, { borderColor: '#10B981', backgroundColor: isDark ? colors.surface : '#ECFDF5' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ fontSize: 20, marginRight: 8 }}>🏁</Text>
            <Text style={[styles.actionBannerTitle, { color: '#059669' }]}>
              {t('driverCompletedTitle') || 'Confirm Trip Completion'}
            </Text>
          </View>
          <Text style={[styles.actionBannerDesc, { color: colors.textPrimary, marginBottom: 12 }]}>
            {t('driverCompletePrompt') || 'Your driver has marked the trip as completed. Please confirm that you have safely arrived at your destination.'}
          </Text>
          {booking.completionConfirmation.tollOrExtraCharges ? (
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginBottom: 8 }}>
              Toll / Parking / Extras: ₹{booking.completionConfirmation.tollOrExtraCharges}
            </Text>
          ) : null}
          <PrimaryButton
            title={actionLoading ? t('loading') : (t('confirmTripCompleted') || '✓ Confirm Trip Completed')}
            onPress={handleConfirmTripCompletion}
            disabled={actionLoading}
            style={{ backgroundColor: '#10B981', marginBottom: 10 }}
          />
        </BaseCard>
      )}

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

        {isOfferPending && (
          <View style={[styles.pendingOfferBanner, isDark && { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={[styles.pendingOfferTitle, isDark && { color: colors.primary }]}>
              {t('pendingOffer')}: {formatCurrency(currentOffer.amount)}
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
      {booking.status === 'completed' && (
        <PrimaryButton
          title={t('writeReview')}
          onPress={handleWriteReview}
          style={{ marginBottom: theme.spacing.md }}
        />
      )}

      {/* MANAGE BOOKING / CANCEL */}
      {(booking.status === 'requested' || booking.status === 'negotiating' || booking.status === 'accepted') && (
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
});