import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Platform } from 'react-native';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Clock,
  MapPin,
  Plus,
  SlidersHorizontal,
  Utensils,
  X,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { LocationPicker } from '../../components/LocationPicker';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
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

const START_SOON_THRESHOLD_MS = 30 * 60 * 1000;
const DEFAULT_DUTY_HOURS = 8;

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
  const [dutyHours, setDutyHours] = useState<number>(DEFAULT_DUTY_HOURS);
  const dutyHoursCustomized = dutyHours !== DEFAULT_DUTY_HOURS;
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
  const [bottomBarHeight, setBottomBarHeight] = useState(120);

  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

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

  // ── Presentation-only derived values ─────────────────────────────────────
  const startsSoon = (() => {
    if (!date) return false;
    const now = new Date();
    if (date.toDateString() !== now.toDateString()) return false;
    const start = new Date(date);
    if (time) {
      start.setHours(time.getHours(), time.getMinutes(), 0, 0);
    } else {
      start.setHours(9, 0, 0, 0);
    }
    return start.getTime() - now.getTime() < START_SOON_THRESHOLD_MS;
  })();

  const foodTotal =
    foodAllowancePerDay *
    (isMultiDay && endDate && date ? calculateDaysCount(formatDateDisplay(date), formatDateDisplay(endDate)) : 1);

  const vehicleOptions = [
    { key: 'hatchback' as VehicleType, label: t('vehicleHatchback') },
    { key: 'sedan' as VehicleType, label: t('vehicleSedan') },
    { key: 'suv_muv' as VehicleType, label: t('vehicleSuvMuv') },
    { key: 'luxury' as VehicleType, label: t('vehicleLuxury') },
  ];
  const transmissionOptions = [
    { key: 'manual' as TransmissionType, label: t('manualTransmission') },
    { key: 'automatic' as TransmissionType, label: t('autoTransmission') },
  ];
  const selectedVehicleLabel = vehicleOptions.find((v) => v.key === vehicleType)?.label ?? '';
  const selectedTransmissionLabel = transmissionOptions.find((o) => o.key === transmission)?.label ?? '';
  const stopsFull = stops.length >= MAX_INTERMEDIATE_STOPS;

  // Selectable pill: primary + textOnPrimary when selected, sunken surface otherwise.
  const renderPill = (key: string, label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.pill,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[styles.pillText, { color: selected ? colors.textOnPrimary : colors.textSecondary }]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderRail = (marker: React.ReactNode, showLine: boolean) => (
    <View style={styles.railCol}>
      <View style={styles.railMarker}>{marker}</View>
      {showLine ? <View style={[styles.railLine, { backgroundColor: colors.borderStrong }]} /> : null}
    </View>
  );

  const renderPickerTile = (
    icon: React.ReactNode,
    label: string,
    valueText: string | null,
    placeholder: string,
    onPress: () => void,
    error?: string | null,
  ) => (
    <View style={styles.tileCol}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.tile,
          { backgroundColor: colors.surfaceSunken, borderColor: error ? colors.danger : colors.borderSubtle },
        ]}
      >
        {icon}
        <Text
          numberOfLines={1}
          style={[styles.tileText, { color: valueText ? colors.inputText : colors.inputPlaceholder }]}
        >
          {valueText ?? placeholder}
        </Text>
      </TouchableOpacity>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['left', 'right']}>
      <KeyboardAvoidingContainer>
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomBarHeight + theme.spacing.md }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('whereTo')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t('tripBookingSubtitle')}</Text>

        {/* ROUTE CARD: pickup -> stops -> destination */}
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t('trip3_routeTitle')}</Text>

          <View style={styles.routeRow}>
            {renderRail(<CircleDot size={18} color={colors.primary} />, true)}
            <View style={styles.routeBody}>
              <LocationPicker
                label={`${t('pickupLocation')} *`}
                value={pickup}
                onChange={(loc) => {
                  setPickup(loc);
                  if (errors.pickupLocation) setErrors({ ...errors, pickupLocation: null });
                }}
                error={errors.pickupLocation}
                allowCurrentLocation
                allowMapPicker
                mapModalTitle={t('loc4_choosePickupOnMap')}
              />
            </View>
          </View>

          {stops.map((stop, idx) => (
            <View key={stop.id} style={styles.routeRow}>
              {renderRail(
                <View style={[styles.stopNumber, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.stopNumberText, { color: colors.textOnPrimary }]}>{idx + 1}</Text>
                </View>,
                true,
              )}
              <View style={styles.routeBody}>
                <View style={styles.stopControls}>
                  <TouchableOpacity
                    onPress={() => handleMoveStop(idx, -1)}
                    disabled={idx === 0}
                    hitSlop={theme.hitSlop}
                    accessibilityRole="button"
                    accessibilityLabel={t('moveStopUp')}
                    style={[styles.stopIconBtn, { backgroundColor: colors.surfaceSunken, opacity: idx === 0 ? 0.35 : 1 }]}
                  >
                    <ArrowUp size={16} color={colors.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleMoveStop(idx, 1)}
                    disabled={idx === stops.length - 1}
                    hitSlop={theme.hitSlop}
                    accessibilityRole="button"
                    accessibilityLabel={t('moveStopDown')}
                    style={[
                      styles.stopIconBtn,
                      { backgroundColor: colors.surfaceSunken, opacity: idx === stops.length - 1 ? 0.35 : 1 },
                    ]}
                  >
                    <ArrowDown size={16} color={colors.textPrimary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleRemoveStop(idx)}
                    hitSlop={theme.hitSlop}
                    accessibilityRole="button"
                    accessibilityLabel={t('removeStop')}
                    style={[styles.stopIconBtn, { backgroundColor: colors.dangerSoft }]}
                  >
                    <X size={16} color={colors.danger} />
                  </TouchableOpacity>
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
                  allowCurrentLocation={false}
                  allowMapPicker
                  mapModalTitle={t('loc4_chooseStopOnMap')}
                />
              </View>
            </View>
          ))}

          <View style={styles.routeRow}>
            {renderRail(<MapPin size={18} color={colors.danger} />, false)}
            <View style={styles.routeBody}>
              <LocationPicker
                label={`${tripType === 'local' ? t('localDestinationArea') : t('destinationLocation')} *`}
                value={destinationPlace}
                onChange={(loc) => {
                  setDestinationPlace(loc);
                  if (errors.destination) setErrors({ ...errors, destination: null });
                }}
                error={errors.destination}
                allowCurrentLocation={false}
                allowMapPicker
                mapModalTitle={t('loc4_chooseDestinationOnMap')}
              />
            </View>
          </View>

          <View style={[styles.addStopRow, { borderTopColor: colors.borderSubtle }]}>
            <PrimaryButton
              title={t('addStopBtn').replace(/^\+\s*/, '')}
              onPress={handleAddStop}
              disabled={stopsFull}
              variant="ghost"
              size="sm"
              icon={Plus}
            />
            <Text style={[styles.hintText, { color: colors.textSecondary }]} numberOfLines={2}>
              {stopsFull ? t('maxStopsReachedHint', { count: stops.length }) : t('intermediateStopsHint')}
            </Text>
          </View>
        </AppCard>

        {/* TRIP TYPE + DIRECTION */}
        <View style={styles.pairRow}>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('tripType')}</Text>
            <View style={styles.pillStack}>
              {renderPill('local', t('localWithinCity'), tripType === 'local', () => setTripType('local'))}
              {renderPill('outstation', t('outstation'), tripType === 'outstation', () => setTripType('outstation'))}
            </View>
          </View>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('tripDirectionLabel')}</Text>
            <View style={styles.pillStack}>
              {[
                { key: 'round_trip' as TripDirection, label: t('roundTripOption') },
                { key: 'one_way' as TripDirection, label: t('oneWayOption') },
              ].map((dirOpt) =>
                renderPill(dirOpt.key, dirOpt.label, tripDirection === dirOpt.key, () => setTripDirection(dirOpt.key)),
              )}
            </View>
          </View>
        </View>

        {/* VEHICLE + TRANSMISSION */}
        <View style={styles.pairRow}>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('vehicleTypeLabel')}</Text>
            <View style={styles.pillGrid}>
              {vehicleOptions.map((veh) => (
                <View key={veh.key} style={styles.pillGridCell}>
                  {renderPill(veh.key, veh.label, vehicleType === veh.key, () => setVehicleType(veh.key))}
                </View>
              ))}
            </View>
          </View>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('transmissionLabel')}</Text>
            <View style={styles.pillStack}>
              {transmissionOptions.map((trOpt) =>
                renderPill(trOpt.key, trOpt.label, transmission === trOpt.key, () => setTransmission(trOpt.key)),
              )}
            </View>
          </View>
        </View>

        {/* SCHEDULE CARD */}
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, styles.cardTitleInline, { color: colors.textPrimary }]}>{t('schedule')}</Text>
            <View style={[styles.segment, { backgroundColor: colors.surfaceSunken }]}>
              {[
                { key: 'single', label: t('singleDay'), active: !isMultiDay, onPress: () => setIsMultiDay(false) },
                { key: 'multi', label: t('multiDay'), active: isMultiDay, onPress: () => setIsMultiDay(true) },
              ].map((seg) => (
                <TouchableOpacity
                  key={seg.key}
                  onPress={seg.onPress}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: seg.active }}
                  style={[styles.segmentBtn, seg.active && { backgroundColor: colors.primary }]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.segmentText, { color: seg.active ? colors.textOnPrimary : colors.textSecondary }]}
                  >
                    {seg.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.tileRow}>
            {renderPickerTile(
              <Calendar size={18} color={colors.primary} />,
              isMultiDay ? `${t('startDate')} *` : `${t('date')} *`,
              date ? formatDateDisplay(date) : null,
              isMultiDay ? t('startDate') : t('date'),
              () => setShowDatePicker(true),
              errors.date,
            )}
            {isMultiDay
              ? renderPickerTile(
                  <Calendar size={18} color={colors.primary} />,
                  `${t('endDate')} *`,
                  endDate ? formatDateDisplay(endDate) : null,
                  t('endDate'),
                  () => setShowEndDatePicker(true),
                  errors.endDate,
                )
              : renderPickerTile(
                  <Clock size={18} color={colors.primary} />,
                  t('startTime'),
                  time ? formatTimeDisplay(time) : null,
                  '09:00 AM',
                  () => setShowTimePicker(true),
                )}
          </View>

          {isMultiDay ? (
            <View style={styles.tileRow}>
              {renderPickerTile(
                <Clock size={18} color={colors.primary} />,
                t('startTime'),
                time ? formatTimeDisplay(time) : null,
                '09:00 AM',
                () => setShowTimePicker(true),
              )}
              <View style={styles.tileCol} />
            </View>
          ) : null}

          {showDatePicker && (
            <DateTimePicker
              value={date || new Date()}
              mode="date"
              display="default"
              onChange={onDateChange}
              minimumDate={new Date()}
            />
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

          {showTimePicker && (
            <DateTimePicker
              value={time || new Date()}
              mode="time"
              display="default"
              onChange={onTimeChange}
            />
          )}

          {date ? (
            <View style={[styles.daysSummary, { backgroundColor: colors.primarySoft }]}>
              <Calendar size={14} color={colors.primarySoftText} />
              <Text style={[styles.daysSummaryText, { color: colors.primarySoftText }]}>
                {computedDays} {computedDays === 1 ? (t('day') || 'Day') : (t('days') || 'Days')} ({t('basicRatePerDay')})
              </Text>
            </View>
          ) : null}

          {startsSoon ? (
            <View style={[styles.warningBox, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
              <AlertTriangle size={16} color={colors.warningSoftText} />
              <Text style={[styles.warningText, { color: colors.warningSoftText }]}>{t('trip3_startSoonWarning')}</Text>
            </View>
          ) : null}
        </AppCard>

        {/* FOOD ARRANGEMENT */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('foodArrangementPolicy')}</Text>
        <View style={styles.foodRow}>
          {[
            {
              key: 'allowance' as const,
              label: t('foodAllowanceChoice', { rate: foodAllowancePerDay }),
              amount: `₹${foodAllowancePerDay}${t('perDay')}`,
            },
            { key: 'provided_by_customer' as const, label: t('foodProvidedChoice'), amount: '₹0' },
          ].map((opt) => {
            const selected = foodArrangement === opt.key;
            return (
              <AppCard
                key={opt.key}
                variant="outlined"
                padding="md"
                selected={selected}
                onPress={() => setFoodArrangement(opt.key)}
                accessibilityLabel={opt.label}
                style={styles.foodCard}
              >
                <IconBadge icon={Utensils} tone={opt.key === 'allowance' ? 'success' : 'info'} size="sm" />
                <Text style={[styles.foodLabel, { color: colors.textPrimary }]} numberOfLines={2}>
                  {opt.label}
                </Text>
                <Text style={[styles.foodAmount, { color: selected ? colors.primary : colors.textSecondary }]}>
                  {opt.amount}
                </Text>
              </AppCard>
            );
          })}
        </View>
        <Text style={[styles.foodNote, { color: colors.textSecondary }]}>
          {foodArrangement === 'provided_by_customer'
            ? t('foodProvidedNote')
            : `${t('foodAllowanceNote', { rate: foodAllowancePerDay })} ${t('total')}: ₹${foodTotal}`}
        </Text>

        {/* COLLAPSIBLE OPTIONAL DETAILS */}
        <AppCard variant="outlined" padding="md" style={styles.cardGap}>
          <TouchableOpacity
            style={styles.optionalHeader}
            onPress={() => setShowOptionalFields(!showOptionalFields)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t('optionalTripDetails')}
            accessibilityState={{ expanded: showOptionalFields }}
          >
            <IconBadge icon={SlidersHorizontal} tone="primary" size="sm" />
            <Text style={[styles.optionalTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('optionalTripDetails')}
            </Text>
            {!isMultiDay && !showOptionalFields ? (
              <View
                style={[
                  styles.summaryPill,
                  { backgroundColor: dutyHoursCustomized ? colors.primarySoft : colors.surfaceSunken },
                ]}
              >
                <Clock size={12} color={dutyHoursCustomized ? colors.primarySoftText : colors.textSecondary} />
                <Text
                  style={[
                    styles.summaryPillText,
                    { color: dutyHoursCustomized ? colors.primarySoftText : colors.textSecondary },
                  ]}
                >
                  {t('hoursShort', { hours: dutyHours })}
                </Text>
              </View>
            ) : null}
            {showOptionalFields ? (
              <ChevronUp size={18} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={18} color={colors.textSecondary} />
            )}
          </TouchableOpacity>

          {showOptionalFields && (
            <View style={[styles.optionalBody, { borderTopColor: colors.borderSubtle }]}>
              {!isMultiDay && (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('dutyHoursLabel')}</Text>
                  <View style={styles.dutyRow}>
                    {[4, 8, 10, 12, 14].map((hrs) =>
                      renderPill(String(hrs), t('hoursShort', { hours: hrs }), dutyHours === hrs, () =>
                        setDutyHours(hrs),
                      ),
                    )}
                  </View>
                </>
              )}

              <View style={styles.tileRow}>
                {renderPickerTile(
                  <Clock size={18} color={colors.primary} />,
                  t('estimatedReturnTime'),
                  returnTime ? formatTimeDisplay(returnTime) : null,
                  '--:--',
                  () => setShowReturnTimePicker(true),
                )}
                <View style={styles.tileCol} />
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

              {tripType === 'outstation' && (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('accommodation')}</Text>
                  <View style={styles.dutyRow}>
                    {[
                      { key: 'not_required', label: t('notRequired') },
                      { key: 'provided_by_customer', label: t('accommodationProvided') },
                    ].map((opt) =>
                      renderPill(opt.key, opt.label, accommodation === opt.key, () => setAccommodation(opt.key as any)),
                    )}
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
        </AppCard>
      </KeyboardAwareScrollView>

      {/* PINNED BOTTOM CTA */}
      <View
        onLayout={(e) => setBottomBarHeight(e.nativeEvent.layout.height)}
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.surfaceElevated,
            borderTopColor: colors.borderSubtle,
            paddingBottom: insets.bottom + theme.spacing.sm,
          },
        ]}
      >
        <Text style={[styles.bottomSummary, { color: colors.textSecondary }]} numberOfLines={1}>
          {computedDays} {computedDays === 1 ? (t('day') || 'Day') : (t('days') || 'Days')}
          {'  ·  '}
          {selectedVehicleLabel}
          {'  ·  '}
          {selectedTransmissionLabel}
        </Text>
        <PrimaryButton
          title={t('findAvailableDrivers')}
          onPress={handleSearch}
          size="lg"
          fullWidth
          icon={ArrowRight}
        />
      </View>
      </KeyboardAvoidingContainer>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  title: { ...theme.typography.title },
  subtitle: { ...theme.typography.bodyMd, marginBottom: theme.spacing.md },
  cardGap: { marginBottom: theme.spacing.md },
  cardTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },
  cardTitleInline: { marginBottom: 0, flexShrink: 1, marginRight: theme.spacing.sm },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  sectionHeading: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },
  fieldLabel: { ...theme.typography.small, marginBottom: 6 },

  // Route rail
  routeRow: { flexDirection: 'row' },
  railCol: { width: 28, alignItems: 'center' },
  railMarker: { height: 28, justifyContent: 'center', alignItems: 'center' },
  railLine: { width: 2, flex: 1, borderRadius: 1, marginBottom: 2 },
  routeBody: { flex: 1, marginLeft: theme.spacing.sm, position: 'relative' },
  stopNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumberText: { ...theme.typography.micro, ...theme.tabularNums },
  stopControls: {
    position: 'absolute',
    top: -4,
    right: 0,
    flexDirection: 'row',
    gap: 6,
    zIndex: 2,
  },
  stopIconBtn: {
    width: 28,
    height: 28,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addStopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  hintText: { ...theme.typography.small, flex: 1 },

  // Paired selectors
  pairRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  pairCol: { flex: 1 },
  pillStack: { gap: theme.spacing.xs },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 },
  pillGridCell: { width: '50%', paddingHorizontal: 2, paddingBottom: theme.spacing.xs },
  pill: {
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { ...theme.typography.label, fontSize: 13 },

  // Schedule
  segment: { flexDirection: 'row', borderRadius: theme.radii.pill, padding: 3 },
  segmentBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radii.pill },
  segmentText: { ...theme.typography.small, fontWeight: '600' },
  tileRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  tileCol: { flex: 1 },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    gap: theme.spacing.sm,
  },
  tileText: { ...theme.typography.bodyMd, ...theme.tabularNums, flex: 1 },
  errorText: { ...theme.typography.small, marginTop: 4 },
  daysSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    marginBottom: theme.spacing.sm,
  },
  daysSummaryText: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '600' },
  dutyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: 10,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginTop: theme.spacing.xs,
  },
  warningText: { ...theme.typography.small, flex: 1 },

  // Food
  foodRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  foodCard: { flex: 1, gap: 6 },
  foodLabel: { ...theme.typography.label, fontSize: 13 },
  foodAmount: { ...theme.typography.subheading, ...theme.tabularNums },
  foodNote: { ...theme.typography.small, marginBottom: theme.spacing.md },

  // Optional
  optionalHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minHeight: 40 },
  optionalTitle: { ...theme.typography.label, flex: 1 },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
  },
  summaryPillText: { ...theme.typography.small, ...theme.tabularNums, fontWeight: '600' },
  optionalBody: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.md,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  bottomSummary: { ...theme.typography.small, ...theme.tabularNums, marginBottom: theme.spacing.sm, textAlign: 'center' },
});
