import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, Text, TouchableOpacity, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { calculateDaysCount } from '../../utils/pricingUtils';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDateDisplay = (d: Date) => {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatTimeDisplay = (d: Date) => {
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutesStr} ${ampm}`;
};

export const TripRequirements = ({ route, navigation }: any) => {
  const [tripType, setTripType] = useState<'local' | 'outstation'>('local');
  const [pickupLocation, setPickupLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [time, setTime] = useState<Date | null>(null);
  const [returnTime, setReturnTime] = useState<Date | null>(null);
  const [distanceKm, setDistanceKm] = useState('');
  const [foodArrangement, setFoodArrangement] = useState<'driver_self' | 'provided_by_customer' | 'allowance'>('driver_self');
  const [foodAllowance, setFoodAllowance] = useState('');
  const [accommodation, setAccommodation] = useState<'not_required' | 'provided_by_customer' | 'allowance'>('not_required');
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showReturnTimePicker, setShowReturnTimePicker] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  const [errors, setErrors] = useState<any>({});

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(Platform.OS === 'ios');
    if (currentDate) {
      setDate(currentDate);
      if (errors.date) setErrors({ ...errors, date: null });
    }
  };

  const onEndDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    const currentDate = selectedDate || endDate;
    setShowEndDatePicker(Platform.OS === 'ios');
    if (currentDate) {
      setEndDate(currentDate);
      if (errors.endDate) setErrors({ ...errors, endDate: null });
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    const currentTime = selectedTime || time;
    setShowTimePicker(Platform.OS === 'ios');
    if (currentTime) {
      setTime(currentTime);
    }
  };

  const onReturnTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    const currentTime = selectedTime || returnTime;
    setShowReturnTimePicker(Platform.OS === 'ios');
    if (currentTime) {
      setReturnTime(currentTime);
    }
  };

  const computedDays = date
    ? calculateDaysCount(
        formatDateDisplay(date),
        isMultiDay && endDate ? formatDateDisplay(endDate) : undefined
      )
    : 1;

  const handleSearch = () => {
    const newErrors: any = {};

    if (!pickupLocation.trim()) {
      newErrors.pickupLocation = t('fillAllRequired') || 'Pickup location is required';
    }

    if (!destination.trim()) {
      newErrors.destination =
        tripType === 'local'
          ? (t('localDestinationArea') || 'Enter local destination / service area')
          : (t('destinationCity') || 'Enter destination city (e.g. Pune, Mumbai, Goa)');
    }

    if (!date) {
      newErrors.date = t('fillAllRequired') || 'Start date is required';
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selected = new Date(date);
      selected.setHours(0, 0, 0, 0);
      if (selected < today) {
        newErrors.date = 'Booking date cannot be in the past';
      }
    }

    if (isMultiDay) {
      if (!endDate) {
        newErrors.endDate = t('fillAllRequired') || 'End date is required for multi-day trips';
      } else if (date) {
        const startDay = new Date(date);
        startDay.setHours(0, 0, 0, 0);
        const endDay = new Date(endDate);
        endDay.setHours(0, 0, 0, 0);
        if (endDay < startDay) {
          newErrors.endDate = 'End date cannot be earlier than start date';
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    const formattedStartDate = formatDateDisplay(date!);
    const formattedEndDate = isMultiDay && endDate ? formatDateDisplay(endDate) : formattedStartDate;
    const finalDaysCount = calculateDaysCount(formattedStartDate, formattedEndDate);
    const pickupTimeStr = time ? formatTimeDisplay(time) : '09:00 AM';
    const returnTimeStr = returnTime ? formatTimeDisplay(returnTime) : undefined;
    const foodAllowanceNum = foodArrangement === 'allowance' ? parseFloat(foodAllowance) || 200 : 0;
    const distanceKmNum = distanceKm ? parseFloat(distanceKm) || 0 : undefined;

    const searchParams = {
      tripType,
      location: pickupLocation.trim(),
      destination: destination.trim(),
      date: formattedStartDate,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      isMultiDay,
      daysCount: finalDaysCount,
      time: pickupTimeStr,
      estimatedReturnTime: returnTimeStr,
      distanceKm: distanceKmNum,
      foodArrangement,
      foodAllowanceAmount: foodAllowanceNum,
      accommodation,
      additionalRequirements: additionalRequirements.trim(),
      duration: (finalDaysCount * 8).toString(),
    };

    if (route.params?.preselectedDriver) {
      navigation.navigate('BookingReview', {
        driver: route.params.preselectedDriver,
        searchParams,
      });
    } else {
      navigation.navigate('AvailableDrivers', { searchParams });
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('whereTo')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('tripBookingSubtitle')}</Text>

        {/* TRIP TYPE SELECTION */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('tripType')}</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
              tripType === 'local' && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
            ]}
            onPress={() => setTripType('local')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleBtnText,
                { color: colors.textSecondary },
                tripType === 'local' && styles.toggleBtnTextActive,
              ]}
            >
              {t('localWithinCity')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
              tripType === 'outstation' && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
            ]}
            onPress={() => setTripType('outstation')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleBtnText,
                { color: colors.textSecondary },
                tripType === 'outstation' && styles.toggleBtnTextActive,
              ]}
            >
              {t('outstation')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SCHEDULE SELECTION */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('schedule')}</Text>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
              !isMultiDay && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
            ]}
            onPress={() => setIsMultiDay(false)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleBtnText,
                { color: colors.textSecondary },
                !isMultiDay && styles.toggleBtnTextActive,
              ]}
            >
              {t('singleDay')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
              isMultiDay && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
            ]}
            onPress={() => setIsMultiDay(true)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.toggleBtnText,
                { color: colors.textSecondary },
                isMultiDay && styles.toggleBtnTextActive,
              ]}
            >
              {t('multiDay')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* START DATE */}
        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>{isMultiDay ? `${t('startDate')} *` : `${t('startDate')} *`}</Text>
          <TouchableOpacity
            style={[
              styles.touchableInput,
              { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#FFFFFF' },
              errors.date && styles.inputError,
            ]}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.touchableText, { color: date ? colors.inputText : colors.inputPlaceholder }]}>
              {date ? formatDateDisplay(date) : (isMultiDay ? t('startDate') : t('startDate'))}
            </Text>
          </TouchableOpacity>
          {errors.date ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.date}</Text> : null}
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={date || new Date()}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* END DATE (MULTI-DAY ONLY) */}
        {isMultiDay && (
          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('endDate')} *</Text>
            <TouchableOpacity
              style={[
                styles.touchableInput,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#FFFFFF' },
                errors.endDate && styles.inputError,
              ]}
              onPress={() => setShowEndDatePicker(true)}
              activeOpacity={0.7}
            >
              <Text style={[styles.touchableText, { color: endDate ? colors.inputText : colors.inputPlaceholder }]}>
                {endDate ? formatDateDisplay(endDate) : t('endDate')}
              </Text>
            </TouchableOpacity>
            {errors.endDate ? <Text style={[styles.errorText, { color: colors.danger }]}>{errors.endDate}</Text> : null}
          </View>
        )}

        {isMultiDay && showEndDatePicker && (
          <DateTimePicker
            value={endDate || date || new Date()}
            mode="date"
            display="default"
            onChange={onEndDateChange}
            minimumDate={date || new Date()}
          />
        )}

        {/* SUMMARY BADGE */}
        {date && (
          <View style={[styles.daysBadge, { backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF', borderColor: colors.border }]}>
            <Text style={[styles.daysBadgeText, { color: colors.primary }]}>
              📅 {computedDays} {t('daysCount') || 'Days'} ({t('basicRatePerDay')})
            </Text>
          </View>
        )}

        {/* PICKUP LOCATION & DESTINATION */}
        <FormInput
          label={`${t('pickupLocation')} *`}
          placeholder={t('pickupLocation')}
          value={pickupLocation}
          onChangeText={(val) => {
            setPickupLocation(val);
            if (errors.pickupLocation) setErrors({ ...errors, pickupLocation: null });
          }}
          error={errors.pickupLocation}
        />

        <FormInput
          label={`${tripType === 'local' ? t('localDestinationArea') : t('destinationLocation')} *`}
          placeholder={tripType === 'local' ? t('localDestinationArea') : t('destinationCity')}
          value={destination}
          onChangeText={(val) => {
            setDestination(val);
            if (errors.destination) setErrors({ ...errors, destination: null });
          }}
          error={errors.destination}
        />

        {/* COLLAPSIBLE OPTIONAL DETAILS */}
        <TouchableOpacity
          style={[styles.optionalToggle, { borderBottomColor: colors.border }]}
          onPress={() => setShowOptionalFields(!showOptionalFields)}
          activeOpacity={0.7}
        >
          <Text style={[styles.optionalToggleText, { color: colors.primary }]}>
            {showOptionalFields ? '▼ ' + t('optionalTripDetails') : '▶ ' + t('optionalTripDetails')}
          </Text>
        </TouchableOpacity>

        {showOptionalFields && (
          <View style={[styles.optionalBox, { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border }]}>
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{t('startTime')}</Text>
              <TouchableOpacity
                style={[styles.touchableInput, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' }]}
                onPress={() => setShowTimePicker(true)}
                activeOpacity={0.7}
              >
                <Text style={[styles.touchableText, { color: time ? colors.inputText : colors.inputPlaceholder }]}>
                  {time ? formatTimeDisplay(time) : '09:00 AM'}
                </Text>
              </TouchableOpacity>
            </View>

            {showTimePicker && (
              <DateTimePicker
                value={time || new Date()}
                mode="time"
                display="default"
                onChange={onTimeChange}
              />
            )}

            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{t('estimatedReturnTime')}</Text>
              <TouchableOpacity
                style={[styles.touchableInput, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' }]}
                onPress={() => setShowReturnTimePicker(true)}
                activeOpacity={0.7}
              >
                <Text style={[styles.touchableText, { color: returnTime ? colors.inputText : colors.inputPlaceholder }]}>
                  {returnTime ? formatTimeDisplay(returnTime) : '--:--'}
                </Text>
              </TouchableOpacity>
            </View>

            {showReturnTimePicker && (
              <DateTimePicker
                value={returnTime || new Date()}
                mode="time"
                display="default"
                onChange={onReturnTimeChange}
              />
            )}

            <FormInput
              label={t('distanceKmOptional')}
              placeholder="e.g. 250"
              keyboardType="numeric"
              value={distanceKm}
              onChangeText={setDistanceKm}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('foodArrangement')}</Text>
            <View style={styles.chipRow}>
              {[
                { key: 'driver_self', label: t('foodSelf') },
                { key: 'provided_by_customer', label: t('foodProvided') },
                { key: 'allowance', label: t('foodAllowance') },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.chip,
                    { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' },
                    foodArrangement === opt.key && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                  ]}
                  onPress={() => setFoodArrangement(opt.key as any)}
                >
                  <Text style={[styles.chipText, { color: colors.textSecondary }, foodArrangement === opt.key && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {foodArrangement === 'allowance' && (
              <FormInput
                label={`${t('foodAllowance')} (₹)`}
                placeholder="e.g. 200"
                keyboardType="numeric"
                value={foodAllowance}
                onChangeText={setFoodAllowance}
              />
            )}

            {tripType === 'outstation' && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary, marginTop: 8 }]}>{t('accommodation')}</Text>
                <View style={styles.chipRow}>
                  {[
                    { key: 'not_required', label: t('notRequired') },
                    { key: 'provided_by_customer', label: t('accommodationProvided') },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.chip,
                        { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' },
                        accommodation === opt.key && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                      ]}
                      onPress={() => setAccommodation(opt.key as any)}
                    >
                      <Text style={[styles.chipText, { color: colors.textSecondary }, accommodation === opt.key && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <FormInput
              label={t('notes')}
              placeholder="e.g. Car model, luggage space"
              value={additionalRequirements}
              onChangeText={setAdditionalRequirements}
              multiline
              style={{ height: 60, textAlignVertical: 'top' }}
            />
          </View>
        )}

        <View style={styles.footer}>
          <PrimaryButton title={t('findAvailableDrivers')} onPress={handleSearch} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 13, marginBottom: theme.spacing.md },
  sectionHeading: { fontSize: 14, fontWeight: '700', marginTop: theme.spacing.sm, marginBottom: 8 },
  toggleRow: { flexDirection: 'row', gap: 10, marginBottom: theme.spacing.md },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: theme.radii.standard,
    borderWidth: 1,
  },
  toggleBtnActive: {},
  toggleBtnText: { fontSize: 13, fontWeight: '600' },
  toggleBtnTextActive: { color: '#FFFFFF', fontWeight: 'bold' },
  inputContainer: { marginBottom: theme.spacing.md },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  touchableInput: {
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  touchableText: { fontSize: 15 },
  placeholderText: {},
  inputError: { borderColor: '#EF4444' },
  errorText: { fontSize: 11, marginTop: 4 },
  daysBadge: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
  },
  daysBadgeText: { fontWeight: 'bold', fontSize: 13 },
  optionalToggle: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    marginBottom: theme.spacing.md,
  },
  optionalToggleText: { fontWeight: 'bold', fontSize: 13 },
  optionalBox: {
    padding: theme.spacing.md,
    borderRadius: theme.radii.standard,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: theme.spacing.md },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipActive: {},
  chipText: { fontSize: 12, fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF', fontWeight: 'bold' },
  footer: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.xxl },
});