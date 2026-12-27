import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { AppText as Text } from './AppText';
import MapView, { Marker, Circle, Callout, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { MapPin, Navigation, Clock, Route, Star, Users } from 'lucide-react-native';
import { theme, makeShadow } from '../theme';
import { TripLocation, DriverSummary } from '../types';
import { getRatingLabel } from '../utils/driverReviewRatings';
import { isValidCoordinate } from '../utils/locationUtils';
import { getAdminMinRates, resolveDriverRateCard } from '../utils/rateCardUtils';
import { RateCardService } from '../services/rateCardService';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { IconBadge } from './IconBadge';

export interface TripMapViewProps {
  pickupLocation?: TripLocation;
  stops?: TripLocation[];
  destinationLocation?: TripLocation;
  drivers?: DriverSummary[];
  selectedDriverId?: string;
  onSelectDriver?: (driver: DriverSummary) => void;
  showRadiusCircle?: boolean;
  radiusKm?: number; // default: 10
  height?: number;
  style?: StyleProp<ViewStyle>;
  interactive?: boolean;
  /** Show the pickup / stops / drop legend pills. Defaults to route mode (no radius circle). */
  showLegend?: boolean;
  /** Optional duration text rendered as a Clock legend pill (e.g. "8h"). */
  durationLabel?: string;
}

const DEFAULT_LATITUDE_DELTA = 0.22; // ~24 km view height, fits 10 km radius well
const DEFAULT_LONGITUDE_DELTA = 0.22;

/** Converts a #RRGGBB colour to rgba() with the given alpha; returns the input unchanged otherwise. */
const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

export const TripMapView: React.FC<TripMapViewProps> = ({
  pickupLocation,
  stops = [],
  destinationLocation,
  drivers = [],
  selectedDriverId,
  onSelectDriver,
  showRadiusCircle = true,
  radiusKm = 10,
  height = 280,
  style,
  interactive = true,
  showLegend,
  durationLabel,
}) => {
  const mapRef = useRef<MapView>(null);
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const hasPickupCoords =
    !!pickupLocation && isValidCoordinate(pickupLocation.lat, pickupLocation.lng);

  const validStops = (stops || [])
    .map((loc, idx) => ({ loc, index: idx }))
    .filter(({ loc }) => isValidCoordinate(loc.lat, loc.lng));

  const hasDestCoords =
    !!destinationLocation && isValidCoordinate(destinationLocation.lat, destinationLocation.lng);

  const routeCoords: Array<{ latitude: number; longitude: number }> = [
    ...(hasPickupCoords
      ? [{ latitude: pickupLocation!.lat as number, longitude: pickupLocation!.lng as number }]
      : []),
    ...validStops.map(({ loc }) => ({
      latitude: loc.lat as number,
      longitude: loc.lng as number,
    })),
    ...(hasDestCoords
      ? [{ latitude: destinationLocation!.lat as number, longitude: destinationLocation!.lng as number }]
      : []),
  ];

  const initialAnchor = routeCoords[0];

  const initialRegion: Region = initialAnchor
    ? {
        latitude: initialAnchor.latitude,
        longitude: initialAnchor.longitude,
        latitudeDelta: DEFAULT_LATITUDE_DELTA,
        longitudeDelta: DEFAULT_LONGITUDE_DELTA,
      }
    : {
        // Fallback default coordinates (Kolhapur city center, Maharashtra)
        latitude: 16.7050,
        longitude: 74.2433,
        latitudeDelta: DEFAULT_LATITUDE_DELTA,
        longitudeDelta: DEFAULT_LONGITUDE_DELTA,
      };

  const fitMapCamera = () => {
    if (!mapRef.current) return;
    if (routeCoords.length >= 2 && (!showRadiusCircle || drivers.length === 0)) {
      mapRef.current.fitToCoordinates(routeCoords, {
        edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
        animated: true,
      });
    } else if (hasPickupCoords) {
      mapRef.current.animateToRegion(
        {
          latitude: pickupLocation!.lat as number,
          longitude: pickupLocation!.lng as number,
          latitudeDelta: DEFAULT_LATITUDE_DELTA,
          longitudeDelta: DEFAULT_LONGITUDE_DELTA,
        },
        500
      );
    } else if (initialAnchor) {
      mapRef.current.animateToRegion(
        {
          latitude: initialAnchor.latitude,
          longitude: initialAnchor.longitude,
          latitudeDelta: DEFAULT_LATITUDE_DELTA,
          longitudeDelta: DEFAULT_LONGITUDE_DELTA,
        },
        500
      );
    }
  };

  useEffect(() => {
    fitMapCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pickupLocation?.lat,
    pickupLocation?.lng,
    destinationLocation?.lat,
    destinationLocation?.lng,
    validStops.length,
    showRadiusCircle,
    drivers.length,
  ]);

  if (routeCoords.length === 0) {
    return (
      <View
        style={[
          styles.fallbackContainer,
          { height, backgroundColor: colors.surfaceSunken, borderColor: colors.borderSubtle },
          style,
        ]}
      >
        <IconBadge icon={MapPin} tone="primary" size="lg" />
        <Text style={[styles.fallbackTitle, { color: colors.textPrimary }]}>
          {t('mapViewUnavailable')}
        </Text>
        <Text style={[styles.fallbackMessage, { color: colors.textSecondary }]}>
          {pickupLocation?.address || pickupLocation?.area
            ? t('mapPickupMissingCoords')
            : t('mapSelectPickupPrompt')}
        </Text>
      </View>
    );
  }

  const radiusMeters = radiusKm * 1000;
  const legendVisible = showLegend ?? !showRadiusCircle;

  const calloutBoxColors = { backgroundColor: colors.surfaceElevated };
  const pinBorder = { borderColor: colors.surface };

  const renderLegendPill = (
    key: string,
    Icon: typeof MapPin,
    iconColor: string,
    label: string,
  ) => (
    <View
      key={key}
      style={[
        styles.legendPill,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
      ]}
    >
      <Icon size={12} color={iconColor} strokeWidth={2.4} />
      <Text style={[styles.legendText, { color: colors.textPrimary }]}>
        {label}
      </Text>
    </View>
  );

  return (
    <View
      style={[
        styles.wrapper,
        { height, borderColor: colors.borderSubtle, backgroundColor: colors.surfaceSunken },
        style,
      ]}
    >
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        onMapReady={fitMapCamera}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={false}
        pitchEnabled={false}
      >
        {/* MULTI-STOP ROUTE POLYLINE */}
        {routeCoords.length >= 2 && (
          <Polyline
            coordinates={routeCoords}
            strokeColor={colors.primary}
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* 10 KM DISCOVERY RADIUS CIRCLE */}
        {showRadiusCircle && hasPickupCoords && (
          <Circle
            center={{ latitude: pickupLocation!.lat as number, longitude: pickupLocation!.lng as number }}
            radius={radiusMeters}
            fillColor={withAlpha(colors.primary, 0.12)}
            strokeColor={colors.primary}
            strokeWidth={2}
          />
        )}

        {/* CUSTOMER PICKUP PIN */}
        {hasPickupCoords && (
          <Marker
            coordinate={{ latitude: pickupLocation!.lat as number, longitude: pickupLocation!.lng as number }}
            title={t('pickupLocation')}
            description={pickupLocation!.area || pickupLocation!.address}
            tracksViewChanges={false}
          >
            <View
              collapsable={false}
              style={[styles.pinBadge, pinBorder, { backgroundColor: colors.success }]}
            >
              <Text style={[styles.pinBadgeText, { color: colors.textOnSuccess }]}>
                {t('pickupPinShort')}
              </Text>
            </View>
            <Callout>
              <View style={[styles.calloutBox, calloutBoxColors]}>
                <Text style={[styles.calloutTitle, { color: colors.textPrimary }]}>
                  {t('pickupLocation')}
                </Text>
                <Text style={[styles.calloutText, { color: colors.textSecondary }]}>
                  {pickupLocation!.area || pickupLocation!.address}
                </Text>
                {showRadiusCircle && (
                  <Text style={[styles.calloutRadiusNote, { color: colors.primary }]}>
                    {t('mapDiscoveryRadiusActive')}
                  </Text>
                )}
              </View>
            </Callout>
          </Marker>
        )}

        {/* NUMBERED INTERMEDIATE STOP PINS */}
        {validStops.map(({ loc, index }) => (
          <Marker
            key={`stop-${index}-${loc.lat}-${loc.lng}`}
            coordinate={{ latitude: loc.lat as number, longitude: loc.lng as number }}
            title={t('stopPinTitle', { index: index + 1 })}
            description={loc.address || loc.area}
            tracksViewChanges={false}
          >
            <View
              collapsable={false}
              style={[styles.pinBadge, pinBorder, { backgroundColor: colors.warning }]}
            >
              <Text style={[styles.pinBadgeText, { color: colors.textOnWarning }]}>{index + 1}</Text>
            </View>
            <Callout>
              <View style={[styles.calloutBox, calloutBoxColors]}>
                <Text style={[styles.calloutTitle, { color: colors.textPrimary }]}>
                  {t('stopPinTitle', { index: index + 1 })}
                </Text>
                <Text style={[styles.calloutText, { color: colors.textSecondary }]}>
                  {loc.address || loc.area}
                </Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {/* DESTINATION PIN (IF COORDINATES AVAILABLE) */}
        {hasDestCoords && (
          <Marker
            coordinate={{
              latitude: destinationLocation!.lat as number,
              longitude: destinationLocation!.lng as number,
            }}
            title={t('destinationLocation')}
            description={destinationLocation!.area || destinationLocation!.address}
            tracksViewChanges={false}
          >
            <View
              collapsable={false}
              style={[styles.pinBadge, pinBorder, { backgroundColor: colors.danger }]}
            >
              <Text style={[styles.pinBadgeText, { color: colors.textOnDanger }]}>
                {t('destinationPinShort')}
              </Text>
            </View>
            <Callout>
              <View style={[styles.calloutBox, calloutBoxColors]}>
                <Text style={[styles.calloutTitle, { color: colors.textPrimary }]}>
                  {t('destinationLocation')}
                </Text>
                <Text style={[styles.calloutText, { color: colors.textSecondary }]}>
                  {destinationLocation!.area || destinationLocation!.address}
                </Text>
              </View>
            </Callout>
          </Marker>
        )}

        {/* ELIGIBLE NEARBY DRIVER PINS */}
        {drivers.map((driver) => {
          const base = driver.baseLocation;
          if (!base || !isValidCoordinate(base.lat, base.lng)) return null;

          const isSelected = selectedDriverId === driver.id;
          const driverDaily = resolveDriverRateCard(
            driver,
            getAdminMinRates(RateCardService.getCachedRateCard())
          ).local;

          return (
            <Marker
              key={driver.id}
              coordinate={{ latitude: base.lat as number, longitude: base.lng as number }}
              title={driver.name}
              description={`${getRatingLabel(driver, t('ratingNewLabel'))} • ₹${driverDaily}${t('perDay')} • ~${driver.distanceKm || 0} km`}
              pinColor={isSelected ? 'yellow' : 'blue'}
              onPress={() => onSelectDriver && onSelectDriver(driver)}
            >
              <Callout onPress={() => onSelectDriver && onSelectDriver(driver)}>
                <View style={[styles.calloutBox, calloutBoxColors]}>
                  <Text style={[styles.calloutTitle, { color: colors.textPrimary }]}>{driver.name}</Text>
                  <View style={styles.calloutRatingRow}>
                    <Star size={12} color={colors.starActive} fill={colors.starActive} />
                    <Text style={[styles.calloutSub, styles.calloutRatingText, { color: colors.textSecondary }]}>
                      {getRatingLabel(driver, t('ratingNewLabel'))} ({t('reviewsCountLabel', { count: driver.reviewCount })}) • {t('yrsExpShort', { years: driver.experienceYears })}
                    </Text>
                  </View>
                  {driver.distanceKm !== undefined && (
                    <Text style={[styles.calloutDistance, { color: colors.success }]}>
                      {t('approxStraightLineDist', { km: driver.distanceKm })}
                    </Text>
                  )}
                  <Text style={[styles.calloutRate, { color: colors.textPrimary }]}>
                    ₹{driverDaily}{t('perDay')}
                  </Text>
                  <Text style={[styles.calloutAction, { color: colors.primary }]}>
                    {t('mapTapViewProfile')}
                  </Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* RADIUS BADGE (ONLY IN DISCOVERY MODE) */}
      {showRadiusCircle && (
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle },
            makeShadow(1, colors.shadow),
          ]}
        >
          <Users size={12} color={colors.primary} strokeWidth={2.4} />
          <Text style={[styles.badgeText, { color: colors.textPrimary }]}>
            {t('mapRadiusBadgeCount', { count: drivers.length })}
          </Text>
        </View>
      )}

      {/* ROUTE LEGEND PILLS */}
      {legendVisible && (
        <View style={styles.legendRow} pointerEvents="none">
          {hasPickupCoords && renderLegendPill('pickup', MapPin, colors.success, t('pickupPrefix'))}
          {validStops.length > 0 &&
            renderLegendPill('stops', Route, colors.warning, t('drv4_stopsCount', { count: validStops.length }))}
          {hasDestCoords && renderLegendPill('drop', Navigation, colors.danger, t('bk5_legendDrop'))}
          {!!durationLabel && renderLegendPill('duration', Clock, colors.primary, durationLabel)}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  fallbackContainer: {
    width: '100%',
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  fallbackTitle: {
    ...theme.typography.subheading,
    textAlign: 'center',
  },
  fallbackMessage: {
    ...theme.typography.small,
    textAlign: 'center',
    maxWidth: 280,
  },
  badge: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
  },
  badgeText: {
    ...theme.typography.micro,
    fontWeight: '600',
  },
  legendRow: {
    position: 'absolute',
    left: theme.spacing.sm,
    right: theme.spacing.sm,
    bottom: theme.spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  legendText: {
    ...theme.typography.micro,
    fontWeight: '600',
    flexShrink: 1,
  },
  pinBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    elevation: 3,
  },
  pinBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  calloutBox: {
    width: 200,
    padding: 8,
    borderRadius: theme.radii.sm,
  },
  calloutTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  calloutText: {
    fontSize: 11,
  },
  calloutRadiusNote: {
    fontSize: 10,
    marginTop: 4,
    fontWeight: '500',
  },
  calloutRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  calloutRatingText: {
    flexShrink: 1,
    marginTop: 0,
  },
  calloutSub: {
    fontSize: 11,
    marginTop: 2,
  },
  calloutDistance: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  calloutRate: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
    ...theme.tabularNums,
  },
  calloutAction: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
});
