import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { BaseCard } from '../../components/BaseCard';
import { formatRating } from '../../utils/formatters';
import { PrimaryButton } from '../../components/PrimaryButton';
import { BookingService } from '../../services/bookingService';
import { calculateDaysCount, calculateIndicativePrice, formatCurrency } from '../../utils/pricingUtils';
import { getAuth } from '@react-native-firebase/auth';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const BookingReview = ({ route, navigation }: any) => {
  const { driver, searchParams } = route.params;
  const [submitting, setSubmitting] = useState(false);

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const isOutstation = searchParams.tripType === 'outstation';
  const daysCount = searchParams.daysCount || calculateDaysCount(searchParams.startDate || searchParams.date, searchParams.endDate);
  
  let applicableDailyRate = isOutstation 
    ? (driver.dailyRateOutstation || Math.round((driver.dailyRateLocal || 800) * 1.25))
    : (driver.dailyRateLocal || (driver.indicativeRate ? driver.indicativeRate * 8 : 800));

  if (daysCount > 1 && driver.multiDayDailyRate && driver.multiDayDailyRate > 0) {
    applicableDailyRate = driver.multiDayDailyRate;
  }

  const estimatedCost = calculateIndicativePrice({
    tripType: searchParams.tripType || 'local',
    daysCount,
    dailyRateLocal: driver.dailyRateLocal,
    dailyRateOutstation: driver.dailyRateOutstation,
    multiDayDailyRate: driver.multiDayDailyRate,
    indicativeHourlyRate: driver.indicativeRate,
    foodAllowanceAmount: searchParams.foodAllowanceAmount,
  });

  const handleRequest = async () => {
    setSubmitting(true);
    const uid = getAuth().currentUser?.uid || 'unknown';
    const newBooking = await BookingService.createBookingRequest({
      customerId: uid,
      driverId: driver.id,
      date: searchParams.date,
      startDate: searchParams.startDate || searchParams.date,
      endDate: searchParams.endDate || searchParams.date,
      isMultiDay: !!searchParams.isMultiDay,
      daysCount,
      tripType: searchParams.tripType || 'local',
      destination: searchParams.destination || (isOutstation ? 'Outstation' : 'Local'),
      startTime: searchParams.time || '09:00 AM',
      estimatedPickupTime: searchParams.time,
      estimatedReturnTime: searchParams.estimatedReturnTime,
      distanceKm: searchParams.distanceKm,
      foodArrangement: searchParams.foodArrangement,
      foodAllowanceAmount: searchParams.foodAllowanceAmount,
      accommodation: searchParams.accommodation,
      additionalRequirements: searchParams.additionalRequirements,
      durationHours: parseInt(searchParams.duration, 10) || (daysCount * 8),
      pickupLocation: searchParams.location,
      serviceType: isOutstation ? 'outstation_daily' : 'local_daily',
      indicativePrice: estimatedCost,
      estimatedRate: estimatedCost,
    });
    setSubmitting(false);
    navigation.navigate('BookingRequestSent', { booking: newBooking });
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('reviewBooking')}</Text>
      
      <BaseCard>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('selectedDriver')}</Text>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{driver.name} (★ {formatRating(driver.avgRating)})</Text>
        <Text style={[styles.rateInfo, { color: colors.primary }]}>
          {t('basicRatePerDay')}: ₹{applicableDailyRate}/day ({isOutstation ? t('outstation') : t('localWithinCity')})
        </Text>
        {driver.customTerms ? (
          <Text style={[styles.termsNote, { color: colors.textSecondary }]}>
            📝 {driver.customTerms}
          </Text>
        ) : null}
      </BaseCard>

      <BaseCard>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('tripSummary')}</Text>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('tripType')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{isOutstation ? t('outstation') : t('localWithinCity')}</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('schedule')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>
            {searchParams.isMultiDay && searchParams.endDate && searchParams.endDate !== searchParams.date
              ? `${searchParams.date} - ${searchParams.endDate} (${daysCount} ${t('daysCount') || 'Days'})`
              : `${searchParams.date} (1 ${t('day') || 'Day'})`}
          </Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('startTime')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.time || '09:00 AM'}</Text>
        </View>
        {searchParams.estimatedReturnTime ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('estimatedReturnTime')}:</Text>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.estimatedReturnTime}</Text>
          </View>
        ) : null}
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('pickupLocation')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.location}</Text>
        </View>
        <View style={[styles.row, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('destinationLocation')}:</Text>
          <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.destination || (isOutstation ? t('outstation') : t('localWithinCity'))}</Text>
        </View>
        {searchParams.distanceKm ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('distanceKmOptional')}:</Text>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>{searchParams.distanceKm} km</Text>
          </View>
        ) : null}
        {searchParams.foodAllowanceAmount && searchParams.foodAllowanceAmount > 0 ? (
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.textSecondary }]}>{t('foodAllowance')}:</Text>
            <Text style={[styles.rowValue, { color: colors.textPrimary }]}>₹{searchParams.foodAllowanceAmount}/day</Text>
          </View>
        ) : null}
      </BaseCard>

      <BaseCard style={[styles.estimateCard, { backgroundColor: isDark ? colors.surface : '#EFF6FF', borderColor: colors.primary }]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('estimatedIndicativeAmount')}</Text>
        <Text style={[styles.estimateTotal, { color: colors.primary }]}>{formatCurrency(estimatedCost)}</Text>
        <Text style={[styles.estimateBreakdown, { color: isDark ? colors.textSecondary : '#1E40AF' }]}>
          ({daysCount} {t('daysCount') || 'days'} × ₹{applicableDailyRate}/day
          {searchParams.foodAllowanceAmount ? ` + ${t('foodAllowance')}` : ''})
        </Text>
        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          💡 {t('negotiateDisclaimer')}
        </Text>
      </BaseCard>

      <PrimaryButton 
        title={submitting ? t('sendingRequest') : t('sendBookingRequest')} 
        onPress={handleRequest} 
        disabled={submitting}
        style={styles.button}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  title: { fontSize: 24, fontWeight: '700', marginBottom: theme.spacing.lg },
  label: { fontSize: 12, marginBottom: 4 },
  value: { fontSize: 16, fontWeight: '600' },
  rateInfo: { fontSize: 13, marginTop: 4, fontWeight: '600' },
  termsNote: { fontSize: 12, marginTop: 4, fontStyle: 'italic' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1 },
  rowLabel: {},
  rowValue: { fontWeight: '500', flexShrink: 1, textAlign: 'right' },
  estimateCard: { borderWidth: 1, marginTop: theme.spacing.sm },
  estimateTotal: { fontSize: 28, fontWeight: 'bold', marginVertical: 4 },
  estimateBreakdown: { fontSize: 12, marginBottom: 8 },
  disclaimer: { fontSize: 11, lineHeight: 16, marginTop: 4 },
  button: { marginTop: theme.spacing.xl, marginBottom: theme.spacing.xxl }
});