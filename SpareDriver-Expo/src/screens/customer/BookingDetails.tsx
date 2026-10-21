import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { theme } from '../../theme';
import { BookingService } from '../../services/bookingService';
import { DriverService } from '../../services/driverService';
import { Booking } from '../../types';
import { BaseCard } from '../../components/BaseCard';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingChatModal } from '../../components/BookingChatModal';
import { formatCurrency } from '../../utils/pricingUtils';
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

          setBooking(b);
          setError(null);
        } catch (err: any) {
          console.error('Error hydrating booking doc:', err);
          setError('Failed to process booking details.');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Firestore onSnapshot error for booking:', err);
        setError('Unable to load booking details. Please check your network connection.');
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
            Alert.alert(t('error'), e.message || 'Failed to cancel booking.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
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
          <StatusBadge status={booking.status} />
          <Text style={[styles.idText, { color: colors.textSecondary }]}>#{booking.id.substring(0, 8)}</Text>
        </View>

        <Text style={[styles.driverName, { color: colors.textPrimary }]}>{booking.driverSummary?.name || 'Driver Assigned'}</Text>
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

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}:</Text>
          <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.pickupLocation}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}:</Text>
          <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.destination || 'As directed'}</Text>
        </View>

        {booking.distanceKm ? (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.infoValue, { color: colors.textPrimary }]}>{booking.distanceKm} km</Text>
          </View>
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
            ? 'Final mutually agreed trip price settled directly with driver.'
            : 'Initial estimate based on daily rates. You and the driver can negotiate.'}
        </Text>

        {isOfferPending && (
          <View style={[styles.pendingOfferBanner, isDark && { backgroundColor: colors.surfaceVariant, borderColor: colors.border }]}>
            <Text style={[styles.pendingOfferTitle, isDark && { color: colors.primary }]}>
              {t('pendingOffer')}: {formatCurrency(currentOffer.amount)}
            </Text>
            <Text style={[styles.pendingOfferSub, isDark && { color: colors.textSecondary }]}>
              {t('pendingOfferBy', { name: currentOffer.proposedBy === 'customer' ? t('you') : 'Driver' })}
              {currentOffer.note ? ` • "${currentOffer.note}"` : ''}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.chatButton, { backgroundColor: colors.primary }]}
          onPress={() => setShowChat(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.chatButtonText}>
            💬 {isOfferPending ? `${t('respondToOffer')} / ${t('chatTitle')}` : `${t('chatTitle')} & ${t('proposePrice')}`}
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
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  infoLabel: { fontSize: 13 },
  infoValue: { fontWeight: '600', fontSize: 13, flexShrink: 1, textAlign: 'right' },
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
  priceDescription: { fontSize: 12, lineHeight: 16, marginBottom: 12 },
  pendingOfferBanner: { backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#FDE68A' },
  pendingOfferTitle: { fontSize: 13, fontWeight: 'bold', color: '#92400E' },
  pendingOfferSub: { fontSize: 11, color: '#B45309', marginTop: 2 },
  chatButton: { paddingVertical: 12, borderRadius: theme.radii.standard, alignItems: 'center' },
  chatButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  actionsContainer: { marginTop: theme.spacing.md, paddingTop: theme.spacing.sm },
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