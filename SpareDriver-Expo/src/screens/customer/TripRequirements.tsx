import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Text, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { LocationPicker } from '../../components/LocationPicker';
import { StandardRateCard, TransmissionType, TripDirection, TripLocation, VehicleType } from '../../types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { calculateDaysCount } from '../../utils/pricingUtils';
import { MAX_INTERMEDIATE_STOPS } from '../../utils/locationUtils';
import { RateCardService } from '../../services/rateCardService';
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
  const [pickup, setPickup] = useState<TripLocation | undefined>(undefined);
  const [stops, setStops] = useState<Array<{ id: string; location?: TripLocation }>>([]);
  const [destinationPlace, setDestinationPlace] = useState<TripLocation | undefined>(undefined);
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [date, setDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  const [time, setTime] = useState<Date | null>(null);
  const [returnTime, setReturnTime] = useState<Date | null>(null);
  const [distanceKm, setDistanceKm] = useState('');
  const [tripDirection, setTripDirection] = useState<TripDirection>('round_trip');
  const [vehicleType, setVehicleType] = useState<VehicleType>('sedan');
  const [transmission, setTransmission] = useState<TransmissionType>('manual');
  const [dutyHours, setDutyHours] = useState<number>(8);
  const [foodArrangement, setFoodArrangement] = useState<'allowance' | 'provided_by_customer'>('allowance');
  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const foodAllowancePerDay = rateCard.foodAllowancePerDay ?? 500;
  const [accommodation, setAccommodation] = useState<'not_required' | 'provided_by_customer' | 'allowance'>('not_required');
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  useEffect(() => {
    let active = true;
    RateCardService.getActiveRateCard().then((card) => {
      if (active && card) setRateCard(card);
    });
    return () => {
      active = false;
    };
  }, []);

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

  const handleAddStop = () => {
    if (stops.length >= MAX_INTERMEDIATE_STOPS) return;
    setStops((prev) => [...prev, { id: `stop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }]);
  };

  const handleMoveStop = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stops.length) return;
    setStops((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleRemoveStop = (index: number) => {
    setStops((prev) => prev.filter((_, idx) => idx !== index));
    setErrors((prev: any) => {
      const next = { ...prev };
      delete next[`stop_${index}`];
      return next;
    });
  };

  const handleSearch = () => {
    const newErrors: any = {};

    if (!pickup) {
      newErrors.pickupLocation = t('fillAllRequired') || 'Pickup location is required';
    }

    stops.forEach((s, idx) => {
      if (!s.location) {
        newErrors[`stop_${idx}`] = t('enterStopOrRemove');
      }
    });

    if (!destinationPlace) {
      newErrors.destination =
        tripType === 'local'
          ? (t('localDestinationArea') || 'Enter local destination / service area')
          : (t('destinationCity') || 'Enter destination city (e.g. Pune, Goa, Mumbai, Belagavi)');
    }

    if (!date) {
      newErrors.date = t('fillAllRequired') || 'Start date is required';
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selected = new Date(date);
      selected.setHours(0, 0, 0, 0);
      if (selected < today) {
        newErrors.date = t('bookingDatePastError');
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
          newErrors.endDate = t('endDateBeforeStartError');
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
    const foodAllowanceNum = foodArrangement === 'provided_by_customer' ? 0 : foodAllowancePerDay;
    const distanceKmNum = distanceKm ? parseFloat(distanceKm) || 0 : undefined;

    const validStops = stops.map((s) => s.location).filter((loc): loc is TripLocation => !!loc);

    const searchParams = {
      tripType,
      tripDirection,
      vehicleType,
      transmission,
      location: pickup!.address,
      destination: destinationPlace!.address,
      pickup,
      stops: validStops,
      destinationPlace,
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
      duration: (isMultiDay ? finalDaysCount * 8 : dutyHours).toString(),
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
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['left', 'right']}>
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

        {/* TRIP DIRECTION SELECTION */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('tripDirectionLabel')}</Text>
        <View style={styles.toggleRow}>
          {[
            { key: 'round_trip' as TripDirection, label: t('roundTripOption') },
            { key: 'one_way' as TripDirection, label: t('oneWayOption') },
          ].map((dirOpt) => (
            <TouchableOpacity
              key={dirOpt.key}
              style={[
                styles.toggleBtn,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
                tripDirection === dirOpt.key && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
              ]}
              onPress={() => setTripDirection(dirOpt.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: colors.textSecondary },
                  tripDirection === dirOpt.key && styles.toggleBtnTextActive,
                ]}
              >
                {dirOpt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* VEHICLE CLASS & TRANSMISSION */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('vehicleTypeLabel')}</Text>
        <View style={styles.chipRow}>
          {[
            { key: 'hatchback' as VehicleType, label: t('vehicleHatchback') },
            { key: 'sedan' as VehicleType, label: t('vehicleSedan') },
            { key: 'suv_muv' as VehicleType, label: t('vehicleSuvMuv') },
            { key: 'luxury' as VehicleType, label: t('vehicleLuxury') },
          ].map((veh) => (
            <TouchableOpacity
              key={veh.key}
              style={[
                styles.chip,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
                vehicleType === veh.key && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
              ]}
              onPress={() => setVehicleType(veh.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: colors.textSecondary },
                  vehicleType === veh.key && styles.chipTextActive,
                ]}
              >
                {veh.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('transmissionLabel')}</Text>
        <View style={styles.toggleRow}>
          {[
            { key: 'manual' as TransmissionType, label: t('manualTransmission') },
            { key: 'automatic' as TransmissionType, label: t('autoTransmission') },
          ].map((trOpt) => (
            <TouchableOpacity
              key={trOpt.key}
              style={[
                styles.toggleBtn,
                { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' },
                transmission === trOpt.key && [styles.toggleBtnActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
              ]}
              onPress={() => setTransmission(trOpt.key)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: colors.textSecondary },
                  transmission === trOpt.key && styles.toggleBtnTextActive,
                ]}
              >
                {trOpt.label}
              </Text>
            </TouchableOpacity>
          ))}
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
          <Text style={[styles.label, { color: colors.textPrimary }]}>{isMultiDay ? `${t('startDate')} *` : `${t('date')} *`}</Text>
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
              {date ? formatDateDisplay(date) : (isMultiDay ? t('startDate') : t('date'))}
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
              📅 {computedDays} {computedDays === 1 ? (t('day') || 'Day') : (t('days') || 'Days')} ({t('basicRatePerDay')})
            </Text>
          </View>
        )}

        {/* PICKUP LOCATION */}
        <LocationPicker
          label={`${t('pickupLocation')} *`}
          value={pickup}
          onChange={(loc) => {
            setPickup(loc);
            if (errors.pickupLocation) setErrors({ ...errors, pickupLocation: null });
          }}
          error={errors.pickupLocation}
        />

        {/* INTERMEDIATE STOPS SECTION */}
        <View style={[styles.stopsSection, { borderLeftColor: colors.primary + '55' }]}>
          <View style={styles.stopsHeaderRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 2 }]}>
                {t('intermediateStopsSection')}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                {stops.length >= MAX_INTERMEDIATE_STOPS
                  ? t('maxStopsReachedHint', { count: stops.length })
                  : t('intermediateStopsHint')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleAddStop}
              disabled={stops.length >= MAX_INTERMEDIATE_STOPS}
              style={[
                styles.addStopBtn,
                {
                  borderColor: stops.length >= MAX_INTERMEDIATE_STOPS ? colors.border : colors.primary,
                  backgroundColor: stops.length >= MAX_INTERMEDIATE_STOPS
                    ? (isDark ? colors.surface : '#F1F5F9')
                    : colors.primary + '14',
                },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.addStopBtnText,
                  { color: stops.length >= MAX_INTERMEDIATE_STOPS ? colors.textSecondary : colors.primary },
                ]}
              >
                {t('addStopBtn')}
              </Text>
            </TouchableOpacity>
          </View>

          {stops.map((stop, idx) => (
            <View
              key={stop.id}
              style={[
                styles.stopCard,
                { backgroundColor: isDark ? colors.surface : '#F8FAFC', borderColor: colors.border },
              ]}
            >
              <View style={styles.stopCardHeader}>
                <View style={styles.stopBadgeRow}>
                  <View style={[styles.stopIndexBadge, { backgroundColor: '#F59E0B' }]}>
                    <Text style={styles.stopIndexBadgeText}>{idx + 1}</Text>
                  </View>
                  <Text style={[styles.stopTitleText, { color: colors.textPrimary }]}>
                    {t('intermediateStopLabel', { index: idx + 1 })}
                  </Text>
                </View>
                <View style={styles.stopControls}>
                  <TouchableOpacity
                    onPress={() => handleMoveStop(idx, -1)}
                    disabled={idx === 0}
                    style={[styles.stopActionBtn, { borderColor: colors.border, opacity: idx === 0 ? 0.35 : 1 }]}
                  >
                    <Text style={[styles.stopActionText, { color: colors.textPrimary }]}>{t('moveStopUp')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleMoveStop(idx, 1)}
                    disabled={idx === stops.length - 1}
                    style={[styles.stopActionBtn, { borderColor: colors.border, opacity: idx === stops.length - 1 ? 0.35 : 1 }]}
                  >
                    <Text style={[styles.stopActionText, { color: colors.textPrimary }]}>{t('moveStopDown')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleRemoveStop(idx)}
                    style={[styles.stopActionBtn, { borderColor: colors.danger + '66' }]}
                  >
                    <Text style={[styles.stopActionText, { color: colors.danger }]}>{t('removeStop')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <LocationPicker
                label={t('intermediateStopLabel', { index: idx + 1 })}
                value={stop.location}
                onChange={(loc) => {
                  setStops((prev) => prev.map((item, i) => (i === idx ? { ...item, location: loc } : item)));
                  if (errors[`stop_${idx}`]) {
                    setErrors((prev: any) => ({ ...prev, [`stop_${idx}`]: null }));
                  }
                }}
                error={errors[`stop_${idx}`]}
              />
            </View>
          ))}
        </View>

        {/* FINAL DESTINATION */}
        <LocationPicker
          label={`${tripType === 'local' ? t('localDestinationArea') : t('destinationLocation')} *`}
          value={destinationPlace}
          onChange={(loc) => {
            setDestinationPlace(loc);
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
              placeholder={t('exampleDistancePlaceholder')}
              keyboardType="numeric"
              value={distanceKm}
              onChangeText={setDistanceKm}
            />

            {!isMultiDay && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>{t('dutyHoursLabel')}</Text>
                <View style={styles.chipRow}>
                  {[4, 8, 10, 12, 14].map((hrs) => (
                    <TouchableOpacity
                      key={hrs}
                      style={[
                        styles.chip,
                        { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' },
                        dutyHours === hrs && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                      ]}
                      onPress={() => setDutyHours(hrs)}
                    >
                      <Text style={[styles.chipText, { color: colors.textSecondary }, dutyHours === hrs && styles.chipTextActive]}>
                        {t('hoursShort', { hours: hrs })}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {/* DRIVER FOOD ARRANGEMENT (2 ACTIVE CHOICES ONLY: ALLOWANCE vs PROVIDED BY CUSTOMER) */}
            <Text style={[styles.label, { color: colors.textPrimary, marginTop: 4 }]}>{t('foodArrangementPolicy')}</Text>
            <View style={styles.chipRow}>
              {[
                { key: 'allowance' as const, label: t('foodAllowanceChoice', { rate: foodAllowancePerDay }) },
                { key: 'provided_by_customer' as const, label: t('foodProvidedChoice') },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.chip,
                    { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF' },
                    foodArrangement === opt.key && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                  ]}
                  onPress={() => setFoodArrangement(opt.key)}
                >
                  <Text style={[styles.chipText, { color: colors.textSecondary }, foodArrangement === opt.key && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View
              style={[
                styles.foodAllowanceCard,
                {
                  backgroundColor:
                    foodArrangement === 'provided_by_customer'
                      ? isDark ? colors.surfaceVariant : '#EFF6FF'
                      : isDark ? colors.surfaceVariant : '#F0FDF4',
                  borderColor:
                    foodArrangement === 'provided_by_customer'
                      ? isDark ? colors.border : '#BFDBFE'
                      : isDark ? colors.border : '#BBF7D0',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Text style={{ fontSize: 16, marginRight: 6 }}>🍽️</Text>
                <Text
                  style={[
                    styles.foodAllowanceTitle,
                    { color: isDark ? colors.textPrimary : foodArrangement === 'provided_by_customer' ? '#1E40AF' : '#166534' },
                  ]}
                >
                  {foodArrangement === 'provided_by_customer' ? t('foodProvided') : t('foodAllowance')}
                </Text>
              </View>
              <Text
                style={[
                  styles.foodAllowanceAmountText,
                  { color: isDark ? colors.primary : foodArrangement === 'provided_by_customer' ? '#1D4ED8' : '#15803D' },
                ]}
              >
                {foodArrangement === 'provided_by_customer'
                  ? '₹0'
                  : `₹${foodAllowancePerDay}${t('perDay')} (${t('total')}: ₹${foodAllowancePerDay * (isMultiDay && endDate && date ? calculateDaysCount(formatDateDisplay(date), formatDateDisplay(endDate)) : 1)})`}
              </Text>
              <Text
                style={[
                  styles.foodAllowanceDescription,
                  { color: isDark ? colors.textSecondary : foodArrangement === 'provided_by_customer' ? '#1E3A8A' : '#166534' },
                ]}
              >
                {foodArrangement === 'provided_by_customer'
                  ? t('foodProvidedNote')
                  : t('foodAllowanceNote', { rate: foodAllowancePerDay })}
              </Text>
            </View>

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
              placeholder={t('notesPlaceholder')}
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
  foodAllowanceCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  foodAllowanceTitle: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  foodAllowanceAmountText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  foodAllowanceDescription: {
    fontSize: 11,
    lineHeight: 16,
  },
  stopsSection: {
    borderLeftWidth: 2,
    paddingLeft: 12,
    marginBottom: theme.spacing.md,
  },
  stopsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addStopBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  addStopBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stopCard: {
    borderWidth: 1,
    borderRadius: theme.radii.standard,
    padding: 10,
    marginBottom: 10,
  },
  stopCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 6,
  },
  stopBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stopIndexBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopIndexBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  stopTitleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stopControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stopActionBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stopActionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  footer: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.xxl },
});