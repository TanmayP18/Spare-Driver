/**
 * Real road distance via the public OSRM router, plus the 30 km outstation rule.
 *
 * Only road distance from OSRM is ever shown to users. The straight-line check in
 * `evaluateTripOutstationRule` is internal: it decides whether to lock the trip to
 * Outstation when OSRM is unavailable, and its number is never displayed.
 */

export const LOCAL_RADIUS_KM = 30;
export const KOLHAPUR_CENTER = { lat: 16.705, lng: 74.2433 } as const;

const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving/';
const OSRM_TIMEOUT_MS = 5000;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RoadDistanceResult {
  distanceKm: number;
  durationMinutes: number;
  source: 'osrm';
}

export type OutstationReason = 'route_over_30km' | 'outside_local_zone' | null;

export interface OutstationRuleResult {
  mustBeOutstation: boolean;
  reason: OutstationReason;
  /** The road distance when known; otherwise null (straight-line km is never exposed). */
  effectiveKm: number | null;
}

const cache = new Map<string, RoadDistanceResult>();

const isValidCoord = (c: Partial<LatLng> | null | undefined): c is LatLng =>
  !!c &&
  typeof c.lat === 'number' &&
  typeof c.lng === 'number' &&
  Number.isFinite(c.lat) &&
  Number.isFinite(c.lng) &&
  Math.abs(c.lat) <= 90 &&
  Math.abs(c.lng) <= 180;

const coordKey = (c: LatLng) => `${c.lng.toFixed(5)},${c.lat.toFixed(5)}`;

/** Exposed for tests. */
export function clearRoadDistanceCache(): void {
  cache.clear();
}

export function buildOsrmRouteUrl(points: LatLng[]): string {
  return `${OSRM_BASE_URL}${points.map(coordKey).join(';')}?overview=false`;
}

/**
 * Returns the driving distance through every waypoint, or null when OSRM fails,
 * times out or returns no route. Never falls back to a straight-line estimate.
 */
export async function fetchRealRoadDistanceKm(
  origin: LatLng | null | undefined,
  destination: LatLng | null | undefined,
  waypoints: (LatLng | null | undefined)[] = []
): Promise<RoadDistanceResult | null> {
  if (!isValidCoord(origin) || !isValidCoord(destination)) return null;
  const points: LatLng[] = [origin, ...waypoints.filter(isValidCoord), destination];
  const url = buildOsrmRouteUrl(points);

  const cached = cache.get(url);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal as any });
    if (!response.ok) return null;
    const data: any = await response.json();
    const route = data?.code === 'Ok' && Array.isArray(data.routes) ? data.routes[0] : undefined;
    const meters = route?.distance;
    const seconds = route?.duration;
    if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) return null;

    const result: RoadDistanceResult = {
      distanceKm: Math.round((meters / 1000) * 10) / 10,
      durationMinutes:
        typeof seconds === 'number' && Number.isFinite(seconds) ? Math.max(0, Math.round(seconds / 60)) : 0,
      source: 'osrm',
    };
    cache.set(url, result);
    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Internal only: great-circle km used for the zone check. Never display this value. */
function straightLineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function evaluateTripOutstationRule(input: {
  pickupCoords?: LatLng | null;
  destinationCoords?: LatLng | null;
  roadDistanceKm?: number | null;
}): OutstationRuleResult {
  const road =
    typeof input.roadDistanceKm === 'number' && Number.isFinite(input.roadDistanceKm) && input.roadDistanceKm >= 0
      ? input.roadDistanceKm
      : null;

  if (road !== null && road > LOCAL_RADIUS_KM) {
    return { mustBeOutstation: true, reason: 'route_over_30km', effectiveKm: road };
  }

  const pickup = isValidCoord(input.pickupCoords) ? input.pickupCoords : null;
  const destination = isValidCoord(input.destinationCoords) ? input.destinationCoords : null;
  if (destination) {
    const pickupToDest = pickup ? straightLineKm(pickup, destination) : 0;
    const destToCenter = straightLineKm(destination, KOLHAPUR_CENTER);
    if (pickupToDest > LOCAL_RADIUS_KM || destToCenter > LOCAL_RADIUS_KM) {
      return { mustBeOutstation: true, reason: 'outside_local_zone', effectiveKm: road };
    }
  }

  return { mustBeOutstation: false, reason: null, effectiveKm: road };
}
