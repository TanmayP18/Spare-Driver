import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { CircleDot, MapPin, RefreshCw } from 'lucide-react-native';
import { theme } from '../theme';
import { Booking } from '../types';
import { StatusBadge } from './StatusBadge';
import { AppCard } from './AppCard';
import { Avatar } from './Avatar';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/pricingUtils';
import { formatBookingDates, getEffectiveBookingPricing } from '../utils/tripExtensionUtils';

type AccentTone = 'warning' | 'accent' | 'info' | 'danger' | 'success' | 'primary' | 'neutral';

/** Mirrors StatusBadge's tone mapping so the strip and badge always agree. */
const accentToneFor = (booking: Booking): AccentTone => {
  switch (booking.status) {
    case 'requested':
    case 'awaiting_confirmation_payment':
      return 'warning';
    case 'negotiating':
      return 'accent';
    case 'accepted':
      if (booking.startConfirmation?.status === 'pending') return 'info';
      if ((booking.startConfirmation?.status as string) === 'safety_concern') return 'danger';
      return 'success';
    case 'in_progress':
      return 'success';
    case 'completed':
      return 'neutral';
    default:
      return 'danger';
  }
};

export const BookingCard = ({
  booking,
  onPress,
  headerRight,
}: {
  booking: Booking;
  onPress: () => void;
  headerRight?: React.ReactNode;
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const driver = booking.driverSummary;

  const pricing = getEffectiveBookingPricing(booking);
  const priceAmount = pricing.isAgreed
    ? formatCurrency(pricing.effectiveTotal)
    : booking.currentOffer && booking.currentOffer.status === 'pending'
    ? formatCurrency(booking.currentOffer.amount)
    : `${t('estimatedPrefix')}${formatCurrency(pricing.effectiveTotal)}`;
  const priceCaption = pricing.isAgreed
    ? t('agreedPrice')
    : booking.currentOffer && booking.currentOffer.status === 'pending'
    ? t('pendingOffer')
    : '';

  const tone = accentToneFor(booking);
  const accentColor: Record<AccentTone, string> = {
    warning: colors.warning,
    accent: colors.accent,
    info: colors.info,
    danger: colors.danger,
    success: colors.success,
    primary: colors.primary,
    neutral: colors.borderStrong,
  };

  const destination = booking.destination || booking.destinationArea;
  const driverName = driver?.name || t('driverPendingLabel');

  return (
    <AppCard
      onPress={onPress}
      padding="none"
      style={styles.container}
      accessibilityLabel={`${driverName}, ${t('dateAtTime', { date: formatBookingDates(booking), time: booking.startTime })}`}
    >
      <View style={[styles.accentStrip, { backgroundColor: accentColor[tone] }]} />
      <View style={styles.body}>
        {/* Top row: status + date/time */}
        <View style={styles.topRow}>
          <View style={styles.badgeRow}>
            <StatusBadge status={booking.status} booking={booking} size="sm" />
            {booking.isReplacement && (
              <View style={[styles.replacementTag, { backgroundColor: colors.warningSoft }]}>
                <RefreshCw size={11} color={colors.warningSoftText} strokeWidth={2.5} />
                <Text style={[styles.replacementText, { color: colors.warningSoftText }]}>
                  {t('replacementBadge')}
                </Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
            <Text
              style={[styles.dateText, { color: colors.textSecondary }]}
            >
              {t('dateAtTime', { date: formatBookingDates(booking), time: booking.startTime })}
            </Text>
            {headerRight}
          </View>
        </View>

        {/* Mini route */}
        <View style={styles.route}>
          <View style={styles.routeRow}>
            <View style={styles.routeIconCol}>
              <CircleDot size={14} color={colors.primary} strokeWidth={2.5} />
            </View>
            <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
              {booking.pickupLocation}
            </Text>
          </View>
          {destination ? (
            <>
              <View style={styles.routeIconCol}>
                <View style={[styles.routeConnector, { backgroundColor: colors.border }]} />
              </View>
              <View style={styles.routeRow}>
                <View style={styles.routeIconCol}>
                  <MapPin size={14} color={colors.danger} strokeWidth={2.5} />
                </View>
                <Text style={[styles.routeText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {destination}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

        {/* Footer: driver + fare */}
        <View style={styles.footer}>
          <View style={styles.driverCol}>
            <Avatar
              name={driver?.name || t('driverLabel')}
              initials={driver?.initials}
              photoUrl={driver?.photoUrl}
              size={32}
              style={styles.avatar}
            />
            <View style={styles.driverTextCol}>
              <Text style={[styles.driverName, { color: colors.textPrimary }]} numberOfLines={1}>
                {driverName}
              </Text>
              <Text style={[styles.duration, { color: colors.textSecondary }]}>
                {booking.durationHours} {t('hrsUnit')}
              </Text>
            </View>
          </View>
          <View style={styles.fareCol}>
            <Text style={[styles.fare, { color: colors.textPrimary }]}>
              {priceAmount}
            </Text>
            {priceCaption ? (
              <Text style={[styles.fareCaption, { color: colors.textSecondary }]}>
                {priceCaption}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </AppCard>
  );
};

const STRIP_W = 4;

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.sm + theme.spacing.xs },
  accentStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: STRIP_W,
    borderTopLeftRadius: theme.radii.lg,
    borderBottomLeftRadius: theme.radii.lg,
  },
  body: {
    paddingVertical: theme.spacing.sm + theme.spacing.xs,
    paddingRight: theme.spacing.md,
    paddingLeft: theme.spacing.md + STRIP_W,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    flexShrink: 1,
    marginRight: theme.spacing.sm,
  },
  replacementTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: theme.spacing.xs + 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
  },
  replacementText: { ...theme.typography.micro, marginLeft: 3 },
  dateText: { ...theme.typography.small, ...theme.tabularNums, flexShrink: 1 },
  route: { marginTop: theme.spacing.sm + theme.spacing.xs },
  routeRow: { flexDirection: 'row', alignItems: 'center' },
  routeIconCol: { width: 22, alignItems: 'center' },
  routeConnector: { width: 2, height: 10, borderRadius: 1, marginVertical: 2 },
  routeText: { ...theme.typography.bodyMd, flex: 1, marginLeft: theme.spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: theme.spacing.sm + theme.spacing.xs },
  footer: { flexDirection: 'row', alignItems: 'center' },
  driverCol: { flex: 1, marginRight: 10, flexDirection: 'row', alignItems: 'center' },
  avatar: { marginRight: theme.spacing.sm },
  driverTextCol: { flex: 1 },
  driverName: { ...theme.typography.label },
  duration: { ...theme.typography.small, ...theme.tabularNums },
  fareCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    maxWidth: '48%',
  },
  fare: {
    ...theme.typography.label,
    ...theme.tabularNums,
    textAlign: 'right',
  },
  fareCaption: {
    ...theme.typography.micro,
    textAlign: 'right',
    marginTop: 1,
  },
});
