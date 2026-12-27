import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, View, StyleSheet, Pressable, ActivityIndicator, Platform } from 'react-native';
import { AppText as Text } from './AppText';
import MapView, { PROVIDER_GOOGLE, Region, MapPressEvent } from 'react-native-maps';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertCircle, LocateFixed, MapPin, X } from 'lucide-react-native';
import { theme, makeShadow } from '../theme';
import { PrimaryButton } from './PrimaryButton';
import { TripLocation } from '../types';
import { DeviceLocationService } from '../services/deviceLocationService';
import { isValidCoordinate } from '../utils/locationUtils';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

interface MapLocationPickerModalProps {
  visible: boolean;
  title?: string;
  initialLocation?: TripLocation;
  onClose: () => void;
  onConfirm: (location: TripLocation) => void;
}

/** Kolhapur city centre — default when neither saved coordinates nor GPS are available. */
const DEFAULT_REGION: Region = {
  latitude: 16.705,
  longitude: 74.2433,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
};
const PIN_DELTA = 0.01;
const GEOCODE_DEBOUNCE_MS = 600;
const GEOCODE_TIMEOUT_MS = 6000;
const PIN_SIZE = 40;

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      v => {
        clearTimeout(timer);
        resolve(v);
      },
      e => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });

const regionFor = (lat: number, lng: number): Region => ({
  latitude: lat,
  longitude: lng,
  latitudeDelta: PIN_DELTA,
  longitudeDelta: PIN_DELTA,
});

/**
 * Full-screen "choose on map" picker. A fixed pin sits at the centre of the map;
 * the user drags the map underneath it (or taps to jump the camera there). The
 * centre coordinate is reverse-geocoded after the map settles, with a coordinate
 * fallback when geocoding fails or the device is offline.
 */
export const MapLocationPickerModal: React.FC<MapLocationPickerModalProps> = ({
  visible,
  title,
  initialLocation,
  onClose,
  onConfirm,
}) => {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const userMoved = useRef(false);
  const geocodeSeq = useRef(0);
  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasInitialCoords = Boolean(
    initialLocation &&
      typeof initialLocation.lat === 'number' &&
      typeof initialLocation.lng === 'number' &&
      isValidCoordinate(initialLocation.lat, initialLocation.lng),
  );
  const startRegion: Region = hasInitialCoords
    ? regionFor(initialLocation!.lat as number, initialLocation!.lng as number)
    : DEFAULT_REGION;

  const [center, setCenter] = useState<{ latitude: number; longitude: number }>({
    latitude: startRegion.latitude,
    longitude: startRegion.longitude,
  });
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const coordsLabel = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  const resolveAddress = useCallback(
    async (lat: number, lng: number) => {
      const seq = ++geocodeSeq.current;
      setResolving(true);
      const fallbackAddress = t('loc4_pinnedCoords', { coords: coordsLabel(lat, lng) });
      try {
        const results = await withTimeout(
          Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }),
          GEOCODE_TIMEOUT_MS,
        );
        if (seq !== geocodeSeq.current) return;
        const first = results && results[0];
        if (first) {
          const nextArea = first.district || first.subregion || first.city || first.name || '';
          const parts = [first.name, first.street, first.district, first.city].filter(
            (p, i, arr): p is string => Boolean(p) && arr.indexOf(p) === i,
          );
          setAddress(parts.length > 0 ? parts.join(', ') : fallbackAddress);
          setArea(nextArea || t('loc4_pinnedLocation'));
        } else {
          setAddress(fallbackAddress);
          setArea(t('loc4_pinnedLocation'));
        }
      } catch {
        if (seq !== geocodeSeq.current) return;
        setAddress(fallbackAddress);
        setArea(t('loc4_pinnedLocation'));
      } finally {
        if (seq === geocodeSeq.current) setResolving(false);
      }
    },
    [t],
  );

  const scheduleGeocode = useCallback(
    (lat: number, lng: number) => {
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      setResolving(true);
      geocodeTimer.current = setTimeout(() => {
        resolveAddress(lat, lng);
      }, GEOCODE_DEBOUNCE_MS);
    },
    [resolveAddress],
  );

  // Reset on open: seed from existing coordinates, else try GPS silently (no prompt).
  useEffect(() => {
    if (!visible) return;
    userMoved.current = false;
    setGpsError(null);
    setCenter({ latitude: startRegion.latitude, longitude: startRegion.longitude });
    if (hasInitialCoords && initialLocation) {
      setAddress(initialLocation.address || '');
      setArea(initialLocation.area || '');
      setResolving(false);
    } else {
      scheduleGeocode(startRegion.latitude, startRegion.longitude);
    }

    let cancelled = false;
    if (!hasInitialCoords) {
      (async () => {
        try {
          const granted = await DeviceLocationService.hasForegroundPermission();
          if (!granted || cancelled) return;
          const pos = await withTimeout(
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            GEOCODE_TIMEOUT_MS,
          );
          if (cancelled || userMoved.current) return;
          const { latitude, longitude } = pos.coords;
          if (!isValidCoordinate(latitude, longitude)) return;
          mapRef.current?.animateToRegion(regionFor(latitude, longitude), 400);
        } catch {
          // Silent: Kolhapur default stays in place.
        }
      })();
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(
    () => () => {
      if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
      geocodeSeq.current += 1;
    },
    [],
  );

  const handleRegionChangeComplete = (region: Region, details?: { isGesture?: boolean }) => {
    if (details?.isGesture) userMoved.current = true;
    const moved =
      Math.abs(region.latitude - center.latitude) > 1e-6 ||
      Math.abs(region.longitude - center.longitude) > 1e-6;
    if (!moved && address) return;
    setCenter({ latitude: region.latitude, longitude: region.longitude });
    scheduleGeocode(region.latitude, region.longitude);
  };

  const handleMapPress = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    userMoved.current = true;
    mapRef.current?.animateCamera({ center: { latitude, longitude } }, { duration: 300 });
  };

  const handleRecenter = async () => {
    setLocating(true);
    setGpsError(null);
    try {
      const res = await DeviceLocationService.getCurrentPosition();
      const loc = res.location;
      if (res.permissionGranted && loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        userMoved.current = true;
        mapRef.current?.animateToRegion(regionFor(loc.lat, loc.lng), 400);
      } else {
        setGpsError(res.permissionGranted ? t('couldNotRetrieveLocation') : t('locationPermissionNotGranted'));
      }
    } catch {
      setGpsError(t('couldNotRetrieveLocation'));
    } finally {
      setLocating(false);
    }
  };

  const handleConfirm = () => {
    const { latitude, longitude } = center;
    const fallbackAddress = t('loc4_pinnedCoords', { coords: coordsLabel(latitude, longitude) });
    onConfirm({
      address: address || fallbackAddress,
      area: area || t('loc4_pinnedLocation'),
      lat: latitude,
      lng: longitude,
      source: 'map',
    });
    onClose();
  };

  const displayAddress =
    address || t('loc4_pinnedCoords', { coords: coordsLabel(center.latitude, center.longitude) });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + theme.spacing.sm,
              backgroundColor: colors.surface,
              borderBottomColor: colors.borderSubtle,
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('loc4_closeMapA11y')}
            hitSlop={theme.hitSlop}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: pressed ? colors.surfaceSunken : 'transparent' },
            ]}
          >
            <X size={22} color={colors.textPrimary} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.headerTextCol}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title || t('loc4_chooseOnMap')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t('loc4_moveMapHint')}
            </Text>
          </View>
        </View>

        <View style={styles.mapWrap}>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            initialRegion={startRegion}
            onRegionChangeComplete={handleRegionChangeComplete}
            onPress={handleMapPress}
            rotateEnabled={false}
            pitchEnabled={false}
            toolbarEnabled={false}
            showsUserLocation={false}
          />

          <View pointerEvents="none" style={styles.pinOverlay}>
            <View style={styles.pinLift}>
              <MapPin size={PIN_SIZE} color={colors.primary} fill={colors.surface} strokeWidth={2.4} />
            </View>
            <View style={[styles.pinShadow, { backgroundColor: colors.overlay }]} />
          </View>

          <Pressable
            onPress={handleRecenter}
            disabled={locating}
            accessibilityRole="button"
            accessibilityLabel={t('loc4_recenterA11y')}
            style={({ pressed }) => [
              styles.recenter,
              {
                backgroundColor: pressed ? colors.surfaceSunken : colors.surfaceElevated,
                borderColor: colors.border,
              },
              makeShadow(2, colors.shadow),
            ]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <LocateFixed size={22} color={colors.primary} strokeWidth={2.2} />
            )}
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            {
              paddingBottom: insets.bottom + theme.spacing.md,
              backgroundColor: colors.surfaceElevated,
              borderTopColor: colors.borderSubtle,
            },
            makeShadow(3, colors.shadow),
          ]}
        >
          {gpsError ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
              <AlertCircle size={14} color={colors.dangerSoftText} strokeWidth={2.4} />
              <Text style={[styles.errorText, { color: colors.dangerSoftText }]}>{gpsError}</Text>
            </View>
          ) : null}
          <View style={styles.addressRow}>
            <View style={[styles.addressIcon, { backgroundColor: colors.primarySoft }]}>
              <MapPin size={18} color={colors.primarySoftText} strokeWidth={2.4} />
            </View>
            <View style={styles.addressTextCol}>
              {resolving ? (
                <View style={styles.resolvingRow}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={[styles.resolvingText, { color: colors.textSecondary }]}>
                    {t('loc4_resolvingAddress')}
                  </Text>
                </View>
              ) : (
                <Text style={[styles.address, { color: colors.textPrimary }]} numberOfLines={2}>
                  {displayAddress}
                </Text>
              )}
            </View>
          </View>
          <PrimaryButton
            title={t('loc4_confirmLocation')}
            onPress={handleConfirm}
            disabled={resolving}
            icon={MapPin}
            fullWidth
            testID="map-picker-confirm"
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeButton: {
    width: theme.minTouch,
    height: theme.minTouch,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -theme.spacing.sm,
  },
  headerTextCol: { flex: 1, marginLeft: theme.spacing.xs },
  title: { ...theme.typography.heading },
  subtitle: { ...theme.typography.small },
  mapWrap: { flex: 1 },
  pinOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Lift the pin so its tip (bottom of the icon) lands on the exact map centre.
  pinLift: { marginBottom: PIN_SIZE },
  pinShadow: {
    position: 'absolute',
    width: 10,
    height: 4,
    borderRadius: 5,
    opacity: 0.5,
  },
  recenter: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    width: 48,
    height: 48,
    borderRadius: theme.radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: theme.radii.lg,
    borderTopRightRadius: theme.radii.lg,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.md, minHeight: 44 },
  addressIcon: {
    width: 36,
    height: 36,
    borderRadius: theme.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressTextCol: { flex: 1, marginLeft: theme.spacing.sm },
  address: { ...theme.typography.label },
  resolvingRow: { flexDirection: 'row', alignItems: 'center' },
  resolvingText: { ...theme.typography.bodyMd, marginLeft: theme.spacing.sm },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.sm,
  },
  errorText: { ...theme.typography.small, marginLeft: 6, flex: 1 },
});
