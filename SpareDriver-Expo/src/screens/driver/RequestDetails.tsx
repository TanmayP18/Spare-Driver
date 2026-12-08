import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity, Linking } from 'react-native';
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
} from '../../utils/pricingUtils';
import { FareBreakdownRows, getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { buildPickupNavigationUrl, canViewExactTripLocation, manualLocation } from '../../utils/locationUtils';
import { BaseCard } from '../../components/BaseCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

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
  const [privateTrip, setPrivateTrip] = useState<PrivateTripDetails | null>(null);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    if (route.params?.autoOpenChat) {
      setShowChat(true);
    }
  }, [route.params?.autoOpenChat]);

  useEffect(() => {
    if (!bookingId) {
      setError(t('bookingNotFound') || 'Booking request reference not found.');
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
          setError(t('bookingNotFound') || 'Booking request could not be found.');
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
                };
              }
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
    setActionLoading(true);
    try {
      if (!booking || (booking.status !== 'requested' && booking.status !== 'negotiating')) {
        throw new Error(t('bookingNoLongerAwaiting'));
      }
      if (status === 'accepted') {
        await BookingService.acceptBookingViaServer(bookingId);
        Alert.alert(t('success'), t('tripAcceptedStandardMsg'), [
          { text: t('openTripActionsBtn'), onPress: () => navigation.replace('DriverBookingDetails', { bookingId }) },
        ]);
      } else {
        await BookingService.updateStatus(bookingId, status);
        Alert.alert(t('success'), t('bookingRequestUpdatedMsg', { status }), [
          { text: t('ok'), onPress: () => navigation.goBack() },
        ]);
      }
    } catch (e: any) {
      Alert.alert(t('error'), e.message || t('failedUpdateBookingStatus'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={{ marginTop: 12, color: colors.textSecondary }}>{t('loading')}</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>{error || t('bookingNotFound')}</Text>
        <PrimaryButton title={t('back')} onPress={() => navigation.goBack()} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const isActionable = booking.status === 'requested' || booking.status === 'negotiating';
  const isMultiDay = booking.isMultiDay || (booking.startDate && booking.endDate && booking.startDate !== booking.endDate);
  const dateSpanDisplay = isMultiDay && booking.endDate && booking.endDate !== booking.date
    ? `${booking.date} - ${booking.endDate} (${booking.daysCount || 2} ${t('daysCount') || 'Days'})`
    : `${booking.date} (1 ${t('day') || 'Day'})`;

  const currentOffer = booking.currentOffer;
  const isOfferPending = currentOffer && currentOffer.status === 'pending';

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {!isActionable && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>This booking is already {booking.status}.</Text>
        </View>
      )}

      {/* CUSTOMER CARD */}
      <BaseCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('customerProfile') || 'Customer Details'}</Text>
        <Text style={[styles.name, { color: colors.textPrimary }]}>{booking.customerSummary?.name || booking.customerName || 'Customer'}</Text>
        <Text style={styles.reliab}>
          Reliability: {formatRating(booking.customerSummary?.reliabilityScore || booking.customerReliability)} ★
        </Text>
      </BaseCard>

      {/* TRIP DETAILS CARD */}
      <BaseCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('tripSummary') || 'Trip Details'}</Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('tripType')}:</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.tripType === 'outstation' ? t('outstation') : t('localWithinCity')}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('schedule')}:</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{dateSpanDisplay}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('startTime')}:</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.estimatedPickupTime || booking.startTime}</Text>
        </View>
        {booking.estimatedReturnTime ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('estimatedReturnTime')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.estimatedReturnTime}</Text>
          </View>
        ) : null}
        {booking.tripDirection ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('tripDirectionLabel')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {booking.tripDirection === 'one_way' ? t('oneWayOption') : t('roundTripOption')}
            </Text>
          </View>
        ) : null}
        {booking.vehicleType ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('vehicleTypeLabel')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {t(getVehicleLabelKey(booking.vehicleType))}
              {booking.transmission
                ? ` (${booking.transmission === 'automatic' ? t('autoTransmission') : t('manualTransmission')})`
                : ''}
            </Text>
          </View>
        ) : null}
        {/* DEDICATED ROUTE / LOCATIONS SECTION */}
        {(() => {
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
                      {resolvedPickup.address}
                    </Text>
                  </View>
                </View>

                {resolvedStops.map((stop, idx) => (
                  <View key={`req-stop-${idx}`} style={styles.routeItem}>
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
                        {canViewExact ? stop.address : stop.area}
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
                      {resolvedDestAddress}
                    </Text>
                  </View>
                </View>
              </View>

              {canViewExact ? (
                (privateTrip?.pickup || booking.pickupLocation) && (
                  <TouchableOpacity
                    style={[styles.mapLink, { borderColor: colors.primary, backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF' }]}
                    onPress={() => {
                      const loc = privateTrip?.pickup || { address: booking.pickupLocation, area: booking.pickupArea || booking.pickupLocation, source: 'manual' as const };
                      const url = buildPickupNavigationUrl(loc);
                      Linking.openURL(url).catch(() => Alert.alert(t('error'), t('couldNotOpenMaps')));
                    }}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.mapLinkText, { color: colors.primary, fontWeight: 'bold' }]}>
                      {t('navigateToPickupBtn')}
                    </Text>
                  </TouchableOpacity>
                )
              ) : (
                <View style={[styles.privacyNotice, { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' }]}>
                  <Text style={[styles.privacyNoticeText, { color: colors.textSecondary }]}>
                    {t('pickupPrivacyNotice')}
                  </Text>
                </View>
              )}
            </>
          );
        })()}
        {booking.distanceKm ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.distanceKm} km</Text>
          </View>
        ) : null}
        {booking.foodArrangement ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('foodArrangement')}:</Text>
            <Text
              style={[
                styles.value,
                {
                  color:
                    booking.foodArrangement === 'provided_by_customer'
                      ? '#059669'
                      : colors.textPrimary,
                },
              ]}
            >
              {booking.foodArrangement === 'allowance'
                ? `${t('foodAllowance')}: ₹${booking.foodAllowanceAmount || 0}${booking.daysCount && booking.daysCount > 1 ? ` ${t('daysBracket', { count: booking.daysCount })}` : ''}`
                : booking.foodArrangement === 'provided_by_customer'
                ? t('foodIncludedZero')
                : t('foodSelf')}
            </Text>
          </View>
        ) : null}
      </BaseCard>

      {/* PRICING & NEGOTIATION CARD */}
      <BaseCard style={[styles.priceCard, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border }]}>
        <View style={styles.row}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('agreedPrice')}</Text>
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

        <Text style={[styles.rateValue, { color: colors.primary }]}>
          {formatCurrency(booking.agreedPrice || booking.estimatedRate || booking.indicativePrice || 0)}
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
              {t('pendingOfferBy', { name: currentOffer.proposedBy === 'driver' ? t('you') : t('customerLabel') })}
              {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.negotiateBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowChat(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.negotiateBtnText}>
            💬 {isOfferPending ? (t('respondToOffer') || 'Respond to Price Offer') : (t('chatAndNegotiate') || 'Chat & Negotiate Price')}
          </Text>
        </TouchableOpacity>
      </BaseCard>

      {/* ACTIONS ROW */}
      {booking.status === 'accepted' || booking.status === 'in_progress' ? (
        <View style={{ marginBottom: theme.spacing.md }}>
          <BaseCard style={{ borderColor: colors.primary, borderWidth: 1, backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.primary, marginBottom: 4 }}>
              {booking.status === 'accepted' ? t('tripConfirmedAcceptedTitle') : t('tripInProgressTitle')}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 12 }}>
              {booking.status === 'accepted'
                ? (booking.startConfirmation?.status === 'pending'
                    ? t('arrivalRequestPendingNote')
                    : t('exactPickupUnlockedNote'))
                : t('tripInProgressOpenControlsNote')}
            </Text>
            <PrimaryButton
              title={t('openFullTripControlsBtn')}
              onPress={() => navigation.replace('DriverBookingDetails', { bookingId: booking.id })}
              style={{ backgroundColor: colors.primary }}
            />
          </BaseCard>
        </View>
      ) : (
        <View style={styles.actionRow}>
          <PrimaryButton
            title={t('declineOffer') || 'Reject Request'}
            onPress={() => handleAction('rejected')}
            style={[styles.rejectBtn, { borderColor: colors.danger }, !isActionable && { opacity: 0.5 }]}
            textStyle={{ color: colors.danger }}
            disabled={!isActionable || actionLoading}
          />
          <PrimaryButton
            title={actionLoading ? t('loading') : (t('acceptOffer') || 'Accept Trip')}
            onPress={() => handleAction('accepted')}
            style={[styles.acceptBtn, !isActionable && { opacity: 0.5 }]}
            disabled={!isActionable || actionLoading}
          />
        </View>
      )}

      <BookingChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        booking={booking}
        currentUserRole="driver"
        currentUserName="Driver"
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  errorText: { fontSize: 16, textAlign: 'center' },
  content: { padding: theme.spacing.md },
  warningBox: { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 8, marginBottom: 16, borderColor: '#D97706', borderWidth: 1 },
  warningText: { color: '#D97706', fontWeight: 'bold', textAlign: 'center' },
  card: { marginBottom: theme.spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: theme.spacing.sm },
  name: { fontSize: 18, fontWeight: 'bold' },
  reliab: { color: '#059669', fontSize: 12, marginTop: 4, fontWeight: '500' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  label: { fontSize: 13, marginRight: 16, flexShrink: 0 },
  value: { fontWeight: '600', fontSize: 13, flexShrink: 1, textAlign: 'right' },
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
  rateValue: { fontSize: 24, fontWeight: 'bold', marginVertical: 4 },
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
  privacyNotice: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: theme.radii.standard,
  },
  privacyNoticeText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
  priceCard: { marginBottom: theme.spacing.md, borderWidth: 1 },
  agreedBadge: { backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  agreedBadgeText: { color: '#065F46', fontSize: 11, fontWeight: 'bold' },
  indicativeBadge: { backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  indicativeBadgeText: { color: '#1E40AF', fontSize: 11, fontWeight: '600' },
  pendingOfferBanner: { backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginVertical: 8, borderWidth: 1, borderColor: '#FDE68A' },
  pendingOfferTitle: { fontSize: 13, fontWeight: 'bold', color: '#92400E' },
  pendingOfferSub: { fontSize: 11, color: '#B45309', marginTop: 2 },
  negotiateBtn: { paddingVertical: 10, borderRadius: theme.radii.standard, alignItems: 'center', marginTop: 8 },
  negotiateBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.md, marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl },
  rejectBtn: { flex: 1, backgroundColor: 'transparent', borderWidth: 1 },
  acceptBtn: { flex: 1 },
});