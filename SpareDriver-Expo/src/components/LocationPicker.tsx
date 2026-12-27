import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { AppText as Text, AppTextInput as TextInput } from './AppText';
import { AlertCircle, Crosshair, LocateFixed, Map as MapIcon, MapPin, PencilLine, Search, X } from 'lucide-react-native';
import { theme, makeShadow } from '../theme';
import { FormInput } from './FormInput';
import { MapLocationPickerModal } from './MapLocationPickerModal';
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
  /** Show the "Use Current Location" (device GPS) action. Default true. */
  allowCurrentLocation?: boolean;
  /** Show the "Choose on Map" action. Default true. */
  allowMapPicker?: boolean;
  /** Title for the map picker modal header. */
  mapModalTitle?: string;
}

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Pickup/destination/operating-base location input.
 * - Places API configured: provides address search autocomplete with suggestions and manual fallback.
 * - Manual entry: allows seamless typing of area and landmark without losing focus or disappearing.
 * - Device GPS: "Use Current Location" button available in both search and manual modes using
 *   foreground location (ACCESS_FINE_LOCATION/ACCESS_COARSE_LOCATION) via expo-location.
 */
export const LocationPicker: React.FC<LocationPickerProps> = ({
  label,
  value,
  onChange,
  error,
  allowCurrentLocation = true,
  allowMapPicker = true,
  mapModalTitle,
}) => {
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const searchAvailable = PlacesService.isConfigured();

  const [mode, setMode] = useState<'search' | 'manual'>(
    searchAvailable && (!value || value.source === 'places' || value.source === 'map') ? 'search' : 'manual'
  );
  const [mapOpen, setMapOpen] = useState(false);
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
  const [focused, setFocused] = useState(false);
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
    if (value?.source === 'places' || value?.source === 'device' || value?.source === 'map') {
      updateManual(value.area, value.address);
    }
  };

  const handleMapConfirm = (loc: TripLocation) => {
    onChange(loc);
    setArea(loc.area);
    setExactAddress(loc.address);
    setQueryText('');
    setSuggestions([]);
    setSearchError(null);
    setLocationError(null);
  };

  const isSelected = Boolean(
    value && (value.source === 'places' || value.source === 'device' || value.source === 'map')
  );

  const gpsButton = allowCurrentLocation ? (
    <Pressable
      onPress={handleUseCurrentLocation}
      disabled={locating}
      accessibilityRole="button"
      accessibilityLabel={t('useCurrentLocation')}
      style={({ pressed }) => [
        styles.actionChip,
        {
          borderColor: colors.border,
          backgroundColor: pressed ? colors.primarySoft : colors.surface,
          opacity: locating ? 0.7 : 1,
        },
      ]}
    >
      {locating ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <LocateFixed size={16} color={colors.primary} strokeWidth={2.4} />
      )}
      <Text style={[styles.actionChipText, { color: colors.primary }]}>
        {locating ? t('determiningGpsLocation') : t('useCurrentLocation')}
      </Text>
    </Pressable>
  ) : null;

  const mapButton = allowMapPicker ? (
    <Pressable
      onPress={() => setMapOpen(true)}
      accessibilityRole="button"
      accessibilityLabel={t('loc4_chooseOnMap')}
      style={({ pressed }) => [
        styles.actionChip,
        {
          borderColor: colors.border,
          backgroundColor: pressed ? colors.primarySoft : colors.surface,
        },
      ]}
    >
      <MapIcon size={16} color={colors.primary} strokeWidth={2.4} />
      <Text style={[styles.actionChipText, { color: colors.primary }]}>
        {t('loc4_chooseOnMap')}
      </Text>
    </Pressable>
  ) : null;

  const actionRow =
    gpsButton || mapButton ? (
      <View style={styles.actionRow}>
        {gpsButton}
        {gpsButton && mapButton ? <View style={styles.actionGap} /> : null}
        {mapButton}
      </View>
    ) : null;

  const locationErrorBox = locationError ? (
    <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
      <AlertCircle size={14} color={colors.dangerSoftText} strokeWidth={2.4} />
      <Text style={[styles.errorText, { color: colors.dangerSoftText }]}>{locationError}</Text>
    </View>
  ) : null;

  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>

      {isSelected && value ? (
        <View style={[styles.selected, { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
          <View style={styles.selectedRow}>
            <MapPin size={18} color={colors.primarySoftText} strokeWidth={2.4} />
            <View style={styles.selectedTextCol}>
              <Text style={[styles.selectedAddress, { color: colors.textPrimary }]} numberOfLines={2}>
                {value.address}
              </Text>
              <View style={styles.selectedMetaRow}>
                {value.lat && value.lng ? (
                  <Crosshair size={11} color={colors.textSecondary} strokeWidth={2.4} />
                ) : (
                  <PencilLine size={11} color={colors.textSecondary} strokeWidth={2.4} />
                )}
                <Text style={[styles.hint, styles.selectedMeta, { color: colors.textSecondary }]}>
                  {t('locationAreaLabel')}: {value.area} · {value.lat && value.lng ? t('gpsCoordinatesActive') : t('manualEntryLabel')}
                </Text>
              </View>
            </View>
          </View>
          <Pressable onPress={handleClearSelected} accessibilityRole="button" hitSlop={theme.hitSlop}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('changeLocation')}</Text>
          </Pressable>
        </View>
      ) : null}

      {!isSelected && mode === 'search' ? (
        <View>
          <Text style={[styles.subLabel, { color: colors.textSecondary }]}>{t('searchAddress')}</Text>
          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: colors.surfaceSunken,
                borderColor,
                borderWidth: focused || error ? 2 : 1,
              },
            ]}
          >
            <Search size={18} color={focused ? colors.primary : colors.textSecondary} strokeWidth={2.2} />
            <TextInput
              style={[styles.input, { color: colors.inputText }]}
              placeholder={t('searchAddressPlaceholder')}
              placeholderTextColor={colors.inputPlaceholder}
              value={queryText}
              onChangeText={setQueryText}
              autoCorrect={false}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              accessibilityLabel={t('searchAddress')}
            />
            {busy ? <ActivityIndicator size="small" color={colors.primary} style={styles.inputIcon} /> : null}
            {queryText.length > 0 ? (
              <Pressable
                onPress={() => setQueryText('')}
                accessibilityRole="button"
                accessibilityLabel={t('loc3_clearSearchA11y')}
                hitSlop={theme.hitSlop}
                style={styles.inputIcon}
              >
                <X size={18} color={colors.textSecondary} strokeWidth={2.2} />
              </Pressable>
            ) : null}
          </View>
          {error ? <Text style={[styles.hint, { color: colors.danger }]}>{error}</Text> : null}

          {suggestions.length > 0 ? (
            <View
              style={[
                styles.dropdown,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                makeShadow(2, colors.shadow),
              ]}
            >
              {suggestions.map((s, idx) => (
                <Pressable
                  key={s.placeId}
                  onPress={() => selectSuggestion(s)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.suggestion,
                    idx < suggestions.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.borderSubtle,
                    },
                    pressed && { backgroundColor: colors.surfaceSunken },
                  ]}
                >
                  <MapPin size={16} color={colors.textSecondary} strokeWidth={2.2} />
                  <View style={styles.suggestionTextCol}>
                    <Text style={[styles.primaryText, { color: colors.textPrimary }]} numberOfLines={1}>
                      {s.primaryText}
                    </Text>
                    {s.secondaryText ? (
                      <Text style={[styles.hint, styles.noTop, { color: colors.textSecondary }]} numberOfLines={1}>
                        {s.secondaryText}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          {searchError ? <Text style={[styles.hint, { color: colors.danger }]}>{searchError}</Text> : null}

          {actionRow}
          {locationErrorBox}

          <Pressable onPress={switchToManual} accessibilityRole="button" hitSlop={theme.hitSlop}>
            <Text style={[styles.link, { color: colors.primary }]}>{t('enterAddressManually')}</Text>
          </Pressable>
        </View>
      ) : null}

      {!isSelected && mode === 'manual' ? (
        <View>
          {actionRow}
          {locationErrorBox}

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
            <Pressable onPress={() => setMode('search')} accessibilityRole="button" hitSlop={theme.hitSlop}>
              <Text style={[styles.link, { color: colors.primary }]}>{t('searchAddressInstead')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {allowMapPicker ? (
        <MapLocationPickerModal
          visible={mapOpen}
          title={mapModalTitle || t('loc4_chooseOnMap')}
          initialLocation={value}
          onClose={() => setMapOpen(false)}
          onConfirm={handleMapConfirm}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.md },
  label: { ...theme.typography.label, marginBottom: 6 },
  subLabel: { ...theme.typography.small, marginBottom: 6 },
  selected: { borderWidth: 2, borderRadius: theme.radii.md, padding: 12, marginBottom: 6 },
  selectedRow: { flexDirection: 'row', alignItems: 'flex-start' },
  selectedTextCol: { flex: 1, marginLeft: theme.spacing.sm },
  selectedAddress: { ...theme.typography.label },
  selectedMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  selectedMeta: { marginTop: 0, marginLeft: 4, flex: 1 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.minTouch,
    borderRadius: theme.radii.md,
    paddingHorizontal: 12,
  },
  input: { ...theme.typography.bodyLg, flex: 1, marginLeft: theme.spacing.sm, paddingVertical: 10 },
  inputIcon: { marginLeft: theme.spacing.sm },
  dropdown: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    marginTop: 6,
    overflow: 'hidden',
  },
  suggestion: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12 },
  suggestionTextCol: { flex: 1, marginLeft: 10 },
  primaryText: { ...theme.typography.bodyMd, fontWeight: '600' },
  hint: { ...theme.typography.small, marginTop: 4 },
  noTop: { marginTop: 0 },
  link: { ...theme.typography.label, marginTop: 8 },
  actionRow: { flexDirection: 'row', marginTop: 10, marginBottom: 4 },
  actionGap: { width: theme.spacing.sm },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: theme.radii.md,
    borderWidth: 1,
  },
  actionChipText: { ...theme.typography.label, marginLeft: 6, flexShrink: 1 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    borderRadius: theme.radii.md,
    marginTop: 6,
    marginBottom: 4,
  },
  errorText: { ...theme.typography.small, marginLeft: 6, flex: 1 },
});
