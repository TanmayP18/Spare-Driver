import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Linking } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking, PrivateTripDetails, TripLocation } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { TripMapView } from '../../components/TripMapView';
import { formatCurrency } from '../../utils/pricingUtils';
import {
  buildMultiStopRouteUrl,
  buildPickupNavigationUrl,
  buildSingleStopNavigationUrl,
  canViewExactTripLocation,
  isValidCoordinate,
  manualLocation,
  mapsUrlFor,
} from '../../utils/locationUtils';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const DriverBookingDetails = ({ route, navigation }: any) => {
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
      setError(t('bookingNotFound') || 'Booking reference not found.');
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

          if (b.customerId) {
            try {
              const cust = await CustomerService.getCustomerProfile(b.customerId);
              if (cust) {
                b.customerSummary = {
                  id: cust.id,
                  name: cust.name,
                  reliabilityScore: cust.rating,
                  phone: cust.phone,
                };
              }
            } catch (custErr) {
              console.warn('Customer hydration skipped:', custErr);
            }
          }

          if (canViewExactTripLocation(b, 'driver') && b.hasPrivateTripDetails) {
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
          console.error('Error hydrating booking doc for driver:', err);
          setError(t('failedProcessBooking'));
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore onSnapshot error for driver booking:', err);
        setError(t('unableLoadBookingNetwork'));
        setLoading(false);
      }
    );

    return () => unsub();
  }, [bookingId]);

  const handleStateChange = async (status: Booking['status']) => {
    if (!bookingId || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.updateStatus(bookingId, status);
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedUpdateBookingStatus'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestTripStart = async () => {
    if (!bookingId || actionLoading) return;
    setActionLoading(true);
    try {
      await BookingService.requestTripStart(bookingId);
      Alert.alert(
        t('tripStartRequestedTitle') || 'Trip Start Requested',
        t('tripStartRequestedMessage') || 'Customer has been notified that you have arrived. Trip will start as soon as the customer confirms.'
      );
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedRequestTripStart'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestTripCompletion = async () => {
    if (!bookingId || actionLoading) return;
    Alert.alert(
      t('completeTrip'),
      t('confirmCompletePrompt'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('requestCompletionBtn'),
          onPress: async () => {
            setActionLoading(true);
            try {
              await BookingService.requestTripCompletion(bookingId);
              Alert.alert(
                t('completionRequestedTitle'),
                t('completionRequestedMessage')
              );
            } catch (e: any) {
              Alert.alert(t('error'), e.message || t('failedRequestTripCompletion'));
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelTrip = () => {
    Alert.alert(
      t('cancelTrip'),
      t('cancelTripPrompt'),
      [
        { text: t('no'), style: 'cancel' },
        {
          text: t('yesCancel'),
          style: 'destructive',
          onPress: () => handleStateChange('cancelled_by_driver'),
        },
      ]
    );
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
      <BaseCard style={styles.header}>
        <View style={styles.row}>
          <StatusBadge status={booking.status} booking={booking} />
          <Text style={[styles.id, { color: colors.textSecondary }]}>#{booking.id.substring(0, 8)}</Text>
        </View>

        <Text style={[styles.name, { color: colors.textPrimary }]}>{booking.customerSummary?.name || booking.customerName || 'Customer'}</Text>
        <Text style={[styles.tripTypeText, { color: colors.primary }]}>
          {booking.tripType === 'outstation' ? `🚗 ${t('outstation')}` : `🏙️ ${t('localWithinCity')}`}
        </Text>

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
          const canView = canViewExactTripLocation(booking, 'driver');
          const resolvedPickup: TripLocation = canView
            ? privateTrip?.pickup || {
                address: booking.pickupLocation,
                area: booking.pickupArea || booking.pickupLocation,
                lat: (booking as any).pickupLat,
                lng: (booking as any).pickupLng,
                source: 'manual',
              }
            : manualLocation(booking.pickupArea || booking.pickupLocation);

          const resolvedStops: TripLocation[] = canView
            ? privateTrip?.stops ||
              booking.stops ||
              (booking.stopAreas ? booking.stopAreas.map((a) => manualLocation(a)) : [])
            : booking.stopAreas
            ? booking.stopAreas.map((a) => manualLocation(a))
            : [];

          const resolvedDestination: TripLocation | undefined = canView
            ? privateTrip?.destination ||
              (booking.destination
                ? manualLocation(booking.destinationArea || booking.destination, booking.destination)
                : undefined)
            : booking.destinationArea || booking.destination
            ? manualLocation(booking.destinationArea || booking.destination || '')
            : undefined;

          const hasAnyCoords =
            isValidCoordinate(resolvedPickup.lat, resolvedPickup.lng) ||
            isValidCoordinate(resolvedDestination?.lat, resolvedDestination?.lng) ||
            resolvedStops.some((s) => isValidCoordinate(s.lat, s.lng));

          const openMapsUrl = (url: string) => {
            Linking.openURL(url).catch(() => {
              Alert.alert(t('error'), t('couldNotOpenMaps'));
            });
          };

          const showGoPerLeg = canView && booking.status === 'in_progress';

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
                    <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                      {canView
                        ? (privateTrip?.pickup?.address || booking.pickupLocation)
                        : (booking.pickupArea || booking.pickupLocation)}
                    </Text>
                  </View>
                </View>

                {resolvedStops.map((stop, idx) => (
                  <View key={`drv-stop-${idx}`} style={styles.routeItem}>
                    <View style={styles.routeIconCol}>
                      <View style={[styles.stopMarkerDot, { backgroundColor: '#F59E0B' }]}>
                        <Text style={styles.stopMarkerDotText}>{idx + 1}</Text>
                      </View>
                      <View style={[styles.routeLine, { backgroundColor: colors.border }]} />
                    </View>
                    <View style={[styles.routeTextCol, styles.routeTextRow]}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>
                          {t('intermediateStopLabel', { index: idx + 1 })}
                        </Text>
                        <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                          {stop.address || stop.area}
                        </Text>
                      </View>
                      {showGoPerLeg && (
                        <TouchableOpacity
                          style={[styles.legGoBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '14' }]}
                          onPress={() => openMapsUrl(buildSingleStopNavigationUrl(stop))}
                          accessibilityRole="button"
                        >
                          <Text style={[styles.legGoBtnText, { color: colors.primary }]}>
                            🧭 {t('goToLegBtn')}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}

                <View style={styles.routeItem}>
                  <View style={styles.routeIconCol}>
                    <View style={[styles.routeSquare, { backgroundColor: colors.primary }]} />
                  </View>
                  <View style={[styles.routeTextCol, styles.routeTextRow]}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.routeLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}</Text>
                      <Text style={[styles.routeAddress, { color: colors.textPrimary }]}>
                        {resolvedDestination?.address || t('asDirected')}
                      </Text>
                    </View>
                    {showGoPerLeg && resolvedDestination && (
                      <TouchableOpacity
                        style={[styles.legGoBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '14' }]}
                        onPress={() => openMapsUrl(buildSingleStopNavigationUrl(resolvedDestination))}
                        accessibilityRole="button"
                      >
                        <Text style={[styles.legGoBtnText, { color: colors.primary }]}>
                          🧭 {t('goToLegBtn')}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>

              {booking.distanceKm ? (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
                  <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.distanceKm} km</Text>
                </View>
              ) : null}

              {booking.foodAllowanceAmount !== undefined && booking.foodAllowanceAmount > 0 ? (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('foodAllowance') || 'Food Allowance'}:</Text>
                  <Text style={[styles.infoValue, { color: colors.textPrimary }]}>
                    ₹{booking.foodAllowanceAmount} {booking.daysCount && booking.daysCount > 1 ? t('daysBracket', { count: booking.daysCount }) : t('mandatoryTag')}
                  </Text>
                </View>
              ) : null}

              {canView && hasAnyCoords && (
                <View style={{ marginTop: 10 }}>
                  <Text style={[styles.routeMapTitle, { color: colors.textPrimary }]}>
                    {t('routePreviewTitle')}
                  </Text>
                  <TripMapView
                    pickupLocation={resolvedPickup}
                    stops={resolvedStops}
                    destinationLocation={resolvedDestination}
                    showRadiusCircle={false}
                    height={220}
                    style={{ marginBottom: 6 }}
                  />
                </View>
              )}

              {canView && (booking.status === 'accepted' || booking.status === 'in_progress') ? (
                <View style={[styles.stageNavCard, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary + '55' }]}>
                  <Text style={[styles.stageNavHint, { color: colors.textSecondary }]}>
                    {booking.status === 'accepted' ? t('stageNavAcceptedHint') : t('stageNavInProgressHint')}
                  </Text>

                  {booking.status === 'accepted' ? (
                    <>
                      <TouchableOpacity
                        style={[styles.primaryNavBtn, { backgroundColor: colors.primary }]}
                        onPress={() => openMapsUrl(buildPickupNavigationUrl(resolvedPickup))}
                        accessibilityRole="button"
                      >
                        <Text style={styles.primaryNavBtnText}>{t('navigateToPickupCta')}</Text>
                      </TouchableOpacity>
                      {(resolvedDestination || resolvedStops.length > 0) && (
                        <TouchableOpacity
                          style={[styles.mapLink, { borderColor: colors.border, backgroundColor: colors.surface }]}
                          onPress={() =>
                            openMapsUrl(
                              buildMultiStopRouteUrl(resolvedPickup, resolvedStops, resolvedDestination, false)
                            )
                          }
                          accessibilityRole="button"
                        >
                          <Text style={[styles.mapLinkText, { color: colors.primary }]}>
                            {t('previewFullRouteBtn')}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : (
                    <TouchableOpacity
                      style={[styles.primaryNavBtn, { backgroundColor: '#059669' }]}
                      onPress={() =>
                        openMapsUrl(
                          buildMultiStopRouteUrl(resolvedPickup, resolvedStops, resolvedDestination, true)
                        )
                      }
                      accessibilityRole="button"
                    >
                      <Text style={styles.primaryNavBtnText}>{t('navigateFullRouteCta')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : canView && booking.status === 'completed' && (privateTrip?.pickup || booking.pickupLocation) ? (
                <TouchableOpacity
                  style={[styles.mapLink, { borderColor: colors.border }]}
                  onPress={() => openMapsUrl(mapsUrlFor(resolvedPickup))}
                  accessibilityRole="button"
                >
                  <Text style={[styles.mapLinkText, { color: colors.primary }]}>
                    📍 {t('openInGoogleMaps')} ({t('pickupLocation')})
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          );
        })()}

        {(booking.status === 'accepted' ||
          booking.status === 'in_progress' ||
          booking.status === 'completed') &&
          booking.customerSummary?.phone && (
            <View style={[styles.contactBox, { backgroundColor: isDark ? colors.surfaceVariant : '#E0F2FE' }]}>
              <Text style={[styles.contactLabel, { color: isDark ? colors.primary : '#0369A1' }]}>{t('customerContact')}:</Text>
              <Text style={[styles.contactNumber, { color: isDark ? colors.textPrimary : '#0369A1' }]}>{booking.customerSummary.phone}</Text>
            </View>
          )}
      </BaseCard>

      {/* LIFECYCLE CONTROLS - PROMINENT AT TOP */}
      <BaseCard>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('actions') || 'Actions'}</Text>

        {booking.status === 'accepted' && (
          <>
            {booking.startConfirmation?.status === 'pending' ? (
              <View style={[styles.statusBox, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary }]}>
                <Text style={{ fontSize: 18, marginBottom: 4 }}>⏳</Text>
                <Text style={[styles.statusBoxTitle, { color: colors.primary }]}>
                  {t('waitingCustomerConfirmation') || 'Waiting for Customer Confirmation...'}
                </Text>
                <Text style={[styles.statusBoxDesc, { color: colors.textSecondary }]}>
                  {t('driverArrivedSentDesc') || 'You marked that you have arrived. Trip will transition to In Progress once the customer confirms.'}
                </Text>
              </View>
            ) : booking.startConfirmation?.status === 'safety_concern' ? (
              <View style={[styles.statusBox, { backgroundColor: isDark ? colors.surfaceVariant : '#FEF2F2', borderColor: colors.danger }]}>
                <Text style={{ fontSize: 18, marginBottom: 4 }}>⚠️</Text>
                <Text style={[styles.statusBoxTitle, { color: colors.danger }]}>
                  {t('safetyConcernTitle') || 'Customer Reported a Safety Concern'}
                </Text>
                <Text style={[styles.statusBoxDesc, { color: colors.textSecondary }]}>
                  {booking.safetyConcernDetails || booking.startConfirmation?.safetyConcernDetails || t('safetyPauseDefaultDesc')}
                </Text>
              </View>
            ) : (
              <PrimaryButton
                title={actionLoading ? t('loading') : (t('driverArrivedStart') || '🚗 Driver Arrived / Request Start')}
                onPress={handleRequestTripStart}
                disabled={actionLoading}
                style={styles.actionBtn}
              />
            )}
          </>
        )}

        {booking.status === 'in_progress' && (
          <>
            {booking.completionConfirmation?.status === 'pending' ? (
              <View style={[styles.statusBox, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.primary }]}>
                <Text style={{ fontSize: 18, marginBottom: 4 }}>⏳</Text>
                <Text style={[styles.statusBoxTitle, { color: colors.primary }]}>
                  {t('waitingCompletionConfirmation') || 'Waiting for Customer to Confirm Arrival...'}
                </Text>
                <Text style={[styles.statusBoxDesc, { color: colors.textSecondary }]}>
                  {t('completionSentDesc') || 'Completion request sent. Once customer confirms, the trip will be marked Completed.'}
                </Text>
              </View>
            ) : (
              <PrimaryButton
                title={actionLoading ? t('loading') : (t('requestCompleteTrip') || '🏁 Request Trip Completion')}
                onPress={handleRequestTripCompletion}
                disabled={actionLoading}
                style={styles.actionBtn}
              />
            )}
          </>
        )}

        {(booking.status === 'accepted' || booking.status === 'in_progress') && (
          <PrimaryButton
            title={actionLoading ? t('loading') : t('cancelTrip')}
            onPress={handleCancelTrip}
            disabled={actionLoading}
            style={[styles.cancelBtn, { borderColor: colors.danger }]}
            textStyle={{ color: colors.danger }}
          />
        )}

        {booking.status === 'completed' && (
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>{t('tripCompleteInfo')}</Text>
        )}
        {booking.status.includes('cancelled') && (
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>{t('tripCancelledInfo')}</Text>
        )}
      </BaseCard>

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

        {isOfferPending && (
          <View style={[styles.pendingOfferBanner, isDark && { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={[styles.pendingOfferTitle, isDark && { color: colors.primary }]}>
              {t('pendingOffer')}: {formatCurrency(currentOffer.amount)}
            </Text>
            <Text style={[styles.pendingOfferSub, isDark && { color: colors.textSecondary }]}>
              {t('pendingOfferBy', { name: currentOffer.proposedBy === 'driver' ? t('you') : t('customerLabel') })}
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

      {/* CHAT MODAL */}
      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="driver"
        currentUserName={t('driverLabel')}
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
  header: { marginBottom: theme.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  id: { fontSize: 11 },
  name: { fontSize: 20, fontWeight: 'bold' },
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
  routeTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legGoBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  legGoBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  routeMapTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  stageNavCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  stageNavHint: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  primaryNavBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: theme.radii.standard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryNavBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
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
  priceCard: { marginBottom: theme.spacing.md, borderWidth: 1 },
  priceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceTitle: { fontSize: 14, fontWeight: '700' },
  agreedBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  agreedBadgeText: { color: '#065F46', fontSize: 11, fontWeight: 'bold' },
  indicativeBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  indicativeBadgeText: { color: '#1E40AF', fontSize: 11, fontWeight: '600' },
  priceAmount: { fontSize: 26, fontWeight: 'bold', marginVertical: 6 },
  pendingOfferBanner: { backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#FDE68A' },
  pendingOfferTitle: { fontSize: 13, fontWeight: 'bold', color: '#92400E' },
  pendingOfferSub: { fontSize: 11, color: '#B45309', marginTop: 2 },
  chatButton: { paddingVertical: 12, borderRadius: theme.radii.standard, alignItems: 'center' },
  chatButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.md },
  actionBtn: { marginBottom: theme.spacing.md },
  cancelBtn: { backgroundColor: 'transparent', borderWidth: 1 },
  statusBox: {
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
  },
  statusBoxTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  statusBoxDesc: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  infoText: { fontStyle: 'italic', textAlign: 'center', padding: theme.spacing.md },
  mapLink: {
    marginTop: 10,
    paddingVertical: 10,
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
});