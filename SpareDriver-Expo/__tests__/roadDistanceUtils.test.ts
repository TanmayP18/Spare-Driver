import {
  KOLHAPUR_CENTER,
  LOCAL_RADIUS_KM,
  clearRoadDistanceCache,
  evaluateTripOutstationRule,
  fetchRealRoadDistanceKm,
} from '../src/utils/roadDistanceUtils';

const PICKUP = { lat: 16.705, lng: 74.2433 };
const NEARBY = { lat: 16.69, lng: 74.23 };
const PUNE = { lat: 18.5204, lng: 73.8567 };

const mockFetchOnce = (impl: () => Promise<any>) => {
  (global as any).fetch = jest.fn(impl);
};

describe('fetchRealRoadDistanceKm (OSRM)', () => {
  const originalFetch = (global as any).fetch;
  beforeEach(() => clearRoadDistanceCache());
  afterAll(() => {
    (global as any).fetch = originalFetch;
  });

  it('parses an OSRM route into km and minutes', async () => {
    mockFetchOnce(async () => ({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 231456, duration: 14400 }] }) }));
    const result = await fetchRealRoadDistanceKm(PICKUP, PUNE);
    expect(result).toEqual({ distanceKm: 231.5, durationMinutes: 240, source: 'osrm' });
    const url = (global as any).fetch.mock.calls[0][0] as string;
    expect(url).toContain('router.project-osrm.org');
    expect(url).toContain('74.24330,16.70500;73.85670,18.52040');
  });

  it('caches identical routes', async () => {
    mockFetchOnce(async () => ({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 5000, duration: 600 }] }) }));
    await fetchRealRoadDistanceKm(PICKUP, NEARBY);
    await fetchRealRoadDistanceKm(PICKUP, NEARBY);
    expect((global as any).fetch).toHaveBeenCalledTimes(1);
  });

  it('returns null (no straight-line fallback) on network error, bad status or no route', async () => {
    mockFetchOnce(async () => {
      throw new Error('offline');
    });
    expect(await fetchRealRoadDistanceKm(PICKUP, PUNE)).toBeNull();

    clearRoadDistanceCache();
    mockFetchOnce(async () => ({ ok: false, json: async () => ({}) }));
    expect(await fetchRealRoadDistanceKm(PICKUP, PUNE)).toBeNull();

    clearRoadDistanceCache();
    mockFetchOnce(async () => ({ ok: true, json: async () => ({ code: 'NoRoute', routes: [] }) }));
    expect(await fetchRealRoadDistanceKm(PICKUP, PUNE)).toBeNull();
  });

  it('returns null without calling OSRM when coordinates are missing', async () => {
    mockFetchOnce(async () => ({ ok: true, json: async () => ({}) }));
    expect(await fetchRealRoadDistanceKm(null, PUNE)).toBeNull();
    expect((global as any).fetch).not.toHaveBeenCalled();
  });
});

describe('evaluateTripOutstationRule (30 km lock)', () => {
  it('uses a 30 km local radius around Kolhapur', () => {
    expect(LOCAL_RADIUS_KM).toBe(30);
    expect(KOLHAPUR_CENTER.lat).toBeCloseTo(16.705, 2);
  });

  it('locks to outstation when the road route is over 30 km', () => {
    const r = evaluateTripOutstationRule({ pickupCoords: PICKUP, destinationCoords: NEARBY, roadDistanceKm: 30.1 });
    expect(r).toEqual({ mustBeOutstation: true, reason: 'route_over_30km', effectiveKm: 30.1 });
  });

  it('unlocks when the road route is 30 km or less inside the local zone', () => {
    expect(evaluateTripOutstationRule({ pickupCoords: PICKUP, destinationCoords: NEARBY, roadDistanceKm: 30 }).mustBeOutstation).toBe(false);
    expect(evaluateTripOutstationRule({ pickupCoords: PICKUP, destinationCoords: NEARBY, roadDistanceKm: 12 }).reason).toBeNull();
  });

  it('locks when the destination is outside the local zone even before OSRM answers', () => {
    const r = evaluateTripOutstationRule({ pickupCoords: PICKUP, destinationCoords: PUNE, roadDistanceKm: null });
    expect(r.mustBeOutstation).toBe(true);
    expect(r.reason).toBe('outside_local_zone');
    expect(r.effectiveKm).toBeNull();
  });

  it('stays unlocked with no coordinates and no road distance', () => {
    expect(evaluateTripOutstationRule({}).mustBeOutstation).toBe(false);
  });
});
