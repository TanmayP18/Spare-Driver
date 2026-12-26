import { DriverService } from '../src/services/driverService';
import { approximateDistanceKm, isWithinRadiusKm, isValidCoordinate } from '../src/utils/locationUtils';
import { DriverSummary, TripLocation } from '../src/types';

// Mock @react-native-firebase/firestore
const mockGetFirestore = jest.fn();
const mockCollection = jest.fn();
const mockGetDocs = jest.fn();
const mockDoc = jest.fn();
const mockGetDoc = jest.fn();
const mockUpdateDoc = jest.fn();
const mockQuery = jest.fn();
const mockWhere = jest.fn();

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => mockGetFirestore(),
  collection: (...args: any[]) => mockCollection(...args),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  doc: (...args: any[]) => mockDoc(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
  updateDoc: (...args: any[]) => mockUpdateDoc(...args),
  query: (...args: any[]) => mockQuery(...args),
  where: (...args: any[]) => mockWhere(...args),
}));

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => ({ currentUser: null }),
}));

describe('Phase 2: 10 km Driver Discovery & Location Filtering', () => {
  // Test reference coordinates (Pune region)
  const puneStation: TripLocation = {
    area: 'Pune Station',
    address: 'Station Rd, Pune, Maharashtra',
    lat: 18.5284,
    lng: 73.8739,
    source: 'places',
  };

  const shivajiNagarDriver: DriverSummary = {
    id: 'drv-shivaji',
    name: 'Ramesh Pawar',
    initials: 'RP',
    verificationStatus: 'verified',
    avgRating: 4.8,
    reviewCount: 34,
    experienceYears: 6,
    indicativeRate: 100,
    dailyRateLocal: 800,
    dailyRateOutstation: 1000,
    isRecommended: false,
    about: 'Experienced city driver',
    serviceArea: 'Shivaji Nagar, Pune',
    baseLocation: {
      area: 'Shivaji Nagar',
      address: 'JM Road, Shivaji Nagar, Pune',
      lat: 18.5314, // ~3.1 km from Pune Station
      lng: 73.8446,
      source: 'places',
    },
  };

  const kothrudDriver: DriverSummary = {
    id: 'drv-kothrud',
    name: 'Santosh Kulkarni',
    initials: 'SK',
    verificationStatus: 'verified',
    avgRating: 4.9,
    reviewCount: 52,
    experienceYears: 8,
    indicativeRate: 100,
    dailyRateLocal: 850,
    dailyRateOutstation: 1100,
    isRecommended: true,
    about: 'Safe driver',
    serviceArea: 'Kothrud, Pune',
    baseLocation: {
      area: 'Kothrud',
      address: 'Mayur Colony, Kothrud, Pune',
      lat: 18.5074, // ~7.2 km from Pune Station
      lng: 73.8077,
      source: 'places',
    },
  };

  const lonavalaDriver: DriverSummary = {
    id: 'drv-lonavala',
    name: 'Ganesh More',
    initials: 'GM',
    verificationStatus: 'verified',
    avgRating: 4.7,
    reviewCount: 20,
    experienceYears: 5,
    indicativeRate: 100,
    dailyRateLocal: 900,
    dailyRateOutstation: 1200,
    isRecommended: false,
    about: 'Highway expert',
    serviceArea: 'Lonavala',
    baseLocation: {
      area: 'Lonavala',
      address: 'Lonavala Market',
      lat: 18.7546, // ~55 km from Pune Station (far beyond 10 km)
      lng: 73.4062,
      source: 'places',
    },
  };

  const noCoordsDriver: DriverSummary = {
    id: 'drv-no-coords',
    name: 'Anil Jadhav',
    initials: 'AJ',
    verificationStatus: 'verified',
    avgRating: 4.5,
    reviewCount: 15,
    experienceYears: 4,
    indicativeRate: 100,
    dailyRateLocal: 800,
    isRecommended: false,
    about: 'Manual area only',
    serviceArea: 'Swargate, Pune',
    // Missing baseLocation coordinates
  };

  const suspendedDriver: DriverSummary = {
    id: 'drv-suspended',
    name: 'Suspended Driver',
    initials: 'SD',
    verificationStatus: 'suspended',
    avgRating: 3.0,
    reviewCount: 5,
    experienceYears: 2,
    indicativeRate: 100,
    dailyRateLocal: 800,
    isRecommended: false,
    about: 'Suspended',
    serviceArea: 'Shivaji Nagar, Pune',
    baseLocation: {
      area: 'Shivaji Nagar',
      address: 'JM Road',
      lat: 18.5314,
      lng: 73.8446,
      source: 'places',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const setupFirestoreMock = (driversList: any[], blocksList: any[] = []) => {
    mockGetFirestore.mockReturnValue({});
    mockCollection.mockImplementation((_db: any, colName: string) => ({ colName }));
    mockQuery.mockImplementation((ref: any) => ref);
    mockWhere.mockImplementation(() => ({}));

    mockGetDocs.mockImplementation((ref: any) => {
      if (ref.colName === 'users') {
        return Promise.resolve({
          docs: driversList.map((d) => ({
            id: d.id,
            data: () => ({ ...d }),
          })),
        });
      }
      if (ref.colName === 'blocks') {
        return Promise.resolve({
          docs: blocksList.map((b) => ({
            id: b.id,
            data: () => ({ ...b }),
          })),
        });
      }
      return Promise.resolve({ docs: [] });
    });
  };

  describe('Boundary and Haversine Distance Calculations', () => {
    test('calculates accurate straight-line distances between coordinates', () => {
      const distShivaji = approximateDistanceKm(puneStation, shivajiNagarDriver.baseLocation);
      expect(distShivaji).toBeDefined();
      expect(distShivaji!).toBeGreaterThan(2.5);
      expect(distShivaji!).toBeLessThan(4.0);

      const distKothrud = approximateDistanceKm(puneStation, kothrudDriver.baseLocation);
      expect(distKothrud).toBeDefined();
      expect(distKothrud!).toBeGreaterThan(6.0);
      expect(distKothrud!).toBeLessThan(8.5);

      const distLonavala = approximateDistanceKm(puneStation, lonavalaDriver.baseLocation);
      expect(distLonavala).toBeDefined();
      expect(distLonavala!).toBeGreaterThan(50);
    });

    test('isWithinRadiusKm respects exact 10.0 km radius threshold', () => {
      expect(isWithinRadiusKm(puneStation, shivajiNagarDriver.baseLocation, 10)).toBe(true);
      expect(isWithinRadiusKm(puneStation, kothrudDriver.baseLocation, 10)).toBe(true);
      expect(isWithinRadiusKm(puneStation, lonavalaDriver.baseLocation, 10)).toBe(false);
    });

    test('handles missing, zero, or invalid coordinates safely', () => {
      expect(isWithinRadiusKm(puneStation, noCoordsDriver.baseLocation, 10)).toBe(false);
      expect(isWithinRadiusKm(undefined, shivajiNagarDriver.baseLocation, 10)).toBe(false);
      expect(isWithinRadiusKm(puneStation, undefined, 10)).toBe(false);

      const invalidCoord: TripLocation = { area: 'Bad', address: 'Bad', lat: 999, lng: 999, source: 'manual' };
      expect(isWithinRadiusKm(puneStation, invalidCoord, 10)).toBe(false);

      const zeroCoord: TripLocation = { area: 'Zero', address: 'Zero', lat: 0, lng: 0, source: 'manual' };
      expect(isWithinRadiusKm(puneStation, zeroCoord, 10)).toBe(false);
    });
  });

  describe('DriverService.getAvailableDrivers with 10 km Radius Proximity', () => {
    test('retrieves only available drivers within 10 km and annotates distanceKm', async () => {
      setupFirestoreMock([shivajiNagarDriver, kothrudDriver, lonavalaDriver, noCoordsDriver], []);

      const results = await DriverService.getAvailableDrivers(
        '24 Oct 2026',
        '10:00 AM',
        8,
        undefined,
        puneStation,
        10
      );

      // Shivaji Nagar (~3.1 km) and Kothrud (~7.2 km) are within 10 km
      // Lonavala (~55 km) and noCoordsDriver are excluded
      expect(results).toHaveLength(2);

      // Verify sorted closest first
      expect(results[0].id).toBe('drv-shivaji');
      expect(results[0].distanceKm).toBeDefined();
      expect(results[0].distanceKm!).toBeLessThan(results[1].distanceKm!);

      expect(results[1].id).toBe('drv-kothrud');
      expect(results[1].distanceKm).toBeDefined();
      expect(results[1].distanceKm!).toBeLessThanOrEqual(10);
    });

    test('excludes drivers with conflicting schedule blocks even if within 10 km', async () => {
      // Shivaji Nagar driver has a booked block during the requested time
      const conflictingBlocks = [
        {
          id: 'block-1',
          driverId: 'drv-shivaji',
          type: 'BOOKED',
          date: '24 Oct 2026',
          startTime: '09:00 AM',
          endTime: '05:00 PM',
        },
      ];

      setupFirestoreMock([shivajiNagarDriver, kothrudDriver], conflictingBlocks);

      const results = await DriverService.getAvailableDrivers(
        '24 Oct 2026',
        '10:00 AM',
        8,
        undefined,
        puneStation,
        10
      );

      // Only Kothrud driver is available
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('drv-kothrud');
    });

    test('excludes suspended drivers from proximity results', async () => {
      setupFirestoreMock([suspendedDriver, shivajiNagarDriver], []);

      const results = await DriverService.getAvailableDrivers(
        '24 Oct 2026',
        '10:00 AM',
        8,
        undefined,
        puneStation,
        10
      );

      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('drv-shivaji');
    });

    test('returns all schedule-available drivers when customer coordinates are omitted', async () => {
      setupFirestoreMock([shivajiNagarDriver, kothrudDriver, lonavalaDriver, noCoordsDriver], []);

      // Search with text-only location (no lat/lng)
      const textOnlyPickup: TripLocation = {
        area: 'Pune City',
        address: 'Pune City Center',
        source: 'manual',
      };

      const results = await DriverService.getAvailableDrivers(
        '24 Oct 2026',
        '10:00 AM',
        8,
        undefined,
        textOnlyPickup,
        10
      );

      // Without coordinates, all non-suspended, schedule-available drivers are returned
      expect(results).toHaveLength(4);
      expect(results.map((d) => d.id)).toContain('drv-lonavala');
      expect(results.map((d) => d.id)).toContain('drv-no-coords');
    });

    test('returns empty array when no drivers are within 10 km radius', async () => {
      setupFirestoreMock([lonavalaDriver], []);

      const results = await DriverService.getAvailableDrivers(
        '24 Oct 2026',
        '10:00 AM',
        8,
        undefined,
        puneStation,
        10
      );

      expect(results).toHaveLength(0);
    });
  });

  describe('3. Kolhapur Target Market: Real Coordinates & 10 km Discovery Verification', () => {
    // Verified Kolhapur coordinates
    const mahalaxmiTemple: TripLocation = {
      area: 'Mahalaxmi Temple, Kolhapur',
      address: 'Bhavani Mandap, Kolhapur, Maharashtra 416012',
      lat: 16.6944,
      lng: 74.2222,
      source: 'places',
    };

    const rajarampuriDriver: DriverSummary = {
      id: 'drv-rajarampuri',
      name: 'Sunil Patil',
      initials: 'SP',
      verificationStatus: 'verified',
      avgRating: 4.9,
      reviewCount: 42,
      experienceYears: 7,
      indicativeRate: 100,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
      isRecommended: true,
      about: 'Experienced Kolhapur city driver',
      serviceArea: 'Rajarampuri, Kolhapur',
      baseLocation: {
        area: 'Rajarampuri',
        address: 'Rajarampuri Main Road, Kolhapur',
        lat: 16.6970, // ~2.7 km from Mahalaxmi Temple
        lng: 74.2480,
        source: 'places',
      },
    };

    const tarabaiParkDriver: DriverSummary = {
      id: 'drv-tarabaipark',
      name: 'Anand Shinde',
      initials: 'AS',
      verificationStatus: 'verified',
      avgRating: 4.7,
      reviewCount: 19,
      experienceYears: 5,
      indicativeRate: 100,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
      isRecommended: false,
      about: 'Kolhapur local and outstation driver',
      serviceArea: 'Tarabai Park, Kolhapur',
      baseLocation: {
        area: 'Tarabai Park',
        address: 'Circuit House Road, Tarabai Park, Kolhapur',
        lat: 16.7150, // ~2.4 km from Mahalaxmi Temple
        lng: 74.2300,
        source: 'places',
      },
    };

    const kagalDriver: DriverSummary = {
      id: 'drv-kagal',
      name: 'Vikas Jadhav',
      initials: 'VJ',
      verificationStatus: 'verified',
      avgRating: 4.6,
      reviewCount: 12,
      experienceYears: 4,
      indicativeRate: 100,
      dailyRateLocal: 800,
      dailyRateOutstation: 1000,
      isRecommended: false,
      about: 'Kagal MIDC industrial driver',
      serviceArea: 'Kagal',
      baseLocation: {
        area: 'Kagal',
        address: 'Five Star MIDC, Kagal, Maharashtra',
        lat: 16.5772, // ~16.5 km from Mahalaxmi Temple (outside 10 km)
        lng: 74.3164,
        source: 'places',
      },
    };

    test('accurately calculates Kolhapur straight-line distances with Haversine formula', () => {
      const distRajarampuri = approximateDistanceKm(mahalaxmiTemple, rajarampuriDriver.baseLocation);
      const distTarabai = approximateDistanceKm(mahalaxmiTemple, tarabaiParkDriver.baseLocation);
      const distKagal = approximateDistanceKm(mahalaxmiTemple, kagalDriver.baseLocation);

      expect(distRajarampuri).toBeDefined();
      expect(distRajarampuri).toBeGreaterThan(2.0);
      expect(distRajarampuri).toBeLessThan(3.5);

      expect(distTarabai).toBeDefined();
      expect(distTarabai).toBeGreaterThan(1.8);
      expect(distTarabai).toBeLessThan(3.2);

      expect(distKagal).toBeDefined();
      expect(distKagal).toBeGreaterThan(15.0);
      expect(distKagal).toBeLessThan(20.0);

      // Within 10 km checks
      expect(isWithinRadiusKm(mahalaxmiTemple, rajarampuriDriver.baseLocation, 10)).toBe(true);
      expect(isWithinRadiusKm(mahalaxmiTemple, tarabaiParkDriver.baseLocation, 10)).toBe(true);
      expect(isWithinRadiusKm(mahalaxmiTemple, kagalDriver.baseLocation, 10)).toBe(false);
    });

    test('discovers only drivers operating within 10 km of Kolhapur pickup', async () => {
      setupFirestoreMock([rajarampuriDriver, tarabaiParkDriver, kagalDriver], []);

      const results = await DriverService.getAvailableDrivers(
        '25 Oct 2026',
        '09:00 AM',
        8,
        undefined,
        mahalaxmiTemple,
        10
      );

      // Only Rajarampuri and Tarabai Park drivers are within 10 km; Kagal is excluded
      expect(results).toHaveLength(2);
      const ids = results.map((d) => d.id);
      expect(ids).toContain('drv-rajarampuri');
      expect(ids).toContain('drv-tarabaipark');
      expect(ids).not.toContain('drv-kagal');
    });

    test('returns empty array when pickup is far outside driver operating bases in Kolhapur', async () => {
      setupFirestoreMock([rajarampuriDriver, tarabaiParkDriver], []);

      // Pickup in Kagal (~16+ km away from city-center drivers)
      const kagalPickup: TripLocation = {
        area: 'Kagal Bus Stand',
        address: 'Kagal, Maharashtra',
        lat: 16.5772,
        lng: 74.3164,
        source: 'places',
      };

      const results = await DriverService.getAvailableDrivers(
        '25 Oct 2026',
        '09:00 AM',
        8,
        undefined,
        kagalPickup,
        10
      );

      expect(results).toHaveLength(0);
    });
  });
});
