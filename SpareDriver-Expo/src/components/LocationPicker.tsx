import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { theme } from '../theme';
import { FormInput } from './FormInput';
import { TripLocation } from '../types';
import { PlacesError, PlaceSuggestion, PlacesService, MIN_QUERY_LENGTH } from '../services/placesService';
import { DeviceLocationService } from '../services/deviceLocationService';
import { manualLocation } from '../utils/locationUtils';
import { FEATURES } from '../config/features';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface LocationPickerProps {
  label: string;
  value?: TripLocation;
  onChange: (location: TripLocation | undefined) => void;
  error?: string;
}

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Pickup/destination/operating-base location input.
 * - Places API configured: provides address search autocomplete with suggestions and manual fallback.
 * - Manual entry: allows seamless typing of area and landmark without losing focus or disappearing.
 * - Device GPS: "Use Current Location" button available in both search and manual modes using
 *   foreground location (ACCESS_FINE_LOCATION/ACCESS_COARSE_LOCATION) via expo-location.
 */
export const LocationPicker: React.FC<LocationPickerProps> = ({ label, value, onChange, error }) => {
  const { colors, isDark } = useAppTheme();
  const { t, language } = useLanguage();
  const searchAvailable = PlacesService.isConfigured();

  const [mode, setMode] = useState<'search' | 'manual'>(
    searchAvailable && (!value || value.source === 'places') ? 'search' : 'manual'
  );
  const [queryText, setQueryText] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [area, setArea] = useState(value?.area || '');
  const [exactAddress, setExactAddress] = useState(
    value?.source === 'manual' && value.address !== value.area ? value.address : (value?.address || '')
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const sessionToken = useRef(PlacesService.newSessionToken());

  // Sync if external value is set or updated by parent with non-manual provider
  useEffect(() => {
    if (value && value.source !== 'manual') {
      setArea(value.area || '');
      setExactAddress(value.address || '');
    }
  }, [value]);

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setLocationError(null);
    try {
      const res = await DeviceLocationService.getCurrentPosition();
      if (res.permissionGranted && res.location) {
        onChange(res.location);
        setArea(res.location.area);
        setExactAddress(res.location.address);
        setSuggestions([]);
        setQueryText('');
        setLocationError(null);
      } else {
        setLocationError(
          res.error || t('locationPermissionNotGranted')
        );
      }
    } catch (err: any) {
      setLocationError(err?.message || t('couldNotRetrieveLocation'));
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (mode !== 'search' || queryText.trim().length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const results = await PlacesService.autocomplete(queryText, sessionToken.current, language);
        if (!cancelled) {
          setSuggestions(results);
          setSearchError(results.length === 0 ? t('locationNoResults') : null);
        }
      } catch (e) {
        if (!cancelled) handleSearchError(e);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryText, mode]);

  const handleSearchError = (e: unknown) => {
    setSuggestions([]);
    const code = e instanceof PlacesError ? e.code : 'network';
    setSearchError(code === 'network' || code === 'timeout' ? t('locationSearchOffline') : t('locationSearchUnavailable'));
  };

  const selectSuggestion = async (s: PlaceSuggestion) => {
    setBusy(true);
    try {
      const loc = await PlacesService.getPlaceLocation(s.placeId, sessionToken.current, language);
      onChange(loc);
      setArea(loc.area);
      setExactAddress(loc.address);
      setQueryText('');
      setSuggestions([]);
      setSearchError(null);
      sessionToken.current = PlacesService.newSessionToken();
    } catch (e) {
      handleSearchError(e);
    } finally {
      setBusy(false);
    }
  };

  const updateManual = (nextArea: string, nextAddress: string) => {
    setArea(nextArea);
    setExactAddress(nextAddress);
    onChange(nextArea.trim() ? manualLocation(nextArea, nextAddress) : undefined);
  };

  const handleClearSelected = () => {
    onChange(undefined);
    setArea('');
    setExactAddress('');
    setQueryText('');
    setSuggestions([]);
    setLocationError(null);
  };

  const switchToManual = () => {
    setMode('manual');
    setSuggestions([]);
    setSearchError(null);
    if (value?.source === 'places' || value?.source === 'device') {
      updateManual(value.area, value.address);
    }
  };

  const isSelected = Boolean(value && (value.source === 'places' || value.source === 'device'));

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>

      {isSelected && value ? (
        <View style={[styles.selected, { borderColor: colors.border, backgroundColor: isDark ? colors.surface : '#F8FAFC' }]}>
          <Text style={[styles.selectedAddress, { color: colors.textPrimary }]}>📍 {value.address}</Text>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            {t('locationAreaLabel')}: {value.area}
            {value.lat && value.lng ? ` • 🎯 ${t('gpsCoordinatesActive')}` : ` • ✍️ ${t('manualEntryLabel')}`}
          </Text>
          <TouchableOpacity onPress={handleClearSelected} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.primary }]}>{t('changeLocation')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isSelected && mode === 'search' ? (
        <View>
          <FormInput
            label={t('searchAddress')}
            placeholder={t('searchAddressPlaceholder')}
            value={queryText}
            onChangeText={setQueryText}
            error={error}
            autoCorrect={false}
          />
          {busy ? <ActivityIndicator color={colors.primary} style={styles.busy} /> : null}

          {/* USE CURRENT LOCATION BUTTON */}
          <TouchableOpacity
            style={[styles.gpsButton, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF' }]}
            onPress={handleUseCurrentLocation}
            disabled={locating}
            accessibilityRole="button"
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 6 }} />
            ) : (
              <Text style={styles.gpsIcon}>🎯</Text>
            )}
            <Text style={[styles.gpsButtonText, { color: colors.primary }]}>
              {locating ? t('determiningGpsLocation') : t('useCurrentLocation')}
            </Text>
          </TouchableOpacity>

          {locationError ? (
            <View style={[styles.errorBox, { borderColor: colors.danger }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>⚠️ {locationError}</Text>
            </View>
          ) : null}

          {suggestions.map((s) => (
            <TouchableOpacity
              key={s.placeId}
              style={[styles.suggestion, { borderBottomColor: colors.border }]}
              onPress={() => selectSuggestion(s)}
              accessibilityRole="button"
            >
              <Text style={[styles.primaryText, { color: colors.textPrimary }]}>{s.primaryText}</Text>
              {s.secondaryText ? (
                <Text style={[styles.hint, { color: colors.textSecondary }]}>{s.secondaryText}</Text>
              ) : null}
            </TouchableOpacity>
          ))}
          {searchError ? <Text style={[styles.hint, { color: colors.danger }]}>{searchError}</Text> : null}

          <TouchableOpacity
            onPress={switchToManual}
            accessibilityRole="button"
            style={{ marginTop: 8 }}
          >
            <Text style={[styles.link, { color: colors.primary }]}>
              {t('enterAddressManually')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {!isSelected && mode === 'manual' ? (
        <View>
          {/* USE CURRENT LOCATION BUTTON IN MANUAL MODE */}
          <TouchableOpacity
            style={[styles.gpsButton, { borderColor: colors.border, backgroundColor: isDark ? colors.surfaceVariant : '#EFF6FF' }]}
            onPress={handleUseCurrentLocation}
            disabled={locating}
            accessibilityRole="button"
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 6 }} />
            ) : (
              <Text style={styles.gpsIcon}>🎯</Text>
            )}
            <Text style={[styles.gpsButtonText, { color: colors.primary }]}>
              {locating ? t('determiningGpsLocation') : t('useCurrentLocation')}
            </Text>
          </TouchableOpacity>

          {locationError ? (
            <View style={[styles.errorBox, { borderColor: colors.danger }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>⚠️ {locationError}</Text>
            </View>
          ) : null}

          <FormInput
            label={`${t('locationAreaLabel')} *`}
            placeholder={t('locationAreaPlaceholder')}
            value={area}
            onChangeText={(v) => updateManual(v, exactAddress)}
            error={error}
          />
          <FormInput
            label={t('exactAddressLabel')}
            placeholder={t('exactAddressPlaceholder')}
            value={exactAddress}
            onChangeText={(v) => updateManual(area, v)}
          />
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            {FEATURES.privateTripDetails ? t('exactAddressHintPrivate') : t('exactAddressHintShared')}
          </Text>

          {searchAvailable ? (
            <TouchableOpacity
              onPress={() => setMode('search')}
              accessibilityRole="button"
              style={{ marginTop: 8 }}
            >
              <Text style={[styles.link, { color: colors.primary }]}>
                {t('searchAddressInstead')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  selected: { borderWidth: 1, borderRadius: theme.radii.standard, padding: 12, marginBottom: 6 },
  selectedAddress: { fontSize: 14, fontWeight: '500' },
  suggestion: { paddingVertical: 10, borderBottomWidth: 1 },
  primaryText: { fontSize: 14 },
  hint: { fontSize: 11, marginTop: 4 },
  link: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  busy: { marginVertical: 6 },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.radii.standard,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 8,
  },
  gpsIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  gpsButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorBox: {
    padding: 8,
    borderRadius: theme.radii.standard,
    borderWidth: 1,
    marginBottom: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  errorText: {
    fontSize: 12,
  },
});
