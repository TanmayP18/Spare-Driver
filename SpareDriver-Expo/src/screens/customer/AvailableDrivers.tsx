import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator, TouchableOpacity, Modal, ScrollView, TextInput } from 'react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { TripMapView } from '../../components/TripMapView';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { isValidCoordinate } from '../../utils/locationUtils';
import { rankAndRecommendDrivers } from '../../utils/recommendationUtils';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export const AvailableDrivers = ({ route, navigation }: any) => {
  const { searchParams } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<DriverSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedDriver, setSelectedDriver] = useState<DriverSummary | null>(null);

  const hasCoords = isValidCoordinate(searchParams.pickup?.lat, searchParams.pickup?.lng);

  // Filter & Sort State
  const [showFilter, setShowFilter] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'distance' | 'rating' | 'experience' | 'rate'>('recommended');
  const [minRating, setMinRating] = useState<number>(0);
  const [verifOnly, setVerifOnly] = useState(false);
  const [maxBudgetInput, setMaxBudgetInput] = useState('');

  const { colors, isDark } = useAppTheme();
  const { t } = useLanguage();

  useEffect(() => {
    loadDrivers();
  }, []);

  const loadDrivers = async () => {
    setLoading(true);
    const duration = searchParams.serviceType === 'Full Day' 
      ? 8 
      : (parseInt(searchParams.duration, 10) || 4);
    const results = await DriverService.getAvailableDrivers(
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
    );
    setDrivers(results);
    setSortBy('recommended');
    applyFiltersAndSort(results, 'recommended', 0, false, '');
    setLoading(false);
  };

  const applyFiltersAndSort = (
    source: DriverSummary[],
    sort: string,
    minR: number,
    verif: boolean,
    budgetStr: string = maxBudgetInput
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
    
    // Sorting
    result.sort((a, b) => {
      if (sort === 'distance') return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      if (sort === 'recommended') {
        const diff = (b.recommendationScore ?? 0) - (a.recommendationScore ?? 0);
        if (Math.abs(diff) > 0.001) return diff;
        return (b.isRecommended ? 1 : 0) - (a.isRecommended ? 1 : 0);
      }
      if (sort === 'rating') return b.avgRating - a.avgRating;
      if (sort === 'experience') return b.experienceYears - a.experienceYears;
      if (sort === 'rate') return (a.dailyRateLocal || 800) - (b.dailyRateLocal || 800);
      return 0;
    });

    setFilteredDrivers(result);
  };

  const handleQuickSort = (nextSort: 'recommended' | 'distance' | 'rating' | 'experience' | 'rate') => {
    setSortBy(nextSort);
    applyFiltersAndSort(drivers, nextSort, minRating, verifOnly, maxBudgetInput);
  };

  const handleApplyFilters = () => {
    applyFiltersAndSort(drivers, sortBy, minRating, verifOnly, maxBudgetInput);
    setShowFilter(false);
  };

  const handleResetFilters = () => {
    setSortBy('recommended');
    setMinRating(0);
    setVerifOnly(false);
    setMaxBudgetInput('');
    applyFiltersAndSort(drivers, 'recommended', 0, false, '');
    setShowFilter(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredDrivers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerContainer}>
            <View style={styles.header}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {searchParams.isMultiDay && searchParams.endDate ? `${searchParams.date} - ${searchParams.endDate}` : searchParams.date}
                </Text>
                {hasCoords ? (
                  <Text style={[styles.radiusNotice, { color: isDark ? '#60A5FA' : '#2563EB' }]}>
                    🎯 10 km straight-line radius from {searchParams.pickup?.area || 'pickup'}
                  </Text>
                ) : (
                  <Text style={[styles.radiusNotice, { color: colors.textSecondary }]}>
                    ℹ️ Showing all schedule-available drivers (GPS coordinates needed for 10 km map)
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => setShowFilter(true)}
                style={[styles.filterBtn, { backgroundColor: isDark ? colors.surfaceVariant : '#DBEAFE' }]}
              >
                <Text style={[styles.filterBtnText, { color: colors.primary }]}>{t('filterAndSort')}</Text>
              </TouchableOpacity>
            </View>

            {/* INLINE SORT PILLS BAR (RECOMMENDED FIRST BY DEFAULT) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sortStrip}
            >
              {[
                { id: 'recommended' as const, label: t('sortRecommended') },
                { id: 'distance' as const, label: t('sortNearestDistance') },
                { id: 'rating' as const, label: t('sortRating') },
                { id: 'experience' as const, label: t('sortExperience') },
                { id: 'rate' as const, label: t('sortRate') },
              ].map((pill) => (
                <TouchableOpacity
                  key={pill.id}
                  style={[
                    styles.sortPill,
                    {
                      borderColor: colors.border,
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                    },
                    sortBy === pill.id && {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => handleQuickSort(pill.id)}
                >
                  <Text
                    style={[
                      styles.sortPillText,
                      { color: colors.textSecondary },
                      sortBy === pill.id && { color: '#FFFFFF', fontWeight: 'bold' },
                    ]}
                  >
                    {pill.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* VIEW MODE TOGGLE (LIST / MAP) */}
            <View style={[styles.toggleContainer, { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F1F5F9' }]}>
              <TouchableOpacity
                style={[
                  styles.toggleTab,
                  viewMode === 'list' && [styles.toggleTabActive, { backgroundColor: colors.primary }],
                ]}
                onPress={() => setViewMode('list')}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.toggleTabText,
                    { color: colors.textSecondary },
                    viewMode === 'list' && styles.toggleTabTextActive,
                  ]}
                >
                  📋 List ({filteredDrivers.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.toggleTab,
                  viewMode === 'map' && [styles.toggleTabActive, { backgroundColor: colors.primary }],
                ]}
                onPress={() => setViewMode('map')}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.toggleTabText,
                    { color: colors.textSecondary },
                    viewMode === 'map' && styles.toggleTabTextActive,
                  ]}
                >
                  🗺️ 10 km Map
                </Text>
              </TouchableOpacity>
            </View>

            {/* MAP VIEW WHEN SELECTED */}
            {viewMode === 'map' && (
              <View style={styles.mapSection}>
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
                {selectedDriver && (
                  <View style={styles.selectedDriverCardWrapper}>
                    <Text style={[styles.selectedDriverPrompt, { color: colors.textSecondary }]}>
                      {t('selectedOnMapLabel')}
                    </Text>
                    <DriverCard
                      driver={selectedDriver}
                      onPress={() => navigation.navigate('DriverProfile', { driverId: selectedDriver.id, searchParams })}
                    />
                  </View>
                )}
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📍</Text>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {hasCoords
                ? t('noDriversWithin10Km')
                : t('noDriversAvailable')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {hasCoords
                ? t('noDriversWithin10KmDesc', { area: searchParams.pickup?.area || t('yourPickupFallback') })
                : t('tryAdjustingDateTime')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <DriverCard driver={item} onPress={() => navigation.navigate('DriverProfile', { driverId: item.id, searchParams })} />
        )}
      />

      <Modal visible={showFilter} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>{t('filterAndSort')}</Text>
            <ScrollView>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('sortBy')}</Text>
              {[
                { id: 'recommended', label: t('sortRecommended') },
                { id: 'distance', label: t('sortNearestDistance') },
                { id: 'rating', label: t('sortRating') },
                { id: 'experience', label: t('sortExperience') },
                { id: 'rate', label: t('sortRate') },
              ].map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.chip,
                    { borderColor: colors.border },
                    sortBy === item.id && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                  ]}
                  onPress={() => setSortBy(item.id as any)}
                >
                  <Text style={[styles.chipText, { color: colors.textSecondary }, sortBy === item.id && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}

              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('minimumRating')}</Text>
              <View style={styles.row}>
                {[
                  { val: 0, label: t('ratingAny') },
                  { val: 4, label: '4+ ★' },
                  { val: 4.5, label: '4.5+ ★' },
                ].map(item => (
                  <TouchableOpacity
                    key={item.val}
                    style={[
                      styles.chip,
                      { borderColor: colors.border },
                      minRating === item.val && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                    ]}
                    onPress={() => setMinRating(item.val)}
                  >
                    <Text style={[styles.chipText, { color: colors.textSecondary }, minRating === item.val && styles.chipTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('maxBudgetFilterLabel')}</Text>
              <TextInput
                style={[
                  styles.budgetInput,
                  {
                    borderColor: colors.border,
                    color: colors.inputText,
                    backgroundColor: isDark ? colors.surfaceVariant : '#FFFFFF',
                  },
                ]}
                placeholder={t('maxBudgetPlaceholder')}
                placeholderTextColor={colors.inputPlaceholder}
                keyboardType="numeric"
                value={maxBudgetInput}
                onChangeText={setMaxBudgetInput}
              />
              <Text style={[styles.budgetHelperText, { color: colors.textSecondary }]}>
                {t('maxBudgetHelperText')}
              </Text>

              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('verification')}</Text>
              <TouchableOpacity
                style={[
                  styles.chip,
                  { borderColor: colors.border },
                  verifOnly && [styles.chipActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                ]}
                onPress={() => setVerifOnly(!verifOnly)}
              >
                <Text style={[styles.chipText, { color: colors.textSecondary }, verifOnly && styles.chipTextActive]}>
                  {t('verifiedOnly')}
                </Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity onPress={handleResetFilters} style={styles.resetBtn}>
                <Text style={[styles.resetText, { color: colors.danger }]}>{t('reset')}</Text>
              </TouchableOpacity>
              <PrimaryButton title={t('apply')} onPress={handleApplyFilters} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: theme.spacing.md },
  headerContainer: { marginBottom: theme.spacing.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  subtitle: { fontSize: 13 },
  radiusNotice: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  filterBtnText: { fontWeight: '600', fontSize: 12 },
  sortStrip: { paddingVertical: 6, gap: 8 },
  sortPill: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sortPillText: { fontSize: 12, fontWeight: '600' },
  budgetInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 4,
  },
  budgetHelperText: {
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 4,
  },
  toggleContainer: { flexDirection: 'row', borderRadius: theme.radii.standard, borderWidth: 1, padding: 3, marginVertical: 8 },
  toggleTab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  toggleTabActive: {},
  toggleTabText: { fontSize: 12, fontWeight: '600' },
  toggleTabTextActive: { color: '#FFFFFF', fontWeight: 'bold' },
  mapSection: { marginTop: 4, marginBottom: 8 },
  selectedDriverCardWrapper: { marginTop: 6, marginBottom: 4 },
  selectedDriverPrompt: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 20 },
  emptyIcon: { fontSize: 36, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 6, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: theme.spacing.lg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: theme.spacing.lg },
  sectionTitle: { fontWeight: '600', marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipActive: {},
  chipText: { fontSize: 13 },
  chipTextActive: { color: '#FFFFFF', fontWeight: 'bold' },
  modalFooter: { flexDirection: 'row', marginTop: theme.spacing.xl, alignItems: 'center' },
  resetBtn: { padding: theme.spacing.md, marginRight: theme.spacing.md },
  resetText: { fontWeight: '600' },
});