import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, ViewStyle, Platform } from 'react-native';
import MapView, { Marker, Circle, Callout, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { theme } from '../theme';
import { TripLocation, DriverSummary } from '../types';
import { isValidCoordinate } from '../utils/locationUtils';
import { useAppTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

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
}

const DEFAULT_LATITUDE_DELTA = 0.22; // ~24 km view height, fits 10 km radius well
const DEFAULT_LONGITUDE_DELTA = 0.22;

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
}) => {
  const mapRef = useRef<MapView>(null);
  const { colors, isDark } = useAppTheme();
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
          { height, backgroundColor: isDark ? colors.surface : '#F1F5F9', borderColor: colors.border },
          style,
        ]}
      >
        <Text style={styles.fallbackIcon}>🗺️</Text>
        <Text style={[styles.fallbackTitle, { color: colors.textPrimary }]}>
          {t('mapViewUnavailable') || 'Interactive Map'}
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

  return (
    <View style={[styles.wrapper, { height, borderColor: colors.border }, style]}>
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
            strokeColor={isDark ? '#60A5FA' : colors.primary}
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
            fillColor={isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(37, 99, 235, 0.12)'}
            strokeColor={isDark ? '#60A5FA' : '#2563EB'}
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
            <View collapsable={false} style={[styles.pinBadge, { backgroundColor: '#10B981' }]}>
              <Text style={styles.pinBadgeText}>{t('pickupPinShort')}</Text>
            </View>
            <Callout>
              <View style={styles.calloutBox}>
                <Text style={styles.calloutTitle}>📍 {t('pickupLocation')}</Text>
                <Text style={styles.calloutText}>{pickupLocation!.area || pickupLocation!.address}</Text>
                {showRadiusCircle && (
                  <Text style={styles.calloutRadiusNote}>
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
            <View collapsable={false} style={[styles.pinBadge, { backgroundColor: '#F59E0B' }]}>
              <Text style={styles.pinBadgeText}>{index + 1}</Text>
            </View>
            <Callout>
              <View style={styles.calloutBox}>
                <Text style={styles.calloutTitle}>{t('stopPinTitle', { index: index + 1 })}</Text>
                <Text style={styles.calloutText}>{loc.address || loc.area}</Text>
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
            <View collapsable={false} style={[styles.pinBadge, { backgroundColor: '#EF4444' }]}>
              <Text style={styles.pinBadgeText}>{t('destinationPinShort')}</Text>
            </View>
            <Callout>
              <View style={styles.calloutBox}>
                <Text style={styles.calloutTitle}>🏁 {t('destinationLocation')}</Text>
                <Text style={styles.calloutText}>{destinationLocation!.area || destinationLocation!.address}</Text>
              </View>
            </Callout>
          </Marker>
        )}

        {/* ELIGIBLE NEARBY DRIVER PINS */}
        {drivers.map((driver) => {
          const base = driver.baseLocation;
          if (!base || !isValidCoordinate(base.lat, base.lng)) return null;

          const isSelected = selectedDriverId === driver.id;

          return (
            <Marker
              key={driver.id}
              coordinate={{ latitude: base.lat as number, longitude: base.lng as number }}
              title={driver.name}
              description={`★ ${driver.avgRating} • ₹${driver.dailyRateLocal || 800}${t('perDay')} • ~${driver.distanceKm || 0} km`}
              pinColor={isSelected ? 'yellow' : 'blue'}
              onPress={() => onSelectDriver && onSelectDriver(driver)}
            >
              <Callout onPress={() => onSelectDriver && onSelectDriver(driver)}>
                <View style={styles.calloutBox}>
                  <Text style={styles.calloutTitle}>{driver.name}</Text>
                  <Text style={styles.calloutSub}>
                    ★ {driver.avgRating} ({t('reviewsCountLabel', { count: driver.reviewCount })}) • {t('yrsExpShort', { years: driver.experienceYears })}
                  </Text>
                  {driver.distanceKm !== undefined && (
                    <Text style={styles.calloutDistance}>
                      {t('approxStraightLineDist', { km: driver.distanceKm })}
                    </Text>
                  )}
                  <Text style={styles.calloutRate}>
                    ₹{driver.dailyRateLocal || 800}{t('perDay')}
                  </Text>
                  <Text style={styles.calloutAction}>{t('mapTapViewProfile')}</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {/* RADIUS BADGE (ONLY IN DISCOVERY MODE) */}
      {showRadiusCircle && (
        <View style={[styles.badge, { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)' }]}>
          <Text style={[styles.badgeText, { color: colors.textPrimary }]}>
            {t('mapRadiusBadgeCount', { count: drivers.length })}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderRadius: theme.radii.standard,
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
    borderRadius: theme.radii.standard,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  fallbackIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  fallbackTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  fallbackMessage: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  pinBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 3,
  },
  pinBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  calloutBox: {
    width: 200,
    padding: 6,
  },
  calloutTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  calloutText: {
    fontSize: 11,
    color: '#475569',
  },
  calloutRadiusNote: {
    fontSize: 10,
    color: '#2563EB',
    marginTop: 4,
    fontWeight: '500',
  },
  calloutSub: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  calloutDistance: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '600',
    marginTop: 3,
  },
  calloutRate: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1E293B',
    marginTop: 2,
  },
  calloutAction: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '600',
    marginTop: 4,
  },
});
