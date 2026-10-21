import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { CustomerService } from '../../services/customerService';
import { Booking } from '../../types';
import { formatRating } from '../../utils/formatters';
import { formatCurrency } from '../../utils/pricingUtils';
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

          setBooking(b);
          setError(null);
        } catch (err) {
          console.error('Error hydrating request:', err);
          setError('Unable to load booking request.');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore listen error:', err);
        setError('Unable to load booking request. Please check connection.');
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
        throw new Error('Booking is no longer awaiting action.');
      }
      await BookingService.updateStatus(bookingId, status);
      Alert.alert(t('success') || 'Success', `Booking request ${status}.`, [
        { text: t('ok') || 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert(t('error'), e.message || 'Failed to update booking status.');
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
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('pickupLocation')}:</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.pickupLocation}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('destinationLocation')}:</Text>
          <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.destination || 'As directed'}</Text>
        </View>
        {booking.distanceKm ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>{booking.distanceKm} km</Text>
          </View>
        ) : null}
        {booking.foodArrangement ? (
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{t('foodArrangement')}:</Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {booking.foodArrangement === 'allowance'
                ? `${t('foodAllowance')}: ₹${booking.foodAllowanceAmount}/day`
                : booking.foodArrangement === 'provided_by_customer'
                ? t('foodProvided')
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

        {isOfferPending && (
          <View style={[styles.pendingOfferBanner, isDark && { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={[styles.pendingOfferTitle, isDark && { color: colors.primary }]}>
              {t('pendingOffer')}: {formatCurrency(currentOffer.amount)}
            </Text>
            <Text style={[styles.pendingOfferSub, isDark && { color: colors.textSecondary }]}>
              {t('pendingOfferBy', { name: currentOffer.proposedBy === 'driver' ? t('you') : 'Customer' })}
              {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.negotiateBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowChat(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.negotiateBtnText}>
            💬 {isOfferPending ? `${t('respondToOffer')} / ${t('chatTitle')}` : `${t('chatTitle')} & ${t('proposePrice')}`}
          </Text>
        </TouchableOpacity>
      </BaseCard>

      {/* ACTIONS ROW */}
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
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, alignItems: 'center' },
  label: { fontSize: 13 },
  value: { fontWeight: '600', fontSize: 13, flexShrink: 1, textAlign: 'right' },
  rateValue: { fontSize: 24, fontWeight: 'bold', marginVertical: 4 },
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