import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../theme';
import { Booking } from '../types';
import { StatusBadge } from './StatusBadge';
import { BaseCard } from './BaseCard';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency } from '../utils/pricingUtils';

export const BookingCard = ({ booking, onPress }: { booking: Booking; onPress: () => void }) => {
  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();
  const driver = booking.driverSummary;

  const displayPrice = booking.agreedPrice
    ? `${formatCurrency(booking.agreedPrice)} (${t('agreedPrice')})`
    : booking.currentOffer && booking.currentOffer.status === 'pending'
    ? `${formatCurrency(booking.currentOffer.amount)} (${t('pendingOffer')})`
    : `Est. ${formatCurrency(booking.estimatedRate || booking.indicativePrice || 0)}`;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <BaseCard style={styles.container}>
        <View style={styles.header}>
          <StatusBadge status={booking.status} />
          {booking.isReplacement && (
            <Text
              style={[
                styles.replacementTag,
                {
                  backgroundColor: isDark ? '#78350F' : '#FEF3C7',
                  color: isDark ? '#FDE68A' : '#D97706',
                },
              ]}
            >
              Replacement
            </Text>
          )}
        </View>
        <Text style={[styles.driverName, { color: colors.textPrimary }]}>
          {driver?.name || 'Driver pending...'}
        </Text>
        <Text style={[styles.details, { color: colors.textSecondary }]}>
          {booking.date} at {booking.startTime}
        </Text>
        <Text style={[styles.details, { color: colors.textSecondary }]}>
          {booking.durationHours} hrs • Pickup: {booking.pickupLocation}
        </Text>
        <Text style={[styles.rate, { color: colors.primary }]}>{displayPrice}</Text>
      </BaseCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  replacementTag: {
    color: '#D97706',
    fontSize: 10,
    fontWeight: 'bold',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  driverName: { fontSize: 16, fontWeight: 'bold' },
  details: { marginTop: 4, fontSize: 12 },
  rate: { marginTop: 8, fontWeight: 'bold', fontSize: 14 },
});
