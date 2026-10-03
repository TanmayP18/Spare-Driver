import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, Text, ActivityIndicator, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { theme } from '../../theme';
import { DriverCard } from '../../components/DriverCard';
import { DriverService } from '../../services/driverService';
import { DriverSummary } from '../../types';
import { PrimaryButton } from '../../components/PrimaryButton';

export const AvailableDrivers = ({ route, navigation }: any) => {
  const { searchParams } = route.params;
  const [drivers, setDrivers] = useState<DriverSummary[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<DriverSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Sort State
  const [showFilter, setShowFilter] = useState(false);
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'experience' | 'rate'>('recommended');
  const [minRating, setMinRating] = useState<number>(0);
  const [verifOnly, setVerifOnly] = useState(false);

  useEffect(() => {
    loadDrivers();
  }, []);

  const loadDrivers = async () => {
    setLoading(true);
    const duration = searchParams.serviceType === 'Full Day' ? 8 : 4;
    const results = await DriverService.getAvailableDrivers(searchParams.date, searchParams.time, duration);
    setDrivers(results);
    applyFiltersAndSort(results, 'recommended', 0, false);
    setLoading(false);
  };

  const applyFiltersAndSort = (source: DriverSummary[], sort: string, minR: number, verif: boolean) => {
    let result = [...source];
    
    // Filters
    if (minR > 0) result = result.filter(d => d.avgRating >= minR);
    if (verif) result = result.filter(d => d.verificationStatus === 'verified');
    
    // Sorting
    result.sort((a, b) => {
      if (sort === 'recommended') return (b.isRecommended ? 1 : 0) - (a.isRecommended ? 1 : 0);
      if (sort === 'rating') return b.avgRating - a.avgRating;
      if (sort === 'experience') return b.experienceYears - a.experienceYears;
      if (sort === 'rate') return a.indicativeRate - b.indicativeRate;
      return 0;
    });

    setFilteredDrivers(result);
  };

  const handleApplyFilters = () => {
    applyFiltersAndSort(drivers, sortBy, minRating, verifOnly);
    setShowFilter(false);
  };

  const handleResetFilters = () => {
    setSortBy('recommended');
    setMinRating(0);
    setVerifOnly(false);
    applyFiltersAndSort(drivers, 'recommended', 0, false);
    setShowFilter(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredDrivers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.subtitle}>Showing drivers for {searchParams.date}</Text>
            <TouchableOpacity onPress={() => setShowFilter(true)} style={styles.filterBtn}>
              <Text style={styles.filterBtnText}>Filter / Sort</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <DriverCard driver={item} onPress={() => navigation.navigate('DriverProfile', { driverId: item.id, searchParams })} />
        )}
      />

      <Modal visible={showFilter} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Filter & Sort</Text>
            <ScrollView>
              <Text style={styles.sectionTitle}>Sort By</Text>
              {['recommended', 'rating', 'experience', 'rate'].map(s => (
                <TouchableOpacity key={s} style={[styles.chip, sortBy === s && styles.chipActive]} onPress={() => setSortBy(s as any)}>
                  <Text style={[styles.chipText, sortBy === s && styles.chipTextActive]}>
                    {s === 'recommended' ? 'Recommended' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}

              <Text style={styles.sectionTitle}>Minimum Rating</Text>
              <View style={styles.row}>
                {[0, 4, 4.5].map(r => (
                  <TouchableOpacity key={r} style={[styles.chip, minRating === r && styles.chipActive]} onPress={() => setMinRating(r)}>
                    <Text style={[styles.chipText, minRating === r && styles.chipTextActive]}>{r === 0 ? 'Any' : `${r}+ ★`}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Verification</Text>
              <TouchableOpacity style={[styles.chip, verifOnly && styles.chipActive]} onPress={() => setVerifOnly(!verifOnly)}>
                <Text style={[styles.chipText, verifOnly && styles.chipTextActive]}>Verified Drivers Only</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity onPress={handleResetFilters} style={styles.resetBtn}><Text style={styles.resetText}>Reset</Text></TouchableOpacity>
              <PrimaryButton title="Apply" onPress={handleApplyFilters} style={{flex: 1}} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md },
  subtitle: { color: theme.colors.textSecondary },
  filterBtn: { backgroundColor: '#DBEAFE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  filterBtnText: { color: theme.colors.primary, fontWeight: '600', fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.colors.surface, padding: theme.spacing.lg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: theme.spacing.lg, color: theme.colors.textPrimary },
  sectionTitle: { fontWeight: '600', marginTop: theme.spacing.md, marginBottom: theme.spacing.sm, color: theme.colors.textSecondary },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { color: theme.colors.textSecondary },
  chipTextActive: { color: theme.colors.surface, fontWeight: 'bold' },
  modalFooter: { flexDirection: 'row', marginTop: theme.spacing.xl, alignItems: 'center' },
  resetBtn: { padding: theme.spacing.md, marginRight: theme.spacing.md },
  resetText: { color: theme.colors.danger, fontWeight: '600' }
});
