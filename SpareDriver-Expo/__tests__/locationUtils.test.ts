import {
  approximateDistanceKm,
  bookingLocationFields,
  canViewExactTripLocation,
  isValidCoordinate,
  isWithinRadiusKm,
  manualLocation,
  mapsUrlFor,
  normalizeTripLocation,
  roundDistanceKm,
} from '../src/utils/locationUtils';
import { TripLocation } from '../src/types';

describe('Location & Maps Utilities', () => {
  describe('isValidCoordinate', () => {
    test('validates latitude and longitude ranges', () => {
      expect(isValidCoordinate(18.5204, 73.8567)).toBe(true);
      expect(isValidCoordinate(0, 0)).toBe(false); // (0,0) considered placeholder
      expect(isValidCoordinate(95, 73)).toBe(false);
      expect(isValidCoordinate(18, 190)).toBe(false);
      expect(isValidCoordinate(undefined, 73)).toBe(false);
      expect(isValidCoordinate('18.52', '73.85')).toBe(false);
    });
  });

  describe('manualLocation & normalizeTripLocation', () => {
    test('constructs manual location object correctly', () => {
      const loc = manualLocation('Kothrud', 'Flat 4, Mayur Colony, Kothrud');
      expect(loc.area).toBe('Kothrud');
      expect(loc.address).toBe('Flat 4, Mayur Colony, Kothrud');
      expect(loc.source).toBe('manual');
    });

    test('falls back address to area if exact address omitted', () => {
      const loc = manualLocation('Shivaji Nagar');
      expect(loc.address).toBe('Shivaji Nagar');
      expect(loc.area).toBe('Shivaji Nagar');
    });

    test('normalizes trip location dropping invalid coordinates', () => {
      const input: TripLocation = {
        area: 'Baner',
        address: 'Baner Road',
        source: 'manual',
        lat: 999,
        lng: 73.8,
      };
      const normalized = normalizeTripLocation(input);
      expect(normalized.lat).toBeUndefined();
      expect(normalized.area).toBe('Baner');
    });
  });

  describe('approximateDistanceKm & roundDistanceKm', () => {
    test('computes great circle distance between Pune and Mumbai', () => {
      const pune: TripLocation = { area: 'Pune', address: 'Pune Station', lat: 18.5204, lng: 73.8567, source: 'places' };
      const mumbai: TripLocation = { area: 'Mumbai', address: 'CST Mumbai', lat: 18.9401, lng: 72.8347, source: 'places' };
      const km = approximateDistanceKm(pune, mumbai);
      expect(km).toBeDefined();
      expect(km).toBeGreaterThan(100);
      expect(km).toBeLessThan(140);
    });

    test('returns undefined when coordinates are missing', () => {
      const a = manualLocation('Kothrud');
      const b = manualLocation('Baner');
      expect(approximateDistanceKm(a, b)).toBeUndefined();
    });

    test('rounds distance according to display guidelines', () => {
      expect(roundDistanceKm(4.25)).toBe(4.3);
      expect(roundDistanceKm(12.7)).toBe(13);
    });

    test('isWithinRadiusKm correctly evaluates 10 km straight-line radius', () => {
      // Pune Station to Shivaji Nagar: ~3 km
      const puneStation: TripLocation = { area: 'Pune Station', address: 'Station Rd', lat: 18.5284, lng: 73.8739, source: 'places' };
      const shivajiNagar: TripLocation = { area: 'Shivaji Nagar', address: 'JM Rd', lat: 18.5314, lng: 73.8446, source: 'places' };
      expect(isWithinRadiusKm(puneStation, shivajiNagar, 10)).toBe(true);

      // Pune to Mumbai: ~120 km (well beyond 10 km)
      const cstMumbai: TripLocation = { area: 'Mumbai', address: 'CST Mumbai', lat: 18.9401, lng: 72.8347, source: 'places' };
      expect(isWithinRadiusKm(puneStation, cstMumbai, 10)).toBe(false);

      // Missing or invalid coordinates return false
      const manual: TripLocation = { area: 'Unknown', address: 'Unknown', source: 'manual' };
      expect(isWithinRadiusKm(puneStation, manual, 10)).toBe(false);
      expect(isWithinRadiusKm(undefined, shivajiNagar, 10)).toBe(false);
    });
  });

  describe('mapsUrlFor', () => {
    test('generates valid Google Maps search URL with coordinates when available', () => {
      const loc: TripLocation = { area: 'Pune', address: 'FC Road', lat: 18.5204, lng: 73.8567, source: 'places' };
      const url = mapsUrlFor(loc);
      expect(url).toContain('https://www.google.com/maps/search/?api=1&query=18.5204%2C73.8567');
    });

    test('generates valid Google Maps search URL with address when coordinates missing', () => {
      const loc = manualLocation('Hinjawadi Phase 1');
      const url = mapsUrlFor(loc);
      expect(url).toContain('https://www.google.com/maps/search/?api=1&query=Hinjawadi%20Phase%201');
    });
  });

  describe('canViewExactTripLocation', () => {
    test('customer and admin can always view exact trip location', () => {
      expect(canViewExactTripLocation({ status: 'requested' }, 'customer')).toBe(true);
      expect(canViewExactTripLocation({ status: 'requested' }, 'admin')).toBe(true);
    });

    test('driver can only view exact trip location once accepted or in progress', () => {
      expect(canViewExactTripLocation({ status: 'requested' }, 'driver')).toBe(false);
      expect(canViewExactTripLocation({ status: 'negotiating' }, 'driver')).toBe(false);
      expect(canViewExactTripLocation({ status: 'accepted' }, 'driver')).toBe(true);
      expect(canViewExactTripLocation({ status: 'in_progress' }, 'driver')).toBe(true);
      expect(canViewExactTripLocation({ status: 'completed' }, 'driver')).toBe(true);
    });
  });

  describe('bookingLocationFields', () => {
    test('populates booking location fields respecting private details flag', () => {
      const trip = {
        pickup: manualLocation('Kothrud', 'Flat 4, Kothrud'),
        destination: manualLocation('Hinjawadi', 'Wipro Circle'),
      };
      const publicFields = bookingLocationFields(trip, false);
      expect(publicFields.pickupLocation).toBe('Flat 4, Kothrud');
      expect(publicFields.pickupArea).toBe('Kothrud');
      expect(publicFields.hasPrivateTripDetails).toBeUndefined();

      const privateFields = bookingLocationFields(trip, true);
      expect(privateFields.pickupLocation).toBe('Kothrud');
      expect(privateFields.pickupArea).toBe('Kothrud');
      expect(privateFields.hasPrivateTripDetails).toBe(true);
    });
  });
});
