import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Platform, TextInput } from 'react-native';
import { KeyboardAvoidingContainer, KeyboardAwareScrollView } from '../../components/KeyboardAwareScrollView';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { appAlert } from '../../utils/appDialog';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  ChevronDown,
  ChevronUp,
  Car,
  Check,
  CircleDot,
  Clock,
  Lock,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Utensils,
  X,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { LocationPicker } from '../../components/LocationPicker';
import { AppCard } from '../../components/AppCard';
import { IconBadge } from '../../components/IconBadge';
import { Booking, StandardRateCard, TransmissionType, TripDirection, TripLocation, VehicleType, BookingMode, GuardianDetails, CarDropDetails } from '../../types';
import { BookingModeSelector } from '../../components/BookingModeSelector';
import { validateCarDropDetails, validateGuardianDetails } from '../../utils/bookingModeUtils';
import { PrimaryButton } from '../../components/PrimaryButton';
import { calculateDaysCount, formatCurrency } from '../../utils/pricingUtils';
import { FOOD_ALLOWANCE_PER_DAY } from '../../utils/rateCardUtils';
import { MAX_INTERMEDIATE_STOPS, manualLocation } from '../../utils/locationUtils';
import { RateCardService } from '../../services/rateCardService';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { getAuth } from '@react-native-firebase/auth';
import { UserPrivateService } from '../../services/userPrivateService';
import { TravelCompanyService } from '../../services/travelCompanyService';
import { useTravelCompany } from '../../hooks/useTravelCompany';
import { hasOverlappingFleetVehicleBooking } from '../../utils/travelCompanyUtils';
import { parseBookingCalendarDate } from '../../utils/bookingLifecycleUtils';
import { SavedGarageCar, garageVehicleTypeToBooking } from '../../utils/customerTrustUtils';
import {
  CAR_SIZE_OPTIONS,
  MAX_CUSTOM_CAR_MODEL_LENGTH,
  carTierToVehicleType,
  findCarModelById,
  sanitizeCustomCarModel,
  searchCarModels,
} from '../../utils/indianCarModels';
import {
  RoadDistanceResult,
  evaluateTripOutstationRule,
  fetchRealRoadDistanceKm,
} from '../../utils/roadDistanceUtils';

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
const ROAD_DISTANCE_DEBOUNCE_MS = 600;
const CAR_CHIPS_WHEN_IDLE = 12;

export const TripRequirements = ({ route, navigation }: any) => {
  // Trip details from a convoy broadcast, when a company dispatches to an interested driver.
  const prefill = route.params?.fleetPrefill;
  const prefillStart = parseBookingCalendarDate(prefill?.startDate);
  const prefillEnd = parseBookingCalendarDate(prefill?.endDate);
  const [tripType, setTripType] = useState<'local' | 'outstation'>(prefill?.tripType ?? 'local');
  const [pickup, setPickup] = useState<TripLocation | undefined>(
    prefill?.pickupArea ? manualLocation(prefill.pickupArea) : undefined,
  );
  const [stops, setStops] = useState<Array<{ id: string; location?: TripLocation }>>([]);
  const [destinationPlace, setDestinationPlace] = useState<TripLocation | undefined>(
    prefill?.dropArea ? manualLocation(prefill.dropArea) : undefined,
  );
  const [isMultiDay, setIsMultiDay] = useState(Boolean(prefill && prefill.endDate > prefill.startDate));
  // Rebook shortcut: YYYY-MM-DD from a quick date chip, read as a local calendar day.
  const [date, setDate] = useState<Date | null>(() => {
    const [y, m, d] = String(route.params?.rebook?.dateIso ?? '').split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : prefillStart;
  });
  const rebookDefaultsPending = useRef(Boolean(route.params?.rebook));
  const [endDate, setEndDate] = useState<Date | null>(prefillEnd);

  const [time, setTime] = useState<Date | null>(null);
  const [returnTime, setReturnTime] = useState<Date | null>(null);
  const [roadDistance, setRoadDistance] = useState<RoadDistanceResult | null>(null);
  const [roadLoading, setRoadLoading] = useState(false);
  const [carQuery, setCarQuery] = useState('');
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [isOtherCar, setIsOtherCar] = useState(false);
  const [customCarModel, setCustomCarModel] = useState('');
  const [customCarSize, setCustomCarSize] = useState<string | null>(null);
  const [garage, setGarage] = useState<SavedGarageCar[]>([]);
  const [garageCarId, setGarageCarId] = useState<string | null>(null);
  const [defaultPickupArea, setDefaultPickupArea] = useState('');
  // Remounts the picker, which reads a typed address only once.
  const [pickupPrefillCount, setPickupPrefillCount] = useState(0);
  const [tripDirection, setTripDirection] = useState<TripDirection>('round_trip');
  const [vehicleType, setVehicleType] = useState<VehicleType>('sedan');
  const [transmission, setTransmission] = useState<TransmissionType>('manual');
  const [dutyHours, setDutyHours] = useState<number>(DEFAULT_DUTY_HOURS);
  const dutyHoursCustomized = dutyHours !== DEFAULT_DUTY_HOURS;
  const [foodArrangement, setFoodArrangement] = useState<'allowance' | 'provided_by_customer'>('allowance');
  const [bookingMode, setBookingMode] = useState<BookingMode>('self');
  const [guardianDetails, setGuardianDetails] = useState<GuardianDetails>({
    passengerName: '',
    passengerPhone: '',
    pickupNote: '',
  });
  const [carDropDetails, setCarDropDetails] = useState<CarDropDetails>({
    senderType: 'self',
    dropoffHandoverType: 'receiver',
    receiverName: '',
    receiverPhone: '',
    parkingInstructions: '',
    returnTravelAllowanceNote: 'Return travel settled separately',
    returnAllowanceAmount: 0,
    documentsAndValuablesConfirmed: false,
    nonBaileeAcknowledged: false,
  });
  const [rateCard, setRateCard] = useState<StandardRateCard>(RateCardService.getCachedRateCard());
  const foodAllowancePerDay = rateCard.foodAllowancePerDay ?? FOOD_ALLOWANCE_PER_DAY;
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

  // ── Travel company: pick a fleet car, and send the end-client's details with it ──────────
  const company = useTravelCompany();
  const companyId = company?.id;
  const [companyBookings, setCompanyBookings] = useState<Booking[]>([]);
  useEffect(() => {
    if (!companyId) return undefined;
    setBookingMode('guardian');
    const loadFleet = () => {
      TravelCompanyService.listFleetVehicles(companyId)
        .then(setGarage)
        .catch((e) => console.warn('Fleet cars not loaded:', e));
      TravelCompanyService.getCompanyBookings(companyId)
        .then(setCompanyBookings)
        .catch((e) => console.warn('Fleet bookings not loaded:', e));
    };
    loadFleet();
    return navigation.addListener('focus', loadFleet);
  }, [companyId, navigation]);

  // Reload on focus so a car just added in Profile appears here.
  useEffect(() => {
    if (company !== null) return undefined;
    const loadDefaults = async () => {
      const uid = getAuth().currentUser?.uid;
      const saved = uid ? await UserPrivateService.getPrivateGarage(uid).catch(() => null) : null;
      if (!saved) return;
      setGarage(saved.savedCars);
      setDefaultPickupArea(saved.defaultPickupArea);
      if (!rebookDefaultsPending.current) return;
      // The default car is listed first. Its pickup is applied below, never over a chosen one.
      const [car] = saved.savedCars;
      if (car) selectGarageCar(car);
      rebookDefaultsPending.current = false;
      const area = car?.defaultPickupArea || saved.defaultPickupArea;
      if (area) {
        setPickup((prev) => prev ?? manualLocation(area));
        setPickupPrefillCount((n) => n + 1);
      }
    };
    loadDefaults();
    return navigation.addListener('focus', loadDefaults);
  }, [navigation, company === null]);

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
  const { keyboardHeight, keyboardVisible } = useKeyboardHeight();

  // ── Real road distance (OSRM), debounced; stale responses are ignored ────
  const routeKey = [pickup, ...stops.map((s) => s.location), destinationPlace]
    .map((loc) => (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number' ? `${loc.lat},${loc.lng}` : '-'))
    .join('|');

  useEffect(() => {
    const origin =
      pickup && typeof pickup.lat === 'number' && typeof pickup.lng === 'number'
        ? { lat: pickup.lat, lng: pickup.lng }
        : null;
    const dest =
      destinationPlace && typeof destinationPlace.lat === 'number' && typeof destinationPlace.lng === 'number'
        ? { lat: destinationPlace.lat, lng: destinationPlace.lng }
        : null;
    if (!origin || !dest) {
      setRoadDistance(null);
      setRoadLoading(false);
      return;
    }
    const waypoints = stops
      .map((s) => s.location)
      .filter((loc): loc is TripLocation => !!loc && typeof loc.lat === 'number' && typeof loc.lng === 'number')
      .map((loc) => ({ lat: loc.lat as number, lng: loc.lng as number }));

    let cancelled = false;
    setRoadLoading(true);
    const timer = setTimeout(() => {
      fetchRealRoadDistanceKm(origin, dest, waypoints)
        .then((result) => {
          if (cancelled) return;
          setRoadDistance(result);
          setRoadLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setRoadDistance(null);
          setRoadLoading(false);
        });
    }, ROAD_DISTANCE_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // routeKey captures every coordinate that matters for the route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const outstationRule = useMemo(
    () =>
      evaluateTripOutstationRule({
        pickupCoords:
          pickup && typeof pickup.lat === 'number' && typeof pickup.lng === 'number'
            ? { lat: pickup.lat, lng: pickup.lng }
            : null,
        destinationCoords:
          destinationPlace && typeof destinationPlace.lat === 'number' && typeof destinationPlace.lng === 'number'
            ? { lat: destinationPlace.lat, lng: destinationPlace.lng }
            : null,
        roadDistanceKm: roadDistance?.distanceKm ?? null,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routeKey, roadDistance],
  );
  const localLocked = outstationRule.mustBeOutstation;

  useEffect(() => {
    if (localLocked && tripType !== 'outstation') setTripType('outstation');
  }, [localLocked, tripType]);

  // ── Car model picker ──────────────────────────────────────────────────────
  const carMatches = useMemo(() => {
    const all = searchCarModels(carQuery);
    return carQuery.trim() ? all : all.slice(0, CAR_CHIPS_WHEN_IDLE);
  }, [carQuery]);
  const selectedCar = findCarModelById(selectedCarId);

  const garageCar = garage.find((c) => c.id === garageCarId);

  const tripStartLabel = date ? formatDateDisplay(date) : '';
  const tripEndLabel = isMultiDay && endDate ? formatDateDisplay(endDate) : tripStartLabel;
  const isFleetCarBusy = (carId: string) =>
    !!company && hasOverlappingFleetVehicleBooking(companyBookings, carId, tripStartLabel, tripEndLabel);

  const prefillPickup = (area: string) => {
    setPickup(manualLocation(area));
    setPickupPrefillCount((n) => n + 1);
    setErrors((prev: any) => ({ ...prev, pickupLocation: null }));
  };
  const selectGarageCar = (car: SavedGarageCar) => {
    setGarageCarId(car.id);
    setSelectedCarId(null);
    setIsOtherCar(false);
    setVehicleType(garageVehicleTypeToBooking(car.vehicleType));
    setTransmission(car.transmission);
    // Never replace a pickup the customer already chose.
    if (car.defaultPickupArea && !pickup && !rebookDefaultsPending.current) prefillPickup(car.defaultPickupArea);
  };
  const selectCarModel = (id: string) => {
    const car = findCarModelById(id);
    if (!car) return;
    setGarageCarId(null);
    setSelectedCarId(car.id);
    setIsOtherCar(false);
    setVehicleType(carTierToVehicleType(car.tier));
  };
  const selectOtherCar = () => {
    setGarageCarId(null);
    setSelectedCarId(null);
    setIsOtherCar(true);
  };
  const selectCustomCarSize = (key: string) => {
    const opt = CAR_SIZE_OPTIONS.find((o) => o.key === key);
    if (!opt) return;
    setCustomCarSize(opt.key);
    setVehicleType(carTierToVehicleType(opt.tier));
  };
  const selectVehicleTypeManually = (veh: VehicleType) => {
    setVehicleType(veh);
    // A manual category change no longer matches a picked model.
    if (garageCar && garageVehicleTypeToBooking(garageCar.vehicleType) !== veh) setGarageCarId(null);
    if (selectedCar && carTierToVehicleType(selectedCar.tier) !== veh) setSelectedCarId(null);
    if (isOtherCar) setCustomCarSize(null);
  };
  const resolvedCarModel = garageCar
    ? garageCar.carModel
    : isOtherCar ? sanitizeCustomCarModel(customCarModel) : selectedCar?.label ?? '';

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

    if (company) {
      if (!company.travelCompanyVerified) {
        appAlert(t('fdLockedTitle'), t('fdLockedBody'), undefined, { variant: 'warning' });
        return;
      }
      if (!garageCar) {
        appAlert(t('fdSelectCarTitle'), t('fdSelectCarBody'), undefined, { variant: 'warning' });
        return;
      }
      if (isFleetCarBusy(garageCar.id)) {
        appAlert(t('fdCarBusy'), t('fdCarBusyMessage'), undefined, { variant: 'warning' });
        return;
      }
    }

    if (bookingMode === 'guardian') {
      const gCheck = validateGuardianDetails(guardianDetails);
      if (!gCheck.valid && gCheck.errorKey) {
        appAlert(t('modeGuardianLabel'), t(gCheck.errorKey), undefined, { variant: 'warning' });
        return;
      }
    } else if (bookingMode === 'car_drop') {
      // Checklists are confirmed explicitly on BookingReview right before Send; validate contacts & return note here.
      const cCheck = validateCarDropDetails({
        ...carDropDetails,
        documentsAndValuablesConfirmed: true,
        nonBaileeAcknowledged: true,
      });
      if (!cCheck.valid && cCheck.errorKey) {
        appAlert(t('modeCarDropLabel'), t(cCheck.errorKey), undefined, { variant: 'warning' });
        return;
      }
    }

    const formattedStartDate = formatDateDisplay(date!);
    const formattedEndDate = isMultiDay && endDate ? formatDateDisplay(endDate) : formattedStartDate;
    const finalDaysCount = calculateDaysCount(formattedStartDate, formattedEndDate);
    const pickupTimeStr = time ? formatTimeDisplay(time) : '09:00 AM';
    const returnTimeStr = returnTime ? formatTimeDisplay(returnTime) : undefined;
    const foodAllowanceNum = foodArrangement === 'provided_by_customer' ? 0 : foodAllowancePerDay;

    const validStops = stops.map((s) => s.location).filter((loc): loc is TripLocation => !!loc);

    const searchParams = {
      tripType: localLocked ? ('outstation' as const) : tripType,
      isAutoLockedOutstation: localLocked,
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
      distanceKm: roadDistance ? roadDistance.distanceKm : undefined,
      ...(resolvedCarModel ? { carModel: resolvedCarModel } : {}),
      ...(garageCar ? { carRegistrationNumber: garageCar.registrationNumber } : {}),
      ...(company && garageCar
        ? { isTravelCompanyBooking: true, companyName: company.companyName, fleetVehicleId: garageCar.id }
        : {}),
      foodArrangement,
      foodAllowanceAmount: foodAllowanceNum,
      bookingMode,
      ...(bookingMode === 'guardian' ? { guardianDetails } : {}),
      ...(bookingMode === 'car_drop' ? { carDropDetails } : {}),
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
  const renderPill = (
    key: string,
    label: string,
    selected: boolean,
    onPress: () => void,
    locked: boolean = false,
  ) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      disabled={locked}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: locked }}
      style={[
        styles.pill,
        locked && styles.pillLocked,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
      ]}
    >
      {locked ? <Lock size={13} color={colors.textSecondary} /> : null}
      <Text
        style={[styles.pillText, { color: selected ? colors.textOnPrimary : colors.textSecondary }]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  // Wrapping chip used by the car picker (auto width, check mark when selected).
  const renderChip = (key: string, label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={theme.hitSlop}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
      ]}
    >
      {selected ? <Check size={13} color={colors.textOnPrimary} /> : null}
      <Text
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
          style={[styles.tileText, { color: valueText ? colors.inputText : colors.inputPlaceholder }]}
        >
          {valueText ?? placeholder}
        </Text>
      </TouchableOpacity>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );

  if (company && !company.travelCompanyVerified) {
    return (
      <View style={[styles.container, styles.lockedWrap, { backgroundColor: colors.background }]} testID="dispatch-locked">
        <IconBadge icon={Lock} tone="warning" size="lg" />
        <Text style={[styles.title, styles.lockedText, { color: colors.textPrimary }]}>{t('fdLockedTitle')}</Text>
        <Text style={[styles.subtitle, styles.lockedText, { color: colors.textSecondary }]}>{t('fdLockedBody')}</Text>
        <PrimaryButton title={t('back')} variant="outline" onPress={() => navigation.goBack()} />
      </View>
    );
  }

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
                key={`pickup-${pickupPrefillCount}`}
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
              {defaultPickupArea && !pickup ? (
                <View style={styles.chipWrap}>
                  {renderChip('default-pickup', t('dpUseChip', { area: defaultPickupArea }), false, () =>
                    prefillPickup(defaultPickupArea),
                  )}
                </View>
              ) : null}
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
            <Text style={[styles.hintText, { color: colors.textSecondary }]}>
              {stopsFull ? t('maxStopsReachedHint', { count: stops.length }) : t('intermediateStopsHint')}
            </Text>
          </View>
        </AppCard>

        {/* TRIP TYPE + DIRECTION */}
        <View style={styles.pairRow}>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('tripType')}</Text>
            <View style={styles.pillStack}>
              {renderPill('local', t('localWithinCity'), tripType === 'local', () => setTripType('local'), localLocked)}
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

        {roadLoading || roadDistance ? (
          <Text style={[styles.roadDistanceText, { color: colors.textSecondary }]}>
            {roadLoading
              ? t('calculatingRoadDistance')
              : t('roadDistanceValue', { km: Math.round(roadDistance!.distanceKm).toString() })}
          </Text>
        ) : null}

        {localLocked ? (
          <View
            style={[styles.infoBanner, { backgroundColor: colors.warningSoft, borderColor: colors.borderSubtle }]}
            accessibilityRole="alert"
          >
            <Lock size={16} color={colors.warningSoftText} />
            <Text style={[styles.warningText, { color: colors.warningSoftText }]}>{t('autoOutstationBanner')}</Text>
          </View>
        ) : null}

        {/* CAR MODEL PICKER */}
        <AppCard variant="elevated" padding="md" style={styles.cardGap}>
          <View style={styles.carHeaderRow}>
            <Car size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, styles.cardTitleInline, { color: colors.textPrimary }]}>
              {t(company ? 'fdSelectCarTitle' : 'selectYourCar')}
            </Text>
          </View>
          {garage.length > 0 ? (
            <View style={styles.garageBlock} testID="garage-car-chips">
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                {t(company ? 'fgTitle' : 'garageFromTitle')}
              </Text>
              <View style={styles.chipWrap}>
                {garage.map((car) => {
                  const busy = isFleetCarBusy(car.id);
                  const label = `${car.carModel} · ${car.registrationNumber}`;
                  return renderChip(
                    car.id,
                    busy ? `${label} · ${t('fdBusyTag')}` : label,
                    garageCarId === car.id && !busy,
                    () =>
                      busy
                        ? appAlert(t('fdCarBusy'), t('fdCarBusyMessage'), undefined, { variant: 'warning' })
                        : selectGarageCar(car),
                  );
                })}
              </View>
            </View>
          ) : null}
          {company ? (
            garage.length === 0 ? (
              <View style={styles.garageBlock}>
                <Text style={[styles.hintText, { color: colors.textSecondary }]}>{t('fgEmpty')}</Text>
                <PrimaryButton
                  title={t('fgAddBtn')}
                  variant="outline"
                  size="sm"
                  icon={Plus}
                  onPress={() => navigation.navigate('MainTabs', { screen: 'FleetGarage' })}
                  style={styles.fleetAddBtn}
                />
              </View>
            ) : null
          ) : (
          <>
          <View
            style={[styles.searchBox, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}
          >
            <Search size={16} color={colors.textSecondary} />
            <TextInput
              value={carQuery}
              onChangeText={setCarQuery}
              placeholder={t('searchCarModel')}
              placeholderTextColor={colors.inputPlaceholder}
              style={[styles.searchInput, { color: colors.inputText }]}
              autoCorrect={false}
              returnKeyType="search"
            />
            {carQuery ? (
              <TouchableOpacity
                onPress={() => setCarQuery('')}
                hitSlop={theme.hitSlop}
                accessibilityRole="button"
                accessibilityLabel={t('cancel')}
              >
                <X size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.chipWrap}>
            {carMatches.map((car) => renderChip(car.id, car.label, selectedCarId === car.id, () => selectCarModel(car.id)))}
            {renderChip('other', t('otherCar'), isOtherCar, selectOtherCar)}
          </View>
          {carMatches.length === 0 ? (
            <Text style={[styles.hintText, { color: colors.textSecondary }]}>{t('noCarModelMatch')}</Text>
          ) : null}

          {isOtherCar ? (
            <View style={styles.otherCarBlock}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('enterYourCarModel')}</Text>
              <TextInput
                value={customCarModel}
                onChangeText={setCustomCarModel}
                placeholder={t('enterYourCarModel')}
                placeholderTextColor={colors.inputPlaceholder}
                maxLength={MAX_CUSTOM_CAR_MODEL_LENGTH}
                autoCapitalize="words"
                style={[
                  styles.customCarInput,
                  { color: colors.inputText, backgroundColor: colors.surfaceSunken, borderColor: colors.borderStrong },
                ]}
              />
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('carSizeLabel')}</Text>
              <View style={styles.chipWrap}>
                {CAR_SIZE_OPTIONS.map((opt) =>
                  renderChip(opt.key, t(opt.labelKey), customCarSize === opt.key, () => selectCustomCarSize(opt.key)),
                )}
              </View>
              {keyboardVisible ? <View style={{ height: keyboardHeight / 2 }} /> : null}
            </View>
          ) : null}
          </>
          )}
        </AppCard>

        {/* VEHICLE + TRANSMISSION (a fleet car already carries both) */}
        {company ? null : (
        <View style={styles.pairRow}>
          <View style={styles.pairCol}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{t('vehicleTypeLabel')}</Text>
            <View style={styles.pillGrid}>
              {vehicleOptions.map((veh) => (
                <View key={veh.key} style={styles.pillGridCell}>
                  {renderPill(veh.key, veh.label, vehicleType === veh.key, () => selectVehicleTypeManually(veh.key))}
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
        )}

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
        {/* Booking Mode Selector (V2 Sprint 5: Self / Guardian / Unaccompanied Car Drop) */}
        {company ? (
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('fdEndClientHint')}</Text>
        ) : null}
        <BookingModeSelector
          mode={bookingMode}
          onModeChange={setBookingMode}
          guardianDetails={guardianDetails}
          onGuardianChange={setGuardianDetails}
          carDropDetails={carDropDetails}
          onCarDropChange={setCarDropDetails}
        />

        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>{t('foodArrangementPolicy')}</Text>
        <View style={styles.foodRow}>
          {[
            {
              key: 'allowance' as const,
              label: t('foodAllowanceChoice', { rate: foodAllowancePerDay }),
              amount: `${formatCurrency(foodAllowancePerDay)}${t('perDay')}`,
            },
            { key: 'provided_by_customer' as const, label: t('foodProvidedChoice'), amount: formatCurrency(0) },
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
                <Text style={[styles.foodLabel, { color: colors.textPrimary }]}>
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
            : `${t('foodAllowanceNote', { rate: foodAllowancePerDay })} ${t('total')}: ${formatCurrency(foodTotal)}`}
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
            <Text style={[styles.optionalTitle, { color: colors.textPrimary }]}>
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
        <Text style={[styles.bottomSummary, { color: colors.textSecondary }]}>
          {computedDays} {computedDays === 1 ? (t('day') || 'Day') : (t('days') || 'Days')}
          {'  ·  '}
          {resolvedCarModel || selectedVehicleLabel}
          {'  ·  '}
          {selectedTransmissionLabel}
        </Text>
        <PrimaryButton
          title={t('findAvailableDrivers')}
          onPress={handleSearch}
          disabled={company === undefined}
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
  garageBlock: { marginBottom: theme.spacing.md },
  fleetAddBtn: { marginTop: theme.spacing.sm, alignSelf: 'flex-start' },
  lockedWrap: { alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg, gap: theme.spacing.md },
  lockedText: { textAlign: 'center', marginBottom: 0 },
  container: { flex: 1 },
  content: { padding: theme.spacing.md },
  title: { ...theme.typography.title },
  subtitle: { ...theme.typography.bodyMd, marginBottom: theme.spacing.md },
  cardGap: { marginBottom: theme.spacing.md },
  cardTitle: { ...theme.typography.subheading, marginBottom: theme.spacing.sm },
  cardTitleInline: { marginBottom: 0, flexShrink: 1, marginRight: theme.spacing.sm },
  cardHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: theme.spacing.sm,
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
  pillText: { ...theme.typography.label, fontSize: 13, flexShrink: 1, textAlign: 'center' },
  pillLocked: { flexDirection: 'row', gap: 6, opacity: 0.6 },

  // Road distance + outstation lock
  roadDistanceText: { ...theme.typography.small, ...theme.tabularNums, marginTop: -theme.spacing.sm, marginBottom: theme.spacing.sm },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: 12,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },

  // Car picker
  carHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  searchInput: { ...theme.typography.bodyMd, flex: 1, paddingVertical: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  otherCarBlock: { marginTop: theme.spacing.md },
  customCarInput: {
    ...theme.typography.bodyMd,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },

  // Schedule
  segment: { flexDirection: 'row', borderRadius: theme.radii.pill, padding: 3 },
  segmentBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radii.pill },
  segmentText: { ...theme.typography.small, fontWeight: '600', textAlign: 'center' },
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
