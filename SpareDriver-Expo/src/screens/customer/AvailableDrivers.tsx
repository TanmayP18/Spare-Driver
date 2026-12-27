import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  ScrollView,
} from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from '../../components/AppText';
import {
  ArrowRight,
  Compass,
  CalendarDays,
  Heart,
  List as ListIcon,
  Map as MapIcon,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserSearch,
  X,
} from 'lucide-react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { getVehicleLabelKey } from '../../components/FareBreakdownRows';
import { useLiveRateCard } from '../../hooks/useLiveRateCard';
import { estimateSubLabel, estimateTripFromSearchParams } from '../../utils/tripEstimate';
import { TripMapView } from '../../components/TripMapView';
import { DriverService } from '../../services/driverService';
import { TwoWayReviewService } from '../../services/twoWayReviewService';
import { PreferredDriversService, PreferredDriverWithStatus } from '../../services/preferredDriversService';
import { filterVisibleDriversExcludingAvoided } from '../../utils/preferredDriversUtils';
import { canDriverAcceptBookingMode } from '../../utils/bookingModeUtils';
import { isOutstationBookingType } from '../../utils/outstationGateUtils';
import { getAuth } from '@react-native-firebase/auth';
import { DriverSummary } from '../../types';
import { isValidCoordinate } from '../../utils/locationUtils';
import { rankAndRecommendDrivers } from '../../utils/recommendationUtils';
import { rankDriversWithAiRecommendation } from '../../utils/driverRecommendationUtils';
import { formatCurrency } from '../../utils/pricingUtils';
import { formatIsoToDisplay } from '../../utils/scheduleUtils';
import { getResolvedDailyRateForTrip } from '../../utils/rateCardUtils';
import { getAdminMinRates } from '../../utils/rateCardUtils';
import { compareByWeightedRating, getRatingLabel } from '../../utils/driverReviewRatings';
import { PrimaryButton } from '../../components/PrimaryButton';
import { AppCard } from '../../components/AppCard';
import { Avatar } from '../../components/Avatar';
import { IconBadge } from '../../components/IconBadge';
import { BottomSheetModal } from '../../components/BottomSheetModal';
import { SheetScrollView } from '../../components/KeyboardAwareScrollView';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTravelCompany } from '../../hooks/useTravelCompany';
import { isTravelPoolDriver } from '../../utils/travelCompanyUtils';

type SortKey = 'recommended' | 'distance' | 'rating' | 'experience' | 'rate';

export const AvailableDrivers = ({ route, navigation }: any) => {
  const { searchParams } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<DriverSummary[]>([]);
  const [preferredDrivers, setPreferredDrivers] = useState<PreferredDriverWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedDriver, setSelectedDriver] = useState<DriverSummary | null>(null);

  const isOutstation = isOutstationBookingType(searchParams.tripType, searchParams.isAutoLockedOutstation);
  // Drivers who may take this trip: verified for Car Drop, cleared for Outstation, and not the
  // one who just cancelled it.
  const canTakeTrip = (d: DriverSummary) =>
    !(searchParams.excludedDriverIds ?? []).includes(d.id) &&
    (searchParams.bookingMode !== 'car_drop' || canDriverAcceptBookingMode(d, 'car_drop')) &&
    (!isOutstation || d.outstationCleared === true);

  const hasCoords = isValidCoordinate(searchParams.pickup?.lat, searchParams.pickup?.lng);

  // Filter & Sort State
  const [showFilter, setShowFilter] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('recommended');
  const [minRating, setMinRating] = useState<number>(0);
  const [minExp, setMinExp] = useState<number>(0);
  const [verifOnly, setVerifOnly] = useState(false);
  const [maxBudgetInput, setMaxBudgetInput] = useState('');
  const [appliedFilterCount, setAppliedFilterCount] = useState(0);
  // Verified travel companies can narrow the list to the Outstation & Bulk Pool.
  const company = useTravelCompany();
  const [poolOnly, setPoolOnly] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useLanguage();

  // Live trip estimate from the customer's TripRequirements + central rate card.
  const rateCard = useLiveRateCard();
  const estimate = useMemo(
    () => estimateTripFromSearchParams(searchParams, rateCard),
    [searchParams, rateCard],
  );
  const estimateForDriver = (d: DriverSummary) =>
    estimateTripFromSearchParams(searchParams, rateCard, d);
  const estimateLabel = useMemo(() => {
    const sub = estimateSubLabel(estimate);
    return t(sub.key as any, sub.params);
  }, [estimate, t]);

  useEffect(() => {
    loadDrivers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDrivers = async () => {
    setLoading(true);
    const duration = searchParams.serviceType === 'Full Day'
      ? 8
      : (parseInt(searchParams.duration, 10) || 4);
    const uid = getAuth().currentUser?.uid;
    const [rawResults, avoidedIds] = await Promise.all([
      DriverService.getAvailableDrivers(
        searchParams.date,
        searchParams.time,
        duration,
        searchParams.endDate,
        searchParams.pickup,
        10,
        {
          tripType: searchParams.tripType,
          vehicleType: searchParams.vehicleType,
        }
      ),
      uid ? TwoWayReviewService.getCustomerAvoidedByDriverIds(uid) : Promise.resolve(new Set<string>()),
    ]);
    // Silently omit any driver who marked "Avoid This Customer" — zero toast/badge/explanation.
    const results = filterVisibleDriversExcludingAvoided(rawResults, avoidedIds).filter(canTakeTrip);
    setDrivers(results);
    setSortBy('recommended');
    applyFiltersAndSort(results, 'recommended', 0, false, '', 0);
    if (uid) {
      PreferredDriversService.getPreferredDriversWithLiveStatus({
        customerId: uid,
        avoidedDriverIds: avoidedIds,
        tripDateIso: searchParams.startDate || searchParams.date,
      })
        .then((prefs) => setPreferredDrivers(prefs.filter((p) => canTakeTrip(p.driver))))
        .catch(() => setPreferredDrivers([]));
    } else {
      setPreferredDrivers([]);
    }
    setLoading(false);
  };

  const countFilters = (minR: number, verif: boolean, budgetStr: string, minE: number) =>
    (minR > 0 ? 1 : 0) + (verif ? 1 : 0) + (budgetStr.trim() ? 1 : 0) + (minE > 0 ? 1 : 0);

  const applyFiltersAndSort = (
    source: DriverSummary[],
    sort: string,
    minR: number,
    verif: boolean,
    budgetStr: string = maxBudgetInput,
    minE: number = minExp,
    pool: boolean = poolOnly,
  ) => {
    const parsedBudget = budgetStr.trim() ? parseFloat(budgetStr) : undefined;
    const maxBudget =
      parsedBudget !== undefined && !isNaN(parsedBudget) && parsedBudget > 0
        ? parsedBudget
        : undefined;

    let result = rankAndRecommendDrivers(source, {
      radiusKm: 10,
      tripType: searchParams.tripType,
      vehicleType: searchParams.vehicleType,
      maxBudget,
    });

    // Filters
    if (minR > 0) result = result.filter(d => d.avgRating >= minR);
    if (verif) result = result.filter(d => d.verificationStatus === 'verified');
    if (minE > 0) result = result.filter(d => (d.experienceYears || 0) >= minE);
    if (pool) result = result.filter(isTravelPoolDriver);

    // AI ranking (Bayesian-smoothed, max 2 badges) over the filtered set
    result = rankDriversWithAiRecommendation(result, { radiusKm: 10 });

    // Sorting
    result.sort((a, b) => {
      if (sort === 'distance') return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      if (sort === 'recommended') return 0; // keep AI order (stable sort)
      if (sort === 'rating') return compareByWeightedRating(a, b);
      if (sort === 'experience') return b.experienceYears - a.experienceYears;
      if (sort === 'rate') {
        const ra = getResolvedDailyRateForTrip(a, rateCard, {
          tripType: searchParams.tripType,
          daysCount: searchParams.daysCount,
        });
        const rb = getResolvedDailyRateForTrip(b, rateCard, {
          tripType: searchParams.tripType,
          daysCount: searchParams.daysCount,
        });
        return ra - rb;
      }
      return 0;
    });

    setFilteredDrivers(result);
    setAppliedFilterCount(countFilters(minR, verif, budgetStr, minE));
    if (selectedDriver && !result.some(d => d.id === selectedDriver.id)) {
      setSelectedDriver(null);
    }
  };

  const handleQuickSort = (nextSort: SortKey) => {
    setSortBy(nextSort);
    applyFiltersAndSort(drivers, nextSort, minRating, verifOnly, maxBudgetInput, minExp);
  };

  const togglePool = () => {
    const next = !poolOnly;
    setPoolOnly(next);
    applyFiltersAndSort(drivers, sortBy, minRating, verifOnly, maxBudgetInput, minExp, next);
  };

  const handleApplyFilters = () => {
    applyFiltersAndSort(drivers, sortBy, minRating, verifOnly, maxBudgetInput, minExp);
    setShowFilter(false);
  };

  const handleResetFilters = () => {
    setSortBy('recommended');
    setMinRating(0);
    setMinExp(0);
    setVerifOnly(false);
    setMaxBudgetInput('');
    setPoolOnly(false);
    applyFiltersAndSort(drivers, 'recommended', 0, false, '', 0, false);
    setShowFilter(false);
  };

  const openProfile = (d: DriverSummary) =>
    navigation.navigate('DriverProfile', { driverId: d.id, searchParams });
  const selectDriver = (d: DriverSummary) =>
    navigation.navigate('BookingReview', { driver: d, searchParams });

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const sortPills: { id: SortKey; label: string }[] = [
    { id: 'recommended', label: t('sortAiRecommended') },
    { id: 'rating', label: t('sortRating') },
    { id: 'experience', label: t('sortExperience') },
    { id: 'distance', label: t('sortNearestDistance') },
    { id: 'rate', label: t('sortRate') },
  ];

  const formatHeaderDate = (value?: string) => {
    if (!value) return '';
    return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? formatIsoToDisplay(value.trim()) : value;
  };
  const pickupLabel =
    searchParams.pickup?.area ||
    searchParams.pickup?.name ||
    searchParams.location ||
    t('yourPickupFallback');
  const dropLabel =
    searchParams.destinationPlace?.area ||
    searchParams.destinationPlace?.name ||
    searchParams.destination ||
    '';
  const stopsCount = Array.isArray(searchParams.stops) ? searchParams.stops.length : 0;
  const formattedStartDate = formatHeaderDate(searchParams.date);
  const formattedEndDate = formatHeaderDate(searchParams.endDate);
  const dateLabel =
    searchParams.isMultiDay && formattedEndDate && formattedEndDate !== formattedStartDate
      ? `${formattedStartDate} – ${formattedEndDate}`
      : formattedStartDate;
  const vehicleLabel = searchParams.vehicleType ? t(getVehicleLabelKey(searchParams.vehicleType)) : '';
  const metaParts = [dateLabel, searchParams.time, vehicleLabel].filter(Boolean);

  const renderChip = (
    key: string,
    label: string,
    active: boolean,
    onPress: () => void,
    Icon?: React.ComponentType<any>,
  ) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surfaceSunken,
          borderColor: active ? colors.primary : colors.borderSubtle,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {Icon ? (
        <Icon size={14} color={active ? colors.textOnPrimary : colors.starActive} fill={active ? colors.textOnPrimary : colors.starActive} />
      ) : null}
      <Text style={[styles.chipText, { color: active ? colors.textOnPrimary : colors.textOnSurface }]}>
        {label}
      </Text>
    </Pressable>
  );

  const topBar = (
    <View style={[styles.topBar, { backgroundColor: colors.background, borderBottomColor: colors.borderSubtle }]}>
      {/* TRIP SUMMARY PILL */}
      <View style={[styles.tripPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
        <View style={styles.tripRouteRow}>
          <MapPin size={16} color={colors.primary} />
          <Text style={[styles.tripPlace, { color: colors.textPrimary }]} numberOfLines={1}>
            {pickupLabel}
          </Text>
          {dropLabel ? (
            <>
              <ArrowRight size={14} color={colors.textSecondary} />
              <Text style={[styles.tripPlace, { color: colors.textPrimary }]} numberOfLines={1}>
                {dropLabel}
              </Text>
            </>
          ) : null}
          {stopsCount > 0 ? (
            <View style={[styles.stopsBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.stopsBadgeText, { color: colors.primarySoftText }]}>
                {t('drv4_stopsCount', { count: stopsCount })}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.tripMetaRow}>
          <CalendarDays size={13} color={colors.textSecondary} />
          <Text style={[styles.tripMeta, { color: colors.textSecondary }]}>
            {metaParts.join(' · ')}
          </Text>
        </View>
        <Text style={[styles.tripMeta, { color: colors.textSecondary }]}>
          {hasCoords
            ? t('drv4_radiusInfo', { area: pickupLabel })
            : t('drv4_gpsNeededInfo')}
        </Text>
      </View>

      {/* SORT PILL STRIP */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortStrip}
      >
        {company?.travelCompanyVerified
          ? renderChip('travel-pool', t('fdPoolToggle'), poolOnly, togglePool)
          : null}
        {sortPills.map(pill =>
          renderChip(pill.id, pill.label, sortBy === pill.id, () => handleQuickSort(pill.id)),
        )}
      </ScrollView>

      {/* LIST | MAP SEGMENTED + FILTER BUTTON */}
      <View style={styles.controlsRow}>
        <View style={[styles.segment, { backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle }]}>
          {([
            { id: 'list' as const, label: t('drv4_listCount', { count: filteredDrivers.length }), Icon: ListIcon },
            { id: 'map' as const, label: t('drv4_mapLabel'), Icon: MapIcon },
          ]).map(seg => {
            const active = viewMode === seg.id;
            return (
              <Pressable
                key={seg.id}
                onPress={() => setViewMode(seg.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.segmentTab,
                  active && { backgroundColor: colors.primary },
                ]}
              >
                <seg.Icon size={16} color={active ? colors.textOnPrimary : colors.textOnSurface} />
                <Text
                  style={[
                    styles.segmentText,
                    theme.tabularNums,
                    { color: active ? colors.textOnPrimary : colors.textOnSurface },
                  ]}
                >
                  {seg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={() => setShowFilter(true)}
          accessibilityRole="button"
          accessibilityLabel={t('filterAndSort')}
          hitSlop={theme.hitSlop}
          style={({ pressed }) => [
            styles.filterBtn,
            {
              backgroundColor: colors.surfaceSunken,
              borderColor: appliedFilterCount > 0 ? colors.primary : colors.borderSubtle,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <SlidersHorizontal size={18} color={colors.textOnSurface} />
          <Text style={[styles.filterBtnText, { color: colors.textOnSurface }]}>{t('drv4_filters')}</Text>
          {appliedFilterCount > 0 ? (
            <View style={[styles.filterDot, { backgroundColor: colors.primary }]}>
              <Text style={[styles.filterDotText, theme.tabularNums, { color: colors.textOnPrimary }]}>
                {appliedFilterCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );

  const mapSection = viewMode === 'map' ? (
    <View style={styles.mapSection}>
      <View style={[styles.mapFrame, { borderColor: colors.borderSubtle }]}>
        <TripMapView
          pickupLocation={searchParams.pickup}
          stops={searchParams.stops}
          destinationLocation={searchParams.destinationPlace}
          drivers={filteredDrivers}
          selectedDriverId={selectedDriver?.id}
          onSelectDriver={(d) => setSelectedDriver(d)}
          radiusKm={10}
          height={320}
        />
        {selectedDriver ? (
          <View style={styles.overlayWrap} pointerEvents="box-none">
            <AppCard variant="elevated" padding="md">
              <View style={styles.overlayHeader}>
                <Avatar name={selectedDriver.name} photoUrl={(selectedDriver as any).photoUrl} size={44} />
                <View style={styles.overlayInfo}>
                  <Text style={[styles.overlayLabel, { color: colors.textSecondary }]}>
                    {t('selectedOnMapLabel')}
                  </Text>
                  <View style={styles.overlayNameRow}>
                    <Text style={[styles.overlayName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {selectedDriver.name}
                    </Text>
                    {selectedDriver.verificationStatus === 'verified' ? (
                      <ShieldCheck size={16} color={colors.success} />
                    ) : null}
                  </View>
                  <View style={styles.overlayMetaRow}>
                    <Star size={13} color={colors.starActive} fill={colors.starActive} />
                    <Text style={[styles.overlayMeta, theme.tabularNums, { color: colors.textSecondary }]}>
                      {getRatingLabel(selectedDriver, t('ratingNewLabel'))}
                    </Text>
                    <Text style={[styles.overlayPrice, theme.tabularNums, { color: colors.textPrimary }]}>
                      {formatCurrency(estimateForDriver(selectedDriver).total)}
                      <Text style={[styles.overlayMeta, { color: colors.textSecondary }]}>{`  ${estimateLabel}`}</Text>
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setSelectedDriver(null)}
                  hitSlop={theme.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel={t('drv4_closeOverlay')}
                  style={[styles.overlayClose, { backgroundColor: colors.surfaceSunken }]}
                >
                  <X size={16} color={colors.textOnSurface} />
                </Pressable>
              </View>
              <View style={styles.overlayActions}>
                <PrimaryButton
                  title={t('drv4_viewProfile')}
                  variant="outline"
                  size="sm"
                  onPress={() => openProfile(selectedDriver)}
                  style={styles.flex1}
                />
                <PrimaryButton
                  title={t('drv4_selectDriver')}
                  size="sm"
                  onPress={() => selectDriver(selectedDriver)}
                  style={styles.flex1}
                />
              </View>
            </AppCard>
          </View>
        ) : null}
      </View>
    </View>
  ) : null;

  const trustedStrip = preferredDrivers.length > 0 ? (
    <View style={{ marginBottom: theme.spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: theme.spacing.xs }}>
        <Heart size={15} color={colors.danger} fill={colors.danger} />
        <Text style={{ ...theme.typography.subheading, color: colors.textPrimary }}>
          {t('prefStripTitle')}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.spacing.sm }}>
        {preferredDrivers.map(({ driver: pref, availability }) => {
          const isAvail = availability === 'available';
          return (
            <Pressable
              key={`pref-${pref.id}`}
              testID={`pref-driver-card-${pref.id}`}
              disabled={!isAvail}
              onPress={() => {
                if (!isAvail) return;
                navigation.navigate('BookingReview', {
                  driver: pref,
                  searchParams,
                  isPriorityPreferredRequest: true,
                });
              }}
              style={{
                width: 172,
                padding: theme.spacing.sm,
                borderRadius: theme.radii.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: isAvail ? colors.primary : colors.borderSubtle,
                opacity: isAvail ? 1 : 0.72,
                gap: 6,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Avatar initials={pref.initials} name={pref.name} photoUrl={pref.photoUrl} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={{ ...theme.typography.small, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                    {pref.name}
                  </Text>
                  <View style={styles.prefRating}>
                    {pref.reviewCount > 0 ? (
                      <Star size={12} color={colors.starActive} fill={colors.starActive} />
                    ) : null}
                    <Text style={{ ...theme.typography.micro, color: colors.textSecondary }}>
                      {pref.reviewCount > 0 ? getRatingLabel(pref, t('newLabel')) : t('newLabel')}
                    </Text>
                  </View>
                </View>
              </View>
              <View
                style={{
                  alignSelf: 'flex-start',
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: theme.radii.pill,
                  backgroundColor: isAvail ? colors.successSoft : colors.warningSoft,
                }}
              >
                <Text
                  style={{
                    ...theme.typography.micro,
                    fontWeight: '700',
                    color: isAvail ? colors.successSoftText : colors.warningSoftText,
                  }}
                >
                  {isAvail ? t('prefStatusAvailable') : t('prefStatusBusy')}
                </Text>
              </View>
              {isAvail ? (
                <Text style={{ ...theme.typography.micro, fontWeight: '600', color: colors.primary }}>
                  {t('prefPriorityCta')}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  ) : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {topBar}
      <FlatList
        data={filteredDrivers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {searchParams.bookingMode === 'car_drop' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.successSoft, padding: theme.spacing.sm, borderRadius: theme.radii.md, marginBottom: theme.spacing.sm }}>
                <ShieldCheck size={16} color={colors.successSoftText} />
                <Text style={{ ...theme.typography.micro, fontWeight: '700', color: colors.successSoftText, flex: 1 }}>
                  {t('modeCarDropVerifiedBanner')}
                </Text>
              </View>
            ) : null}
            {isOutstation ? (
              <View style={[styles.outstationPill, { backgroundColor: colors.infoSoft }]} testID="outstation-filter-pill">
                <Compass size={16} color={colors.infoSoftText} />
                <Text style={[styles.outstationPillText, { color: colors.infoSoftText }]}>{t('ogFilterPill')}</Text>
              </View>
            ) : null}
            {trustedStrip}
            {mapSection}
          </>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <IconBadge icon={UserSearch} tone="neutral" size="lg" />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {isOutstation
                ? t('ogNoDriversTitle')
                : hasCoords
                ? t('noDriversWithin10Km')
                : t('noDriversAvailable')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {isOutstation
                ? t('ogNoDriversBody')
                : hasCoords
                ? t('noDriversWithin10KmDesc', { area: pickupLabel })
                : t('tryAdjustingDateTime')}
            </Text>
            {appliedFilterCount > 0 || poolOnly ? (
              <PrimaryButton
                title={t('reset')}
                variant="outline"
                size="sm"
                onPress={handleResetFilters}
                style={styles.emptyAction}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <DriverCard
            driver={item}
            onPress={() => openProfile(item)}
            onSelect={() => selectDriver(item)}
            estimate={estimateForDriver(item)}
            extraHourRate={rateCard.extraHourRate}
            carContext={{
              carModel: searchParams.carModel,
              transmission: searchParams.transmission,
              vehicleType: searchParams.vehicleType,
            }}
          />
        )}
      />

      <BottomSheetModal
        visible={showFilter}
        onClose={() => setShowFilter(false)}
        title={t('filterAndSort')}
      >
        <SheetScrollView style={styles.sheetScroll}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('sortBy')}</Text>
          <View style={styles.row}>
            {sortPills.map(item =>
              renderChip(`s-${item.id}`, item.label, sortBy === item.id, () => setSortBy(item.id)),
            )}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('maxBudgetFilterLabel')}</Text>
          <TextInput
            style={[
              styles.budgetInput,
              theme.tabularNums,
              {
                borderColor: colors.border,
                color: colors.inputText,
                backgroundColor: colors.surfaceSunken,
              },
            ]}
            placeholder={t('maxBudgetPlaceholder', { rate: getAdminMinRates(rateCard).multiDay })}
            placeholderTextColor={colors.inputPlaceholder}
            keyboardType="numeric"
            value={maxBudgetInput}
            onChangeText={setMaxBudgetInput}
          />
          <Text style={[styles.helperText, { color: colors.textSecondary }]}>
            {t('maxBudgetHelperText')}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('verification')}</Text>
          <View style={styles.row}>
            {renderChip('verif', t('verifiedOnly'), verifOnly, () => setVerifOnly(!verifOnly))}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('minimumRating')}</Text>
          <View style={styles.row}>
            {renderChip('r0', t('ratingAny'), minRating === 0, () => setMinRating(0))}
            {renderChip('r4', t('drv4_rating4Plus'), minRating === 4, () => setMinRating(4), Star)}
            {renderChip('r45', t('drv4_rating45Plus'), minRating === 4.5, () => setMinRating(4.5), Star)}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t('drv4_minExperience')}</Text>
          <View style={styles.row}>
            {renderChip('e0', t('drv4_expAny'), minExp === 0, () => setMinExp(0))}
            {renderChip('e3', t('drv4_exp3Plus'), minExp === 3, () => setMinExp(3))}
            {renderChip('e5', t('drv4_exp5Plus'), minExp === 5, () => setMinExp(5))}
          </View>
        </SheetScrollView>

        <View style={styles.sheetFooter}>
          <PrimaryButton
            title={t('reset')}
            variant="ghost"
            onPress={handleResetFilters}
            style={styles.flex1}
          />
          <PrimaryButton title={t('apply')} onPress={handleApplyFilters} style={styles.flex2} />
        </View>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  prefRating: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  outstationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    marginBottom: theme.spacing.sm,
  },
  outstationPillText: { ...theme.typography.small, flexShrink: 1 },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  topBar: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: theme.spacing.sm,
  },
  tripPill: {
    borderWidth: 1,
    borderRadius: theme.radii.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  tripRouteRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  tripPlace: { ...theme.typography.label, flexShrink: 1 },
  stopsBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radii.pill,
    marginLeft: 'auto',
  },
  stopsBadgeText: { ...theme.typography.micro },
  tripMetaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  tripMeta: { ...theme.typography.small, flexShrink: 1 },
  sortStrip: { gap: theme.spacing.sm, paddingVertical: theme.spacing.xxs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.md,
    minHeight: 36,
  },
  chipText: { ...theme.typography.label },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  segment: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: theme.radii.md,
    borderWidth: 1,
    padding: theme.spacing.xxs,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    minHeight: 36,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  segmentText: { ...theme.typography.label, flexShrink: 1, textAlign: 'center' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: 42,
  },
  filterBtnText: { ...theme.typography.label },
  filterDot: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs,
  },
  filterDotText: { ...theme.typography.micro },
  list: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  separator: { height: theme.spacing.md },
  mapSection: { marginBottom: theme.spacing.md },
  mapFrame: { borderRadius: theme.radii.lg, overflow: 'hidden', borderWidth: 1 },
  overlayWrap: {
    position: 'absolute',
    left: theme.spacing.sm,
    right: theme.spacing.sm,
    bottom: theme.spacing.sm,
  },
  overlayHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  overlayInfo: { flex: 1, gap: theme.spacing.xxs },
  overlayLabel: { ...theme.typography.micro },
  overlayNameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  overlayName: { ...theme.typography.subheading, flexShrink: 1 },
  overlayMetaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  overlayMeta: { ...theme.typography.small },
  overlayPrice: { ...theme.typography.label, marginLeft: theme.spacing.sm },
  overlayClose: {
    width: 32,
    height: 32,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayActions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  emptyTitle: { ...theme.typography.heading, textAlign: 'center', marginTop: theme.spacing.sm },
  emptySubtitle: { ...theme.typography.bodyMd, textAlign: 'center' },
  emptyAction: { marginTop: theme.spacing.sm },
  sheetScroll: { maxHeight: 460 },
  sectionTitle: { ...theme.typography.label, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  budgetInput: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    minHeight: 48,
    ...theme.typography.bodyMd,
  },
  helperText: { ...theme.typography.small, marginTop: theme.spacing.xs },
  sheetFooter: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.lg },
});
