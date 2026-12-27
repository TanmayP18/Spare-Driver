import { Booking, PrivateTripDetails, TripLocation } from '../types';
import { BookingRuleError } from './bookingStateMachine';
import { encodeUrlText, toText } from './formatters';

/**
 * Pure trip-location helpers (Phase 2, SRS M14). Nothing here calls a network service.
 *
 * Privacy (SRS section 15): before acceptance the driver sees only the area/locality; the exact
 * address and map location are shared after acceptance. With FEATURES.privateTripDetails on, the
 * exact data is stored in bookings/{id}/private/trip; the booking itself carries only the area.
 */

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' && typeof lng === 'number' &&
    isFinite(lat) && isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/** Manual entry fallback: an area/locality (required) and an optional exact address or landmark. */
export function manualLocation(area: string, exactAddress?: string): TripLocation {
  const cleanArea = toText(area);
  const cleanAddress = toText(exactAddress);
  return { area: cleanArea, address: cleanAddress || cleanArea, source: 'manual' };
}

/** Trims text, drops invalid coordinates, and requires an area and an address. */
export function normalizeTripLocation(loc: TripLocation): TripLocation {
  const area = (loc.area || '').trim();
  const address = (loc.address || '').trim() || area;
  if (!area) {
    throw new BookingRuleError('invalid_location', 'Enter the area or locality for this location.');
  }
  const out: TripLocation = { address, area, source: loc.source };
  if (isValidCoordinate(loc.lat, loc.lng)) {
    out.lat = loc.lat;
    out.lng = loc.lng;
  }
  if (loc.placeId) out.placeId = loc.placeId;
  return out;
}

export const MAX_INTERMEDIATE_STOPS = 5;

/**
 * Normalizes up to MAX_INTERMEDIATE_STOPS intermediate stops cleanly.
 */
export function normalizeStops(stops?: TripLocation[]): TripLocation[] {
  if (!stops || stops.length === 0) return [];
  if (stops.length > MAX_INTERMEDIATE_STOPS) {
    throw new BookingRuleError('too_many_stops', `A maximum of ${MAX_INTERMEDIATE_STOPS} intermediate stops are allowed.`);
  }
  return stops.map((s) => normalizeTripLocation(s));
}

/**
 * Straight-line (great-circle) distance between two coordinates, in km. This is NOT a road
 * distance or travel time and must only be shown as an approximation.
 */
export function approximateDistanceKm(a?: TripLocation, b?: TripLocation): number | undefined {
  if (!a || !b || !isValidCoordinate(a.lat, a.lng) || !isValidCoordinate(b.lat, b.lng)) return undefined;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad((b.lat as number) - (a.lat as number));
  const dLng = toRad((b.lng as number) - (a.lng as number));
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat as number)) * Math.cos(toRad(b.lat as number)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Straight-line (Haversine) sum across all ordered route waypoints that carry valid coordinates:
 * Pickup -> Stop 1 -> ... -> Destination.
 * Returns null when fewer than 2 points have valid coordinates.
 * NOTE: Strictly an approximate straight-line calculation — NOT road distance or travel time.
 */
export function calculateMultiStopDistanceKm(
  pickup?: TripLocation,
  stops?: TripLocation[],
  destination?: TripLocation
): number | null {
  const ordered = [pickup, ...(stops || []), destination].filter(
    (pt): pt is TripLocation => !!pt && isValidCoordinate(pt.lat, pt.lng)
  );
  if (ordered.length < 2) return null;

  let total = 0;
  for (let i = 0; i < ordered.length - 1; i++) {
    const leg = approximateDistanceKm(ordered[i], ordered[i + 1]);
    if (leg !== undefined) total += leg;
  }
  return total;
}

/** Rounded for display: one decimal under 10 km, whole km above. */
export function roundDistanceKm(km: number): number {
  if (!Number.isFinite(km)) return 0;
  return km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
}

/**
 * Checks whether a driver's base location is within the specified straight-line radius of the pickup location.
 * Returns false if either coordinate is missing or invalid.
 */
export function isWithinRadiusKm(
  pickup?: TripLocation,
  driverBase?: TripLocation,
  maxRadiusKm = 10
): boolean {
  const dist = approximateDistanceKm(pickup, driverBase);
  if (dist === undefined) return false;
  return dist <= maxRadiusKm;
}

/**
 * Booking-document location fields for a new request.
 * - private details enabled: the booking holds only areas (and masked stopAreas + stopsCount);
 *   exact addresses/coordinates go to private/trip.
 * - disabled (legacy fallback): the booking holds addresses as entered without private subcollection.
 */
export function bookingLocationFields(
  trip: { pickup: TripLocation; stops?: TripLocation[]; destination?: TripLocation },
  privateDetailsEnabled: boolean
): Pick<Booking, 'pickupLocation' | 'pickupArea' | 'destination' | 'destinationArea' | 'stopAreas' | 'stopsCount' | 'stops' | 'hasPrivateTripDetails'> {
  const pickup = normalizeTripLocation(trip.pickup);
  const destination = trip.destination ? normalizeTripLocation(trip.destination) : undefined;
  const normalizedStops = normalizeStops(trip.stops);
  const stopMeta =
    normalizedStops.length > 0
      ? {
          stopAreas: normalizedStops.map((s) => s.area),
          stopsCount: normalizedStops.length,
        }
      : {};

  if (privateDetailsEnabled) {
    return {
      pickupLocation: pickup.area,
      pickupArea: pickup.area,
      destination: destination?.area,
      destinationArea: destination?.area,
      ...stopMeta,
      hasPrivateTripDetails: true,
    };
  }
  return {
    pickupLocation: pickup.address,
    pickupArea: pickup.area,
    destination: destination?.address,
    destinationArea: destination?.area,
    ...stopMeta,
    ...(normalizedStops.length > 0 ? { stops: normalizedStops } : {}),
  };
}

export function privateTripDocument(
  trip: { pickup?: TripLocation; stops?: TripLocation[]; destination?: TripLocation },
  nowIso: string
): PrivateTripDetails {
  const out: PrivateTripDetails = { updatedAt: nowIso };
  if (trip.pickup) out.pickup = normalizeTripLocation(trip.pickup);
  const normalizedStops = normalizeStops(trip.stops);
  if (normalizedStops.length > 0) out.stops = normalizedStops;
  if (trip.destination) out.destination = normalizeTripLocation(trip.destination);
  return out;
}

/**
 * The customer always sees their exact locations; the driver only once the booking is
 * confirmed/accepted (`accepted`, `in_progress`, `completed`). Exact pickup stays hidden
 * during `requested`, `negotiating`, and `awaiting_confirmation_payment`.
 */
export function canViewExactTripLocation(
  booking: Pick<Booking, 'status'>,
  viewer: 'customer' | 'driver' | 'admin'
): boolean {
  if (viewer !== 'driver') return true;
  return booking.status === 'accepted' || booking.status === 'in_progress' || booking.status === 'completed';
}

/**
 * Area/locality from Google address components (Places API (New) `addressComponents`), most
 * specific first. Returns '' when none of the expected component types is present.
 */
export function areaFromAddressComponents(
  components: Array<{ longText?: string; types?: string[] }> | undefined
): string {
  if (!components) return '';
  const order = ['sublocality_level_1', 'sublocality', 'neighborhood', 'locality', 'administrative_area_level_3', 'administrative_area_level_2'];
  for (const type of order) {
    const match = components.find((c) => c.types?.includes(type) && c.longText);
    if (match) return (match.longText as string).trim();
  }
  return '';
}

/**
 * Formats a TripLocation or address fallback into a Google Maps waypoint string (`lat,lng` or text address).
 */
export function formatMapWaypoint(target: Pick<TripLocation, 'address' | 'area' | 'lat' | 'lng'> | string): string {
  if (typeof target === 'string') return target.trim();
  if (isValidCoordinate(target.lat, target.lng)) {
    return `${target.lat},${target.lng}`;
  }
  return (target.address || target.area || '').trim();
}

/**
 * Keyless Google Maps URL for opening a location in the Maps app or browser.
 * Uses coordinates when present, otherwise the address text.
 */
export function mapsUrlFor(loc: Pick<TripLocation, 'address' | 'lat' | 'lng' | 'placeId'>): string {
  const q = isValidCoordinate(loc.lat, loc.lng) ? `${loc.lat},${loc.lng}` : loc.address;
  let url = `https://www.google.com/maps/search/?api=1&query=${encodeUrlText(q)}`;
  if (loc.placeId) url += `&query_place_id=${encodeUrlText(loc.placeId)}`;
  return url;
}

/**
 * Keyless Google Maps driving directions URL from driver's live GPS (`origin` omitted) to Pickup.
 */
export function buildPickupNavigationUrl(pickup: TripLocation | string): string {
  const dest = formatMapWaypoint(pickup);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeUrlText(dest)}&travelmode=driving`;
}

/**
 * Keyless Google Maps single-leg driving directions URL from driver's live GPS to any stop or destination.
 */
export function buildSingleStopNavigationUrl(target: TripLocation | string): string {
  const dest = formatMapWaypoint(target);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeUrlText(dest)}&travelmode=driving`;
}

/**
 * Keyless Google Maps multi-waypoint driving route URL (`Pickup -> Stop 1 -> ... -> Destination`).
 * - When `useCurrentLocationAsOrigin` is true (e.g. `in_progress`), omits `origin` so Google Maps
 *   navigates from the driver's live GPS through ordered `waypoints` to `destination`.
 * - When false (e.g. full route preview while `accepted`), sets `origin` to Pickup.
 * - Handles 0 stops (omits `waypoints`) and 1-5 stops cleanly (`|`-separated waypoints).
 */
export function buildMultiStopRouteUrl(
  pickup: TripLocation | string,
  stops: Array<TripLocation | string> = [],
  destination?: TripLocation | string,
  useCurrentLocationAsOrigin = true
): string {
  const formattedWaypoints = (stops || [])
    .map((s) => formatMapWaypoint(s))
    .filter((s) => s.length > 0)
    .slice(0, MAX_INTERMEDIATE_STOPS);

  const formattedPickup = formatMapWaypoint(pickup);
  const formattedDest = destination ? formatMapWaypoint(destination) : '';
  const finalDest = formattedDest || formattedWaypoints.pop() || formattedPickup;

  const params: string[] = ['api=1'];
  if (!useCurrentLocationAsOrigin && formattedPickup) {
    params.push(`origin=${encodeUrlText(formattedPickup)}`);
  }
  params.push(`destination=${encodeUrlText(finalDest)}`);
  if (formattedWaypoints.length > 0) {
    params.push(`waypoints=${encodeUrlText(formattedWaypoints.join('|'))}`);
  }
  params.push('travelmode=driving');

  return `https://www.google.com/maps/dir/?${params.join('&')}`;
}
